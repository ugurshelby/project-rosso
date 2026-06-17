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
