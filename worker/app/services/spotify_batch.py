"""Spotify batch track lookup — GET /v1/tracks?ids= (50'li gruplar).

Spotify export'unda her event'in spotify_track_uri'si var → ID zaten biliniyor.
/search yerine bu batch endpoint kullanılır: 1463 eşsiz track ≈ 30 istek.
Token/retry/circuit-breaker spotify_lookup'tan yeniden kullanılır (DRY).
"""
from __future__ import annotations

import logging
from typing import Any, Iterator

from app.services.spotify_lookup import (
    _get_access_token,
    _with_retry,
    SpotifyQuotaExhausted,
)

logger = logging.getLogger("rosso.worker.spotify_batch")

_TRACKS_BATCH_SIZE = 50  # Spotify /tracks?ids= maksimum 50 ID kabul eder


def _chunk_ids(ids: list[str], size: int) -> Iterator[list[str]]:
    """ID listesini `size` boyutlu gruplara böl."""
    for i in range(0, len(ids), size):
        yield ids[i : i + size]


def _track_to_metadata(item: dict[str, Any]) -> dict[str, Any]:
    """Spotify /tracks öğesini tracks tablosu metadata'sına dönüştür."""
    isrc: str | None = (item.get("external_ids") or {}).get("isrc")
    return {
        "spotify_id": item["id"],
        "isrc": isrc,
        "title": item["name"],
        "artists": [a["name"] for a in item.get("artists", [])],
        "duration_ms": item.get("duration_ms"),
        "album": (item.get("album") or {}).get("name"),
    }


def get_tracks_by_ids(
    spotify_ids: list[str],
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> dict[str, dict[str, Any]]:
    """Eşsiz Spotify ID'lerini 50'li gruplarla /tracks?ids= ile çek.

    Dönüş: {spotify_id: metadata}. Kota tükenirse (SpotifyQuotaExhausted) o ana
    dek toplanan sonuç döndürülür — kalan gruplar atlanır (circuit-breaker).
    """
    if not spotify_ids:
        return {}

    token = _get_access_token(client_id, client_secret, http_client)
    if not token:
        logger.warning("Spotify token alınamadı — batch lookup atlanıyor")
        return {}

    results: dict[str, dict[str, Any]] = {}

    for group in _chunk_ids(spotify_ids, _TRACKS_BATCH_SIZE):
        def _do_get() -> Any:
            resp = http_client.get(
                "https://api.spotify.com/v1/tracks",
                headers={"Authorization": f"Bearer {token}"},
                params={"ids": ",".join(group), "market": "US"},
                timeout=10,
            )
            resp.raise_for_status()
            return resp

        try:
            resp = _with_retry(_do_get)
        except SpotifyQuotaExhausted:
            logger.warning(
                "Spotify kotası tükendi — batch durdu, %d track toplandı", len(results)
            )
            break
        if resp is None:
            continue
        for item in resp.json().get("tracks", []):
            if not item:
                continue  # Spotify bilinmeyen ID'leri null döndürür
            meta = _track_to_metadata(item)
            results[meta["spotify_id"]] = meta

    return results
