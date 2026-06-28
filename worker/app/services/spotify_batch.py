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

# Tekil çağrılar arası throttle (saniye).
# Spotify Dev Mode: ~20 req/30sn rolling window (resmi dökümante edilmemiş, pratikte bu sınır).
# 1.5s → 30sn'de 20 istek → sınırın tam altında, katlanan ceza riski yok.
# Env ile override edilebilir (SPOTIFY_TRACK_LOOKUP_DELAY_S).
_TRACK_LOOKUP_DELAY_S = float(_os.environ.get("SPOTIFY_TRACK_LOOKUP_DELAY_S", "1.5"))


def _track_to_metadata(item: dict[str, Any]) -> dict[str, Any]:
    """Spotify /tracks/{id} yanıtını tracks tablosu metadata'sına dönüştür."""
    isrc: str | None = (item.get("external_ids") or {}).get("isrc")
    album = item.get("album") or {}
    images = album.get("images") or []
    album_image_url: str | None = images[0].get("url") if images else None
    return {
        "spotify_id": item["id"],
        "isrc": isrc,
        "title": item["name"],
        "artists": [a["name"] for a in item.get("artists", [])],
        "duration_ms": item.get("duration_ms"),
        "album": album.get("name"),
        "album_image_url": album_image_url,
    }


def get_tracks_by_ids(
    spotify_ids: list[str],
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> tuple[dict[str, dict[str, Any]], bool]:
    """Eşsiz Spotify ID'lerini tekil /tracks/{id} ile çek (throttle'lı).

    Dönüş: (results, quota_hit)
      - results   : {spotify_id: metadata}
      - quota_hit : True YALNIZCA gerçek kota tükenmesinde (SpotifyQuotaExhausted).
                    404 / None / parse hatası kotayı TETİKLEMEZ — o track sadece
                    atlanır. Bu ayrım kritik: silinmiş track'in 404'ü gerçek kotayla
                    karıştırılırsa cursor/checkpoint yanlış yere kayar (spec §4).

    Kota tükenirse o ana dek toplanan sonuç + quota_hit=True döner; kalan ID'ler
    atlanır (circuit-breaker). Tek bir ID'nin başarısızlığı diğerlerini etkilemez.
    """
    if not spotify_ids:
        return {}, False

    token = _get_access_token(client_id, client_secret, http_client)
    if not token:
        # Token alınamaması bir kota tükenmesi DEĞİL — quota_hit=False.
        logger.warning("Spotify token alınamadı — track lookup atlanıyor")
        return {}, False

    results: dict[str, dict[str, Any]] = {}
    quota_hit = False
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
            quota_hit = True
            logger.warning(
                "Spotify kotası tükendi — lookup durdu, %d track toplandı", len(results)
            )
            break
        except Exception:  # noqa: BLE001 — tek track hatası (404 vb.) diğerlerini etkilemez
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

    return results, quota_hit
