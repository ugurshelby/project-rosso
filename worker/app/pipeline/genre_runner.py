"""Genre enrichment akışı — Deezer + Last.fm (cooldown-aware).

Spotify Dev Mode kotası (23 saatlik 429) genre için kullanılamaz olduğundan
genre kaynağı Deezer (birincil) + Last.fm (fallback)'e taşındı. İkisi de
kotasız/ISRC'siz, elimizdeki artist+title ile çalışır. Spec 2026-06-30.

Akış:
  1. cooldown('deezer') VE cooldown('lastfm') ikisi de bloklu ise çık.
  2. genres IS NULL track'leri al (LIMIT 50).
  3. Her track için Deezer + Last.fm çek, normalize_genres ile birleştir.
  4. tracks.genres yaz (boşsa NULL bırak → sonraki cron tekrar dener).
  5. genres IS NULL track kalmadıysa export_jobs.genre_pending=false.
"""
from __future__ import annotations

import logging
import time
from typing import Any

from app.services import cooldown
from app.services.deezer_genre import get_deezer_genres
from app.services.genre_normalize import normalize_genres
from app.services.lastfm_genre import get_lastfm_tags

logger = logging.getLogger("rosso.worker.genre_runner")

_DEEZER_DELAY_S = 0.1
_LASTFM_DELAY_S = 0.25


def enrich_one_track(artist: str, title: str, *, lastfm_key: str, http: Any) -> list[str]:
    """Tek track için Deezer + Last.fm genre çek, normalize edip birleştir.

    Dönüş: kanonik tür listesi (boş olabilir).
    """
    if not artist:
        return []

    raw: list[str] = []
    try:
        raw.extend(get_deezer_genres(artist, title, http))
    except Exception:  # noqa: BLE001
        logger.warning("Deezer enrich hatası: %s - %s", artist, title)
    if lastfm_key:
        try:
            raw.extend(get_lastfm_tags(artist, title, lastfm_key, http))
        except Exception:  # noqa: BLE001
            logger.warning("Last.fm enrich hatası: %s - %s", artist, title)

    return normalize_genres(raw)


def run_one_genre_batch(client: Any, settings: Any, *, batch_limit: int = 50) -> dict[str, Any]:
    """Tek bir genre batch'i işle (Deezer+Last.fm). {outcome, processed, updated} döndür."""
    import httpx

    # ── 1. Cooldown kapısı (her iki kaynak da bloklu ise çık) ────────────────────
    dz_blocked, _ = cooldown.is_blocked(client, "deezer")
    lf_blocked, lf_remaining = cooldown.is_blocked(client, "lastfm")
    if dz_blocked and lf_blocked:
        logger.warning("Genre cron: hem Deezer hem Last.fm bloklu — atlanıyor")
        return {"outcome": "blocked", "processed": 0, "updated": 0}

    # ── 2. genres eksik track'leri al ───────────────────────────────────────────
    res = (
        client.table("tracks")
        .select("id, title, artists")
        .is_("genres", "null")
        .not_.is_("artists", "null")
        .order("created_at")
        .limit(batch_limit)
        .execute()
    )
    tracks = res.data or []
    if not tracks:
        return {"outcome": "empty", "processed": 0, "updated": 0}

    # ── 3. Her track için Deezer+Last.fm → normalize → yaz ──────────────────────
    lastfm_key = getattr(settings, "lastfm_api_key", "") or ""
    updated = 0
    with httpx.Client(limits=httpx.Limits(max_connections=10), timeout=httpx.Timeout(15.0)) as http:
        for t in tracks:
            artists = t.get("artists") or []
            artist = artists[0] if artists else ""
            title = t.get("title") or ""
            if not artist:
                continue

            genres = enrich_one_track(artist, title, lastfm_key=lastfm_key, http=http)
            if genres:
                try:
                    client.table("tracks").update({"genres": genres}).eq("id", t["id"]).execute()
                    updated += 1
                except Exception:  # noqa: BLE001
                    logger.warning("genre güncelleme başarısız: track=%s", t["id"])
            time.sleep(_DEEZER_DELAY_S + _LASTFM_DELAY_S)

    # ── 4. Tüm genre'ler tamamlandıysa genre_pending temizle ────────────────────
    _clear_genre_pending_if_done(client)

    return {"outcome": "success", "processed": len(tracks), "updated": updated}


def _clear_genre_pending_if_done(client: Any) -> None:
    """genres IS NULL track kalmadıysa tüm genre_pending export_jobs'u temizle.

    tracks global katalog olduğundan kullanıcı bazlı eşleme gerekmez; idempotent.
    """
    try:
        res = (
            client.table("tracks").select("id").is_("genres", "null").limit(1).execute()
        )
        if not (res.data or []):
            client.table("export_jobs").update({"genre_pending": False}).eq(
                "genre_pending", True
            ).execute()
            logger.info("Tüm genre'ler tamamlandı → genre_pending temizlendi")
    except Exception:  # noqa: BLE001
        logger.warning("genre_pending temizleme başarısız")
