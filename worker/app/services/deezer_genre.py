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

import httpx

from app.services.genre_errors import RateLimitError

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


def get_deezer_track_scored(
    artist: str, title: str, http_client: Any
) -> list[tuple[str, int]]:
    """artist + title → Deezer album genre (name, count). count=0 → pozisyon-count.

    genre DNA skor sistemi için get_deezer_genres'in çift döndüren sürümü.
    """
    return [(name, 0) for name in get_deezer_genres(artist, title, http_client)]


def get_deezer_track_scored_with_anchor(
    artist: str, title: str, http_client: Any
) -> tuple[list[tuple[str, int]], str | None]:
    """artist + title → (Deezer albüm türleri [(name,0)], bulunan sanatçı adı=çapa).

    Çapa, çağıranın is_artist_match ile doğru sanatçıyı doğrulaması içindir
    (manifest → yanlış Brezilyalı sanatçı elenir). Track bulunamazsa ([], None).
    """
    if not artist or not title:
        return [], None

    # Tamamen sayısal başlık (örn. "129") Deezer arama ayrıştırıcısını
    # kırıyor — metin eşleşmesi yerine sayısal filtre gibi yorumlanıp sıfır
    # sonuç dönüyor (canlı doğrulandı, 2026-07-02). Sorguyu hiç atmadan boş
    # dön; genre_runner.py zaten bu durumda artist-only fallback'e düşüyor.
    if title.strip().isdigit():
        return [], None

    q = urllib.parse.quote(f'artist:"{artist}" track:"{title}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except httpx.HTTPStatusError as exc:
        if exc.response is not None and exc.response.status_code == 429:
            ra = exc.response.headers.get("Retry-After")
            raise RateLimitError("deezer", float(ra) if ra else None) from exc
        logger.warning("Deezer track+anchor search başarısız: %s - %s", artist, title)
        return [], None
    except Exception:  # noqa: BLE001
        logger.warning("Deezer track+anchor search başarısız: %s - %s", artist, title)
        return [], None

    if not data:
        return [], None

    hit = data[0]
    found_name = (hit.get("artist") or {}).get("name")
    album_id = (hit.get("album") or {}).get("id")
    if not album_id:
        return [], found_name

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer album (anchor) başarısız: album=%s", album_id)
        return [], found_name

    scored = [(g["name"], 0) for g in genres_data if g.get("name")]
    return scored, found_name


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


def get_deezer_artist_genres_scored(
    artist: str, http_client: Any
) -> tuple[list[tuple[str, int]], str | None]:
    """Sanatçı adıyla Deezer genre ara; (name,count) çiftleri + BULUNAN sanatçı adı döner.

    Bulunan isim, çağıranın difflib ile yanlış eşleşmeyi (Drake → Brezilyalı Drake)
    elemesi için gereklidir. Bulunamazsa ([], None).
    """
    if not artist:
        return [], None

    q = urllib.parse.quote(f'artist:"{artist}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist search (scored) başarısız: %s", artist)
        return [], None

    if not data:
        return [], None

    found_artist = data[0].get("artist") or {}
    artist_id = found_artist.get("id")
    found_name = found_artist.get("name")
    if not artist_id:
        return [], found_name

    try:
        resp = http_client.get(_ARTIST_TOP_URL.format(id=artist_id), timeout=10)
        resp.raise_for_status()
        top_data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        return [], found_name

    if not top_data:
        return [], found_name

    album_id = (top_data[0].get("album") or {}).get("id")
    if not album_id:
        return [], found_name

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        return [], found_name

    # Deezer count vermez → pozisyon-count'a bırakmak için count=0
    scored = [(g["name"], 0) for g in genres_data if g.get("name")]
    return scored, found_name
