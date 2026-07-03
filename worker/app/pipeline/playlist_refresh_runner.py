"""Playlist tazeleme akışı — snapshot_id ucuz kontrolü, değişmişse tam senkron.

NotebookLM doğrulaması: snapshot_id playlist değişikliğinin ucuz göstergesi.
Fable 5 keşif bulgusu (2026-07-02, iki kritik düzeltme):
  1. fetch_user_playlists yanıtı zaten her playlist için snapshot_id taşıyor
     — ayrı bir fetch_playlist_snapshot_id GET'i GEREKSİZ, kullanılmaz.
  2. playlist_tracks tablosunun gerçek UNIQUE constraint'i (playlist_id,
     position) — (playlist_id, track_id) DEĞİL. upsert(on_conflict=
     "playlist_id,track_id") yanlış constraint hedefler ve pozisyon
     çakışmalarında hata verir. Doğru yöntem: playlist değiştiyse önce
     TÜM mevcut playlist_tracks satırlarını sil, sonra sırayla yeniden ekle.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from app.matching.repo import SupabaseTrackRepo
from app.services.spotify_playlists import fetch_playlist_items, fetch_user_playlists
from app.services.spotify_token import get_valid_spotify_token

logger = logging.getLogger("rosso.worker.playlist_refresh_runner")


def run_one_playlist_refresh(client: Any, http: Any, crypto_key: str) -> dict[str, Any]:
    """Tüm aktif Spotify bağlantıları için playlist tazeleme. {outcome, playlists_updated}."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token")
        .eq("platform", "spotify")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "playlists_updated": 0}

    repo = SupabaseTrackRepo(client)
    updated = 0

    for conn in connections:
        user_id = conn["user_id"]
        token = get_valid_spotify_token(client, user_id, crypto_key, http)
        if not token:
            continue

        remote_playlists = fetch_user_playlists(token, http)
        existing_res = (
            client.table("playlists")
            .select("id, platform_id, snapshot_id")
            .eq("user_id", user_id)
            .eq("platform", "spotify")
            .execute()
        )
        existing_by_platform_id = {p["platform_id"]: p for p in (existing_res.data or [])}

        for rp in remote_playlists:
            platform_id = rp["spotify_id"]
            existing = existing_by_platform_id.get(platform_id)

            # fetch_user_playlists yanıtındaki snapshot_id zaten güncel — ayrı
            # bir GET ile teyide gerek yok (Fable 5 keşif bulgusu).
            if existing and existing.get("snapshot_id") == rp["snapshot_id"]:
                continue  # değişmemiş — item fetch YAPMA

            items = fetch_playlist_items(token, platform_id, http)

            playlist_res = client.table("playlists").upsert({
                "user_id": user_id,
                "platform": "spotify",
                "platform_id": platform_id,
                "name": rp["name"],
                "snapshot_id": rp["snapshot_id"],
                "track_count": rp["track_count"],
                "synced_at": datetime.now(timezone.utc).isoformat(),
            }, on_conflict="user_id,platform,platform_id").execute()
            playlist_rows = playlist_res.data or []
            playlist_db_id = playlist_rows[0]["id"] if playlist_rows else (existing or {}).get("id")

            if playlist_db_id:
                # UNIQUE(playlist_id, position) — upsert yerine sil + yeniden ekle.
                try:
                    client.table("playlist_tracks").delete().eq("playlist_id", playlist_db_id).execute()
                except Exception:  # noqa: BLE001
                    logger.warning("playlist_tracks silme başarısız: playlist=%s", playlist_db_id)

                for item in items:
                    track_id = _resolve_or_create_track(client, repo, item)
                    if not track_id:
                        continue
                    try:
                        client.table("playlist_tracks").insert({
                            "playlist_id": playlist_db_id,
                            "track_id": track_id,
                            "position": item["position"],
                            "added_at": item.get("added_at"),
                        }).execute()
                    except Exception:  # noqa: BLE001
                        logger.warning("playlist_tracks insert başarısız: playlist=%s", playlist_db_id)

            updated += 1

    return {"outcome": "success", "playlists_updated": updated}


def _resolve_or_create_track(client: Any, repo: SupabaseTrackRepo, item: dict) -> str | None:
    # Çöp guard'ı (P0, 2026-07-03): title/artists/spotify_id boşsa insert etme.
    # Spotify şema kayması boş item üretebilir; bunlar dedup edilemez ve her
    # cron turunda yeni çöp satır oluşturur.
    if not item.get("spotify_id") or not item.get("title") or not item.get("artists"):
        return None
    hit = repo.find_by_spotify_id(item["spotify_id"]) if item.get("spotify_id") else None
    if hit:
        return hit["id"]
    try:
        res = client.table("tracks").insert({
            "spotify_id": item.get("spotify_id"),
            "isrc": item.get("isrc"),
            "title": item.get("title", ""),
            "artists": item.get("artists", []),
        }).execute()
        rows = res.data or []
        return rows[0]["id"] if rows else None
    except Exception:  # noqa: BLE001
        return None
