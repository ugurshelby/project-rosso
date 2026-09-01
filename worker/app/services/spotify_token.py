"""Worker-tarafı Spotify access token okuma + otomatik refresh.

TS tarafındaki ensureValidToken (src/lib/services/token-refresh.ts) desenin
Python karşılığı — worker cron'ları TS'ye bağımlı olmadan bağımsız çalışır.
"""
from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from app.services.token_cipher import decrypt_token, encrypt_token

logger = logging.getLogger("rosso.worker.spotify_token")

_REFRESH_THRESHOLD = timedelta(minutes=5)
_TOKEN_URL = "https://accounts.spotify.com/api/token"


def get_valid_spotify_token(
    client: Any, user_id: str, crypto_key: str, http: Any
) -> str | None:
    """Kullanıcının geçerli Spotify access token'ını döner; gerekirse yeniler."""
    res = (
        client.table("platform_connections")
        .select("access_token, refresh_token, token_expires, is_active")
        .eq("user_id", user_id)
        .eq("platform", "spotify")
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

    client_id = os.environ.get("SPOTIFY_CLIENT_ID", "")
    client_secret = os.environ.get("SPOTIFY_CLIENT_SECRET", "")

    try:
        resp = http.post(
            _TOKEN_URL,
            data={"grant_type": "refresh_token", "refresh_token": refresh_token},
            auth=(client_id, client_secret),
            timeout=10,
        )
        resp.raise_for_status()
        payload = resp.json()
    except Exception:  # noqa: BLE001
        logger.warning("Spotify token refresh başarısız: user=%s", user_id)
        return None

    new_access = payload.get("access_token")
    if not new_access:
        return None

    expires_in = payload.get("expires_in", 3600)
    new_expires = (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat()
    update_payload = {
        "access_token": encrypt_token(new_access, crypto_key),
        "token_expires": new_expires,
        "is_active": True,
    }
    # Spotify bazen yeni refresh_token döner — varsa üzerine yazılmalı (eskisi geçersiz kalabilir)
    if payload.get("refresh_token"):
        update_payload["refresh_token"] = encrypt_token(payload["refresh_token"], crypto_key)

    try:
        client.table("platform_connections").update(update_payload).eq(
            "user_id", user_id
        ).eq("platform", "spotify").execute()
    except Exception:  # noqa: BLE001
        logger.warning("Spotify token DB güncelleme başarısız: user=%s", user_id)

    return new_access
