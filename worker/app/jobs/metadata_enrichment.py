"""Metadata enrichment job — Apple Music API üzerinden track bilgisi zenginleştir.

Apple Music 429: Retry-After header her zaman gelmez.
Strateji: 5s → 10s → 20s exponential backoff (maks. 3 deneme).
"""
from __future__ import annotations

import logging
import time
from typing import Any

logger = logging.getLogger("rosso.worker.metadata")

_APPLE_MAX_RETRIES = 3
_APPLE_BACKOFF_BASE_S = 5  # 5s → 10s → 20s


def _apple_backoff_sleep(attempt: int) -> None:
    """Exponential backoff: 5 * 2^(attempt-1) saniye."""
    delay = _APPLE_BACKOFF_BASE_S * (2 ** (attempt - 1))
    logger.warning("Apple Music 429 — %d. deneme, %ds bekleniyor", attempt, delay)
    time.sleep(delay)


def fetch_apple_track_metadata(
    isrc: str,
    storefront: str,
    developer_token: str,
    *,
    session: Any = None,
) -> dict[str, Any] | None:
    """Apple Music Catalog Search API'den ISRC ile track metadata'sı çek.

    429 gelirse exponential backoff uygular (5s → 10s → 20s).
    Retry-After header varsa onu, yoksa hesaplanan değeri kullanır.
    """
    import httpx

    url = f"https://api.music.apple.com/v1/catalog/{storefront}/songs"
    params = {"filter[isrc]": isrc}
    headers = {"Authorization": f"Bearer {developer_token}"}

    http = session or httpx.Client(timeout=30)

    for attempt in range(1, _APPLE_MAX_RETRIES + 1):
        try:
            resp = http.get(url, params=params, headers=headers)

            if resp.status_code == 429:
                if attempt >= _APPLE_MAX_RETRIES:
                    logger.error(
                        "Apple Music 429 — maks. deneme aşıldı (ISRC: %s)", isrc
                    )
                    try:
                        from app.services.logger import log_event
                        log_event(
                            operation="metadata_enrichment",
                            platform="apple_music",
                            severity="error",
                            error_code="METADATA_ENRICHMENT_APPLE_429",
                            error_message=f"Max retries exceeded for ISRC {isrc}",
                            metadata={"isrc": isrc, "storefront": storefront},
                        )
                    except Exception:  # noqa: BLE001
                        pass
                    return None

                retry_after = resp.headers.get("Retry-After")
                if retry_after:
                    try:
                        wait = float(retry_after)
                        logger.warning("Apple Music 429 — Retry-After: %ss", wait)
                        time.sleep(wait)
                    except ValueError:
                        _apple_backoff_sleep(attempt)
                else:
                    _apple_backoff_sleep(attempt)
                continue

            if resp.status_code == 401:
                logger.error("Apple Music 401 — developer token geçersiz (ISRC: %s)", isrc)
                try:
                    from app.services.logger import log_event
                    log_event(
                        operation="metadata_enrichment",
                        platform="apple_music",
                        severity="critical",
                        error_code="APPLE_401_REAUTH_REQUIRED",
                        error_message="Developer token invalid or expired",
                    )
                except Exception:  # noqa: BLE001
                    pass
                return None

            resp.raise_for_status()
            data = resp.json()
            results = data.get("data", [])
            return results[0] if results else None

        except Exception as exc:  # noqa: BLE001
            if "429" in str(exc) or "too many" in str(exc).lower():
                if attempt < _APPLE_MAX_RETRIES:
                    _apple_backoff_sleep(attempt)
                    continue
            logger.exception("Apple Music metadata fetch hatası (ISRC: %s)", isrc)
            return None

    return None


_BATCH_SIZE = 50  # Apple Music filter[isrc] maks. 25 kabul eder pratikte; 25 güvenli


