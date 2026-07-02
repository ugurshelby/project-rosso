"""
AES-256-GCM token cipher — matches TS token-cipher.ts.
Format: "iv_base64:tag_base64:data_base64" (3 parça, ':' ile ayrılmış —
TS encrypt()'in ürettiği gerçek format, tek blob DEĞİL).
"""
import base64
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def _get_key() -> bytes:
    raw = os.environ.get("TOKEN_ENCRYPTION_KEY", "")
    if not raw:
        return b""
    key_bytes = raw.encode() if len(raw) < 32 else bytes.fromhex(raw) if len(raw) == 64 else raw.encode()
    return key_bytes[:32].ljust(32, b"\x00")


def decrypt_token(ciphertext: str, key_override: str = "") -> str:
    """Decrypts a token encrypted by the TS token-cipher.ts. Returns ciphertext as-is on failure."""
    try:
        raw_key = key_override.encode()[:32].ljust(32, b"\x00") if key_override else _get_key()
        if not raw_key:
            return ciphertext

        parts = ciphertext.split(":")
        if len(parts) != 3:
            return ciphertext
        iv_b64, tag_b64, data_b64 = parts
        iv = base64.b64decode(iv_b64)
        tag = base64.b64decode(tag_b64)
        data = base64.b64decode(data_b64)

        aesgcm = AESGCM(raw_key)
        # cryptography lib AESGCM.decrypt tag'in ciphertext sonuna eklenmesini bekler
        plaintext = aesgcm.decrypt(iv, data + tag, None)
        return plaintext.decode()
    except Exception:
        return ciphertext  # fallback — return as-is (dev/test environments)


def encrypt_token(plaintext: str, key_override: str = "") -> str:
    """Encrypts a token (for tests/worker-tarafı token yenileme). Mirrors TS encrypt()."""
    raw_key = key_override.encode()[:32].ljust(32, b"\x00") if key_override else _get_key()
    if not raw_key:
        return plaintext
    iv = os.urandom(12)
    aesgcm = AESGCM(raw_key)
    ciphertext_with_tag = aesgcm.encrypt(iv, plaintext.encode(), None)
    ciphertext = ciphertext_with_tag[:-16]
    tag = ciphertext_with_tag[-16:]
    return ":".join([
        base64.b64encode(iv).decode(),
        base64.b64encode(tag).decode(),
        base64.b64encode(ciphertext).decode(),
    ])
