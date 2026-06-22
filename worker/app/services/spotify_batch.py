"""Spotify per-track lookup — GET /v1/tracks/{id} (tekil, throttle'lı).

Spotify export'unda her event'in spotify_track_uri'si var → ID zaten biliniyor.
/search yerine bu kullanılır: 1463 eşsiz track, binlerce /search yerine.

ÖNEMLİ (2026-06-22 bulgusu): /tracks?ids= (batch, multi-get) Development Mode'da
**403 Forbidden** veriyor. /tracks/{id} (tekil, path) **200** çalışıyor. Bu yüzden
tekil çağrı + throttle kullanılır. Token/retry/circuit-breaker spotify_lookup'tan
yeniden kullanılır (DRY).
"""
from __future__ import annotations

import logging
import os as _os
import time
from typing import Any

from app.services.spotify_lookup import (
    _get_access_token,
    _with_retry,
    SpotifyQuotaExhausted,
)

logger = logging.getLogger("rosso.worker.spotify_batch")

# Tekil çağrılar arası throttle (saniye). Dev Mode 30sn rolling window'u
# patlatmamak için her istekten sonra kısa bekleme. Env ile ayarlanabilir.
_TRACK_LOOKUP_DELAY_S = float(_os.environ.get("SPOTIFY_TRACK_LOOKUP_DELAY_S", "0.15"))


def _track_to_metadata(item: dict[str, Any]) -> dict[str, Any]:
    """Spotify /tracks/{id} yanıtını tracks tablosu metadata'sına dönüştür."""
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
    """Eşsiz Spotify ID'lerini tekil /tracks/{id} ile çek (throttle'lı).

    Dönüş: {spotify_id: metadata}. Kota tükenirse (SpotifyQuotaExhausted) o ana
    dek toplanan sonuç döndürülür — kalan ID'ler atlanır (circuit-breaker).
    Tek bir ID'nin başarısız olması (None/404) diğerlerini etkilemez.
    """
    if not spotify_ids:
        return {}

    token = _get_access_token(client_id, client_secret, http_client)
    if not token:
        logger.warning("Spotify token alınamadı — track lookup atlanıyor")
        return {}

    results: dict[str, dict[str, Any]] = {}
    headers = {"Authorization": f"Bearer {token}"}

    for idx, sid in enumerate(spotify_ids):
        def _do_get() -> Any:
            resp = http_client.get(
                f"https://api.spotify.com/v1/tracks/{sid}",
                headers=headers,
                params={"market": "US"},
                timeout=10,
            )
            resp.raise_for_status()
            return resp

        try:
            resp = _with_retry(_do_get)
        except SpotifyQuotaExhausted:
            logger.warning(
                "Spotify kotası tükendi — lookup durdu, %d track toplandı", len(results)
            )
            break
        except Exception:  # noqa: BLE001 — tek track hatası diğerlerini etkilemez
            logger.warning("Spotify track lookup başarısız: %s", sid)
            resp = None

        if resp is not None:
            try:
                item = resp.json()
                if item and item.get("id"):
                    results[item["id"]] = _track_to_metadata(item)
            except Exception:  # noqa: BLE001
                logger.warning("Spotify track yanıtı çözümlenemedi: %s", sid)

        # Throttle: son istek hariç her çağrıdan sonra kısa bekleme (kota dostu)
        if idx < len(spotify_ids) - 1:
            time.sleep(_TRACK_LOOKUP_DELAY_S)

    return results
