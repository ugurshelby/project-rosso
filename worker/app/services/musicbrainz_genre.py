"""MusicBrainz tür çekimi — recording (şarkı) ve artist (sanatçı) düzeyinde.

Deezer + Last.fm'in yanında üçüncü kaynak. MB verisi küratörlü (topluluk
etiketli) ve 'genres' alanı temiz kanonik türler içerir; boşsa serbest 'tags'
alanına düşülür.

Akış (canlı test 2026-07-01 ile doğrulandı):
  recording: /recording?query=artist:"X" AND recording:"Y" → MBID
             → /recording/{mbid}?inc=genres+tags → genres/tags
  artist:    /artist?query=artist:"X" → MBID
             → /artist/{mbid}?inc=genres+tags → genres/tags

Rate limit: anonim 1 req/sn. Her istekten önce _RATE_LIMIT_SLEEP kadar beklenir.
User-Agent header ZORUNLU (MB kuralı; yoksa 403).
"""
from __future__ import annotations

import logging
import time
import urllib.parse
from typing import Any

logger = logging.getLogger("rosso.worker.musicbrainz_genre")

_BASE = "https://musicbrainz.org/ws/2"
_USER_AGENT = "Rosso/1.0 (holocraftai@gmail.com)"
_HEADERS = {"User-Agent": _USER_AGENT}
_RATE_LIMIT_SLEEP = 1.1  # saniye; MB anonim limiti 1 req/sn (test'te 0'a çekilir)
_TAG_LIMIT = 8


def _genres_or_tags(payload: Any) -> list[tuple[str, int]]:
    """Lookup yanıtından (name, count) çiftleri; 'genres' öncelikli, boşsa 'tags'."""
    data = payload or {}
    items = data.get("genres") or []
    if not items:
        items = data.get("tags") or []
    result: list[tuple[str, int]] = []
    for it in items:
        if isinstance(it, dict) and it.get("name"):
            result.append((it["name"], int(it.get("count") or 0)))
    return result[:_TAG_LIMIT]


def _get(http_client: Any, url: str) -> Any:
    """MB isteği: rate-limit uykusu + User-Agent header. Hata → None."""
    if _RATE_LIMIT_SLEEP:
        time.sleep(_RATE_LIMIT_SLEEP)
    try:
        resp = http_client.get(url, timeout=10, headers=_HEADERS)
        resp.raise_for_status()
        return resp.json()
    except Exception:  # noqa: BLE001
        logger.warning("MusicBrainz istek başarısız: %s", url)
        return None


def get_musicbrainz_recording_genres(
    artist: str, title: str, http_client: Any
) -> list[tuple[str, int]]:
    """artist + title → MB recording türleri (name, count). Bulunamazsa []."""
    if not artist or not title:
        return []

    query = urllib.parse.quote(f'artist:"{artist}" AND recording:"{title}"')
    search = _get(http_client, f"{_BASE}/recording?query={query}&limit=1&fmt=json")
    if not search:
        return []
    recordings = search.get("recordings") or []
    if not recordings:
        return []
    mbid = recordings[0].get("id")
    if not mbid:
        return []

    lookup = _get(http_client, f"{_BASE}/recording/{mbid}?inc=genres+tags&fmt=json")
    if not lookup:
        return []
    return _genres_or_tags(lookup)


def get_musicbrainz_artist_genres(
    artist: str, http_client: Any
) -> list[tuple[str, int]]:
    """artist → MB artist türleri (name, count). Bulunamazsa []."""
    if not artist:
        return []

    query = urllib.parse.quote(f'artist:"{artist}"')
    search = _get(http_client, f"{_BASE}/artist?query={query}&limit=1&fmt=json")
    if not search:
        return []
    artists = search.get("artists") or []
    if not artists:
        return []
    mbid = artists[0].get("id")
    if not mbid:
        return []

    lookup = _get(http_client, f"{_BASE}/artist/{mbid}?inc=genres+tags&fmt=json")
    if not lookup:
        return []
    return _genres_or_tags(lookup)
