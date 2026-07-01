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

import asyncio
import logging
import time
from typing import Any

from app.services import cooldown
from app.services.deezer_genre import get_deezer_genres, get_deezer_artist_genres
from app.services.genre_normalize import normalize_genres
from app.services.lastfm_genre import get_lastfm_tags

logger = logging.getLogger("rosso.worker.genre_runner")

_DEEZER_DELAY_S = 0.1
_LASTFM_DELAY_S = 0.25
_ASYNC_CONCURRENCY = 10  # eş zamanlı HTTP bağlantısı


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


async def enrich_one_track_async(
    artist: str, title: str, *, lastfm_key: str, http: Any
) -> list[str]:
    """enrich_one_track'in async versiyonu — asyncio.gather ile paralel çağrılır."""
    if not artist:
        return []
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None, lambda: enrich_one_track(artist, title, lastfm_key=lastfm_key, http=http)
    )


def run_one_genre_batch(client: Any, settings: Any, *, batch_limit: int = 50) -> dict[str, Any]:
    """Tek bir genre batch'i işle (Deezer+Last.fm). {outcome, processed, updated} döndür."""
    import httpx

    # ── 1. Cooldown kapısı (her iki kaynak da bloklu ise çık) ────────────────────
    dz_blocked, _ = cooldown.is_blocked(client, "deezer")
    lf_blocked, lf_remaining = cooldown.is_blocked(client, "lastfm")
    if dz_blocked and lf_blocked:
        logger.warning("Genre cron: hem Deezer hem Last.fm bloklu — atlanıyor")
        return {"outcome": "blocked", "processed": 0, "updated": 0}

    # ── 2. genres eksik ve daha önce başarısız işaretlenmemiş track'leri al ────
    res = (
        client.table("tracks")
        .select("id, title, artists")
        .is_("genres", "null")
        .is_("genre_lookup_failed_at", "null")
        .not_.is_("artists", "null")
        .order("created_at")
        .limit(batch_limit)
        .execute()
    )
    tracks = res.data or []
    if not tracks:
        return {"outcome": "empty", "processed": 0, "updated": 0}

    # ── 3. Şarkı bazlı Deezer+Last.fm → normalize ───────────────────────────────
    lastfm_key = getattr(settings, "lastfm_api_key", "") or ""

    with httpx.Client(
        limits=httpx.Limits(max_connections=_ASYNC_CONCURRENCY * 2),
        timeout=httpx.Timeout(15.0),
    ) as http:
        async def _run_batch() -> list[tuple[str, list[str]]]:
            sem = asyncio.Semaphore(_ASYNC_CONCURRENCY)

            async def _enrich(t: dict) -> tuple[str, list[str]]:
                artists = t.get("artists") or []
                artist = artists[0] if artists else ""
                title = t.get("title") or ""
                async with sem:
                    genres = await enrich_one_track_async(
                        artist, title, lastfm_key=lastfm_key, http=http
                    )
                return t["id"], genres

            return list(await asyncio.gather(*[_enrich(t) for t in tracks]))

        results: list[tuple[str, list[str]]] = asyncio.run(_run_batch())

        # ── 4. Artist cache fallback ─────────────────────────────────────────────
        track_map = {t["id"]: t for t in tracks}
        still_empty: dict[str, list[str]] = {}  # artist → [track_id, ...]
        for track_id, genres in results:
            if not genres:
                t = track_map[track_id]
                artist = ((t.get("artists") or [""])[0])
                if artist:
                    still_empty.setdefault(artist, []).append(track_id)

        artist_genre_cache: dict[str, list[str]] = {}
        for artist in still_empty:
            try:
                raw = get_deezer_artist_genres(artist, http)
                artist_genre_cache[artist] = normalize_genres(raw)
            except Exception:  # noqa: BLE001
                artist_genre_cache[artist] = []

        artist_result_map: dict[str, list[str]] = {}
        for artist, ids in still_empty.items():
            artist_genres = artist_genre_cache.get(artist, [])
            for tid in ids:
                artist_result_map[tid] = artist_genres

        final_results = [
            (tid, artist_result_map[tid] if not genres and tid in artist_result_map else genres)
            for tid, genres in results
        ]

    updated = 0
    for track_id, genres in final_results:
        if genres:
            try:
                client.table("tracks").update({"genres": genres}).eq("id", track_id).execute()
                updated += 1
            except Exception:  # noqa: BLE001
                logger.warning("genre güncelleme başarısız: track=%s", track_id)
        else:
            try:
                client.table("tracks").update(
                    {"genre_lookup_failed_at": "now()"}
                ).eq("id", track_id).execute()
            except Exception:  # noqa: BLE001
                logger.warning("genre_lookup_failed_at yazılamadı: track=%s", track_id)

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
