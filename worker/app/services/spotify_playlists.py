"""Spotify playlist listeleme + snapshot_id ucuz kontrol + item pagination.

snapshot_id: playlist_refresh cron'unun "değişti mi" kontrolü için ucuz çağrı
(sadece metadata, track listesi çekilmez) — NotebookLM doğrulaması.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.spotify_playlists")

_PLAYLISTS_URL = "https://api.spotify.com/v1/me/playlists"


def fetch_user_playlists(access_token: str, http: Any) -> list[dict]:
    """Kullanıcının tüm playlist'lerini döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}
    results: list[dict] = []
    url = _PLAYLISTS_URL
    params: dict[str, Any] | None = {"limit": 50}

    while url:
        resp = http.get(url, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()
        for item in data.get("items", []):
            # Spotify API (2026 şeması) playlist.tracks yerine playlist.items
            # kullanıyor — canlı doğrulandı, 2026-07-02. Eski şema (tracks)
            # önce denenir (varsa), yoksa yeni şemaya (items) düşülür.
            track_count = (item.get("tracks") or {}).get("total")
            if track_count is None:
                track_count = (item.get("items") or {}).get("total", 0)
            results.append({
                "spotify_id": item.get("id"),
                "name": item.get("name", ""),
                "snapshot_id": item.get("snapshot_id"),
                "track_count": track_count,
                # B6: sahiplik filtresi için. Kullanıcının TAKİP ettiği (başkasının)
                # playlist'leri item fetch'te 403 verir ve cron'u kırar; ayrıca
                # onlar kullanıcının "kendi" listesi değil. owner.id ile ayıklanır.
                "owner_id": (item.get("owner") or {}).get("id"),
            })
        url = data.get("next")
        params = None

    return results


def fetch_playlist_snapshot_id(access_token: str, playlist_id: str, http: Any) -> str | None:
    """Ucuz metadata çağrısı — sadece snapshot_id, track listesi çekilmez."""
    headers = {"Authorization": f"Bearer {access_token}"}
    resp = http.get(
        f"https://api.spotify.com/v1/playlists/{playlist_id}",
        headers=headers,
        params={"fields": "snapshot_id"},
    )
    resp.raise_for_status()
    return resp.json().get("snapshot_id")


def fetch_playlist_items(access_token: str, playlist_id: str, http: Any) -> list[dict]:
    """Playlist'in tüm track'lerini pozisyon sırasıyla döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}
    results: list[dict] = []
    url = f"https://api.spotify.com/v1/playlists/{playlist_id}/items"
    params: dict[str, Any] | None = {"limit": 100}
    position = 0

    while url:
        resp = http.get(url, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()
        for item in data.get("items", []):
            # Spotify 2026 şeması: track objesi artık item["track"] değil
            # item["item"] altında (canlı doğrulandı, 2026-07-03). Eski anahtar
            # geriye dönük uyumluluk için fallback tutulur.
            track = item.get("item") or item.get("track") or {}
            # is_local track'ler ve id'siz item'lar (çöp kaynağı) atlanır.
            if item.get("is_local") or not track.get("id"):
                continue
            artists = [a.get("name", "") for a in track.get("artists", [])]
            results.append({
                "spotify_id": track.get("id"),
                "isrc": (track.get("external_ids") or {}).get("isrc"),
                "title": track.get("name", ""),
                "artists": artists,
                "position": position,
                "added_at": item.get("added_at"),
            })
            position += 1
        url = data.get("next")
        params = None

    return results
