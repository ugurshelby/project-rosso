"""Genre enrichment akışı — cooldown-aware, Spotify artist genre (spec §5).

Akış:
  1. cooldown.is_blocked('spotify')? → evet ise erken çık (0 API çağrısı).
  2. genres eksik ama artist ID'li track'ler için /artists → genre yaz.
  3. 429 → cooldown.set_cooldown, çık. Başarılı → genres yaz.
"""
from __future__ import annotations

import logging
from typing import Any

from app.services import cooldown

logger = logging.getLogger("rosso.worker.genre_runner")


def run_one_genre_batch(client: Any, settings: Any, *, batch_limit: int = 50) -> dict[str, Any]:
    """Tek bir genre batch'i işle. {outcome, processed, updated, remaining} döndür."""
    import httpx

    from app.services.spotify_artist import get_artist_genres

    if not (settings.spotify_client_id and settings.spotify_client_secret):
        return {"outcome": "empty", "processed": 0, "updated": 0, "remaining": 0,
                "note": "spotify_credentials_missing"}

    # ── 1. Cooldown kapısı ──────────────────────────────────────────────────────
    blocked, remaining = cooldown.is_blocked(client, "spotify")
    if blocked:
        logger.warning("Genre cron: Spotify kotası kapalı, %d dk kaldı — atlanıyor", remaining // 60)
        return {"outcome": "blocked", "processed": 0, "updated": 0, "remaining_cooldown_s": remaining}

    # ── 2. genres eksik + artist ID'li track'leri al ────────────────────────────
    res = (
        client.table("tracks")
        .select("id, spotify_artist_ids")
        .is_("genres", "null")
        .not_.is_("spotify_artist_ids", "null")
        .order("created_at")
        .limit(batch_limit)
        .execute()
    )
    tracks = res.data or []
    if not tracks:
        return {"outcome": "empty", "processed": 0, "updated": 0, "remaining": 0}

    # artist_id → onu kullanan track_id'ler
    artist_to_tracks: dict[str, list[str]] = {}
    for t in tracks:
        for aid in (t.get("spotify_artist_ids") or []):
            artist_to_tracks.setdefault(aid, []).append(t["id"])

    # ── 3. /artists genre çek ───────────────────────────────────────────────────
    updated = 0
    with httpx.Client(limits=httpx.Limits(max_connections=10), timeout=httpx.Timeout(15.0)) as http:
        genres_map, quota_hit = get_artist_genres(
            list(artist_to_tracks.keys()),
            settings.spotify_client_id, settings.spotify_client_secret, http,
        )

    if quota_hit:
        # _with_retry içinde Retry-After zaten cap'lendi; burada konservatif 6 saat damga.
        # set_cooldown ayrıca MAX_COOLDOWN_S ile sınırlar.
        cooldown.set_cooldown(client, "spotify", retry_after_s=cooldown.MAX_COOLDOWN_S, reason="429_quota")

    # ── 4. track başına genre yaz (artist genre'larını birleştir) ───────────────
    track_genres: dict[str, list[str]] = {}
    for aid, genres in genres_map.items():
        for tid in artist_to_tracks.get(aid, []):
            existing = track_genres.setdefault(tid, [])
            for g in genres:
                if g not in existing:
                    existing.append(g)

    for tid, genres in track_genres.items():
        if genres:
            try:
                client.table("tracks").update({"genres": genres}).eq("id", tid).execute()
                updated += 1
            except Exception:  # noqa: BLE001
                logger.warning("genre güncelleme başarısız: track=%s", tid)

    outcome = "blocked" if quota_hit else "success"
    return {"outcome": outcome, "processed": len(tracks), "updated": updated, "remaining": 0}
