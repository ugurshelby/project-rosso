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
