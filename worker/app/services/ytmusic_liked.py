"""Resmi YouTube Data API v3 — 'Beğenilen Videolar' (LL playlist).

NotebookLM doğrulaması: YouTube ve YT Music aynı veritabanını paylaşır,
kalp ikonuyla beğenilen şarkı burada da görünür. Sıfır ban riski,
playlistItems.list çağrı başına 1 kota birimi.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.ytmusic_liked")

_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels"
_PLAYLIST_ITEMS_URL = "https://www.googleapis.com/youtube/v3/playlistItems"


def fetch_liked_videos(access_token: str, http: Any) -> list[dict]:
    """Kullanıcının 'Beğenilen Videolar' listesini döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}

    resp = http.get(
        _CHANNELS_URL,
        headers=headers,
        params={"part": "contentDetails", "mine": "true"},
    )
    resp.raise_for_status()
    channels = resp.json().get("items", [])
    if not channels:
        return []

    likes_playlist_id = (
        channels[0].get("contentDetails", {}).get("relatedPlaylists", {}).get("likes")
    )
    if not likes_playlist_id:
        return []

    results: list[dict] = []
    page_token = None
    while True:
        params = {"part": "snippet", "playlistId": likes_playlist_id, "maxResults": 50}
        if page_token:
            params["pageToken"] = page_token

        resp = http.get(_PLAYLIST_ITEMS_URL, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()

        for item in data.get("items", []):
            snippet = item.get("snippet", {})
            results.append({
                "video_id": snippet.get("resourceId", {}).get("videoId", ""),
                "title": snippet.get("title", ""),
                "channel_title": snippet.get("videoOwnerChannelTitle", ""),
                "published_at": snippet.get("publishedAt"),
            })

        page_token = data.get("nextPageToken")
        if not page_token:
            break

    return results
