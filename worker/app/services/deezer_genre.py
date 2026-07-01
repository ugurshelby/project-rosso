"""Deezer album-level genre çekimi — API key yok, ISRC yok, artist+title yeter.

Akış (canlı test 2026-06-30 ile doğrulandı):
  1. GET /search?q=artist:"X" track:"Y"  → ilk sonucun album.id
  2. GET /album/{id}                      → album.genres.data[].name

Deezer genre album-level ve kaba ('Pop', 'Rap/Hip Hop'); normalize_genres ile
kanonik türe çevrilir. TR albümlerde sık boş döner → Last.fm fallback (genre_runner).
Rate-limit ~50 req/sn; 429 nadir. Tek track hatası batch'i durdurmaz.
"""
from __future__ import annotations

import logging
import urllib.parse
from typing import Any

logger = logging.getLogger("rosso.worker.deezer_genre")

_SEARCH_URL = "https://api.deezer.com/search"
_ALBUM_URL = "https://api.deezer.com/album/{id}"


def get_deezer_genres(artist: str, title: str, http_client: Any) -> list[str]:
    """artist + title → Deezer album genre listesi (ham, normalize edilmemiş).

    Bulunamazsa veya genre boşsa [] döner.
    """
    if not artist or not title:
        return []

    q = urllib.parse.quote(f'artist:"{artist}" track:"{title}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer search başarısız: %s - %s", artist, title)
        return []

    if not data:
        return []

    album = data[0].get("album") or {}
    album_id = album.get("id")
    if not album_id:
        return []

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer album başarısız: album=%s", album_id)
        return []

    return [g["name"] for g in genres_data if g.get("name")]


_ARTIST_TOP_URL = "https://api.deezer.com/artist/{id}/top?limit=1"


def get_deezer_artist_genres(artist: str, http_client: Any) -> list[str]:
    """Sanatçı adıyla Deezer genre ara — şarkı bulunamayınca fallback.

    Akış: /search?q=artist:"X"&limit=1 → artist.id → /artist/{id}/top → album.id → /album/{id} → genres
    Bulamazsa [] döner.
    """
    if not artist:
        return []

    q = urllib.parse.quote(f'artist:"{artist}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist search başarısız: %s", artist)
        return []

    if not data:
        return []

    artist_id = (data[0].get("artist") or {}).get("id")
    if not artist_id:
        return []

    try:
        resp = http_client.get(_ARTIST_TOP_URL.format(id=artist_id), timeout=10)
        resp.raise_for_status()
        top_data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist/top başarısız: artist_id=%s", artist_id)
        return []

    if not top_data:
        return []

    album_id = (top_data[0].get("album") or {}).get("id")
    if not album_id:
        return []

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist album başarısız: album=%s", album_id)
        return []

    return [g["name"] for g in genres_data if g.get("name")]
