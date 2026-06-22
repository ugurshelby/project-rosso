"""worker/tests/test_apple_jwt.py"""
from __future__ import annotations

import time


def test_generate_developer_token_valid_jwt() -> None:
    """ES256 JWT üretilir, header/payload doğru."""
    import jwt as pyjwt
    from cryptography.hazmat.primitives.asymmetric.ec import generate_private_key, SECP256R1
    from cryptography.hazmat.primitives.serialization import Encoding, PrivateFormat, NoEncryption
    from cryptography.hazmat.backends import default_backend

    # Test için geçici EC key üret
    private_key = generate_private_key(SECP256R1(), default_backend())
    pem = private_key.private_bytes(Encoding.PEM, PrivateFormat.PKCS8, NoEncryption()).decode()

    from app.services.apple_jwt import generate_developer_token
    token = generate_developer_token("TEAM123", "KEY456", pem)

    # Decode without verification to check structure
    decoded = pyjwt.decode(token, options={"verify_signature": False})
    assert decoded["iss"] == "TEAM123"
    assert decoded["exp"] > time.time()
    assert decoded["iat"] <= time.time()