def fetch_batch_apple_metadata(
    isrcs: list[str],
    storefront: str,
    developer_token: str,
    *,
    session: Any = None,
) -> dict[str, dict[str, Any]]:
    """50'lik batch ISRC sorgusu → {isrc: track_data} dict döner.

    Apple Music filter[isrc]=X,Y,Z ile toplu sorgular.
    Eksik ISRC'ler için `us` storefront'ta equivalencies ile fallback yapar.
    """
    import httpx

    http = session or httpx.Client(timeout=30)
    results: dict[str, dict[str, Any]] = {}

    def _query(sf: str, isrc_list: list[str], include_equivalencies: bool = False) -> dict[str, dict[str, Any]]:
        """Verilen storefront'ta ISRC listesini sorgula."""
        batch_results: dict[str, dict[str, Any]] = {}
        url = f"https://api.music.apple.com/v1/catalog/{sf}/songs"
        params: dict[str, str] = {"filter[isrc]": ",".join(isrc_list)}
        if include_equivalencies:
            params["include"] = "equivalents"
        headers = {"Authorization": f"Bearer {developer_token}"}

        for attempt in range(1, _APPLE_MAX_RETRIES + 1):
            try:
                resp = http.get(url, params=params, headers=headers)

                if resp.status_code == 429:
                    if attempt >= _APPLE_MAX_RETRIES:
                        logger.error("Apple Music 429 — batch sorgu maks. deneme aşıldı")
                        return batch_results
                    retry_after = resp.headers.get("Retry-After")
                    if retry_after:
                        try:
                            time.sleep(float(retry_after))
                        except ValueError:
                            _apple_backoff_sleep(attempt)
                    else:
                        _apple_backoff_sleep(attempt)
                    continue

                if resp.status_code == 401:
                    logger.error("Apple Music 401 — developer token geçersiz")
                    return batch_results

                resp.raise_for_status()
                data = resp.json()
                for track in data.get("data", []):
                    attrs = track.get("attributes", {})
                    isrc_val = attrs.get("isrc")
                    if isrc_val:
                        batch_results[isrc_val] = track
                return batch_results

            except Exception:  # noqa: BLE001
                logger.exception("Apple Music batch fetch hatası")
                return batch_results

        return batch_results

    # İlk geçiş: `tr` storefront
    primary = _query(storefront, isrcs)
    results.update(primary)

    # Fallback: bulunamayan ISRC'ler için `us` storefront + equivalencies
    missing = [i for i in isrcs if i not in results]
    if missing:
        fallback = _query("us", missing, include_equivalencies=True)
        results.update(fallback)

    return results


def run_metadata_enrichment(*, developer_token: str, storefront: str = "tr") -> dict[str, int]:
    """DB'den genres=NULL track'leri al, Apple API'den tür bilgisi çek, güncelle.

    Döner: {"found": int, "updated": int, "missing": int}
    """
    from app.db import get_client

    client = get_client()

    # genres NULL olan ISRC'li track'leri al (1000 limit — her çalıştırmada batch)
    res = (
        client.table("tracks")
        .select("id, isrc")
        .not_.is_("isrc", "null")
        .is_("genres", "null")
        .limit(1000)
        .execute()
    )
    tracks = res.data or []

    if not tracks:
        logger.info("Metadata enrichment: tüm track'ler güncel")
        return {"found": 0, "updated": 0, "missing": 0}

    logger.info("Metadata enrichment: %d track işlenecek", len(tracks))

    # ISRC → track_id eşleme
    isrc_to_id: dict[str, str] = {t["isrc"]: t["id"] for t in tracks}
    isrc_list = list(isrc_to_id.keys())

    updated = 0
    missing = 0

    # 25'lik batch'ler halinde sorgula (Apple'ın güvenli limiti)
    for i in range(0, len(isrc_list), 25):
        batch_isrcs = isrc_list[i : i + 25]
        apple_data = fetch_batch_apple_metadata(
            batch_isrcs, storefront, developer_token
        )

        for isrc, track_data in apple_data.items():
            genres = track_data.get("attributes", {}).get("genreNames", [])
            if genres and isrc in isrc_to_id:
                try:
                    client.table("tracks").update({"genres": genres}).eq(
                        "id", isrc_to_id[isrc]
                    ).execute()
                    updated += 1
                except Exception:  # noqa: BLE001
                    logger.exception("Track genre güncelleme hatası: isrc=%s", isrc)

        missing += len(batch_isrcs) - len(apple_data)
        # Batch arası kısa throttle (Apple rate-limit önleme)
        if i + 25 < len(isrc_list):
            time.sleep(0.5)

    logger.info(
        "Metadata enrichment tamamlandı: updated=%d missing=%d",
        updated,
        missing,
    )
    return {"found": len(tracks), "updated": updated, "missing": missing}
