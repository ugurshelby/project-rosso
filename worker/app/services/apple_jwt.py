"""Apple Music developer token üretimi (stateless ES256 JWT).

.p8 private key ile anlık imzalanır — DB'ye kaydedilmez, cron YOK.
"""
from __future__ import annotations

import time

import jwt  # PyJWT


def generate_developer_token(
    team_id: str,
    key_id: str,
    private_key_pem: str,
    *,
    expiry_seconds: int = 43200,  # 12 saat
) -> str:
    """ES256 ile imzalı Apple Music developer token üret.

    private_key_pem: .p8 dosyasının içeriği (-----BEGIN PRIVATE KEY-----)
    Stateless: her çağrıda yeni token üretilir. Kısa-ömürlü cache caller'a bırakılır.
    """
    now = int(time.time())
    payload = {
        "iss": team_id,
        "iat": now,
        "exp": now + expiry_seconds,
    }
    headers = {"alg": "ES256", "kid": key_id}
    return jwt.encode(payload, private_key_pem, algorithm="ES256", headers=headers)
