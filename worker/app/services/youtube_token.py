"""Worker-tarafı YT Music (Google) access token okuma + otomatik refresh.

app/services/spotify_token.py ile aynı desen. Resmi YouTube Data API'si
(ytmusic_liked_runner.py, Authorization: Bearer header) ytmusicapi'nin
RefreshingToken mekanizmasından bağımsız çalışır — kendi refresh'ini
gerektirir. TS tarafındaki refreshYouTubeToken (src/lib/platform-auth.ts)
ile aynı Google endpoint'i kullanır.
"""
from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from app.services.token_cipher import decrypt_token, encrypt_token

logger = logging.getLogger("rosso.worker.youtube_token")

_REFRESH_THRESHOLD = timedelta(minutes=5)
_TOKEN_URL = "https://oauth2.googleapis.com/token"


def get_valid_youtube_token(
    client: Any, user_id: str, crypto_key: str, http: Any
) -> str | None:
    """Kullanıcının geçerli YT Music access token'ını döner; gerekirse yeniler."""
    res = (
        client.table("platform_connections")
        .select("access_token, refresh_token, token_expires, is_active")
        .eq("user_id", user_id)
        .eq("platform", "yt_music")
        .execute()
    )
    rows = res.data or []
    if not rows or not rows[0].get("is_active") or not rows[0].get("access_token"):
        return None

    conn = rows[0]
    expires_raw = conn.get("token_expires")
    needs_refresh = False
    if expires_raw:
        try:
            expires = datetime.fromisoformat(expires_raw.replace("Z", "+00:00"))
            needs_refresh = (expires - datetime.now(timezone.utc)) < _REFRESH_THRESHOLD
        except (ValueError, AttributeError):
            needs_refresh = False

    if not needs_refresh:
        return decrypt_token(conn["access_token"], crypto_key)

    refresh_token = decrypt_token(conn.get("refresh_token", ""), crypto_key)
    if not refresh_token:
        return None

    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "")
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "")

    try:
        resp = http.post(
            _TOKEN_URL,
            data={
                "grant_type": "refresh_token",
                "refresh_token": refresh_token,
                "client_id": client_id,
                "client_secret": client_secret,
            },
            timeout=10,
        )
        resp.raise_for_status()
        payload = resp.json()
    except Exception:  # noqa: BLE001
        # 2026-07-20: Eskiden yalnız "başarısız, user=%s" deniyordu — Google'ın
        # gerçek gerekçesi (invalid_grant / unauthorized_client / kota) log'a
        # hiç düşmediği için kök neden doğrulanamıyordu (project rules §1.5).
        # Artık status + gövde + stack loglanır. Gövde kırpılır: refresh_token
        # gibi sırlar istek gövdesinde, YANIT gövdesinde değil — ama yine de
        # sınırlı tutuyoruz.
        status = getattr(locals().get("resp", None), "status_code", "?")
        body = ""
        try:
            body = (resp.text or "")[:300]
        except Exception:  # noqa: BLE001
            pass
        logger.warning(
            "YT Music token refresh başarısız: user=%s status=%s body=%s",
            user_id, status, body, exc_info=True,
        )
        return None

    new_access = payload.get("access_token")
    if not new_access:
        logger.warning(
            "YT Music token refresh: yanıt 200 ama access_token YOK — user=%s keys=%s",
            user_id, sorted(payload.keys()),
        )
        return None

    expires_in = payload.get("expires_in", 3600)
    new_expires = (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat()
    update_payload = {
        "access_token": encrypt_token(new_access, crypto_key),
        "token_expires": new_expires,
    }
    # Google genellikle yeni refresh_token döndürmez — döndürürse üzerine yaz
    if payload.get("refresh_token"):
        update_payload["refresh_token"] = encrypt_token(payload["refresh_token"], crypto_key)

    try:
        client.table("platform_connections").update(update_payload).eq(
            "user_id", user_id
        ).eq("platform", "yt_music").execute()
    except Exception:  # noqa: BLE001
        # Token yenilendi ama DB'ye yazılamadı → bir sonraki turda yine yenilenir
        # (kayıp değil, israf). Yine de kök neden görünür olmalı.
        logger.warning(
            "YT Music token DB güncelleme başarısız: user=%s", user_id, exc_info=True
        )

    return new_access
