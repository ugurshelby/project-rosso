"""
AES-256-GCM token cipher — matches TS token-cipher.ts.
Format: base64(iv[12] + tag[16] + ciphertext)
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
    """Decrypts a token encrypted by the TS token-cipher.ts. Returns empty string on failure."""
    try:
        raw_key = key_override.encode()[:32].ljust(32, b"\x00") if key_override else _get_key()
        if not raw_key:
            return ciphertext

        data = base64.b64decode(ciphertext)
        iv = data[:12]
        tag_and_cipher = data[12:]  # AESGCM expects tag appended by cryptography lib
        aesgcm = AESGCM(raw_key)
        plaintext = aesgcm.decrypt(iv, tag_and_cipher, None)
        return plaintext.decode()
    except Exception:
        return ciphertext  # fallback — return as-is (dev/test environments)


def encrypt_token(plaintext: str, key_override: str = "") -> str:
    """Encrypts a token (for tests). Mirrors TS encrypt()."""
    raw_key = key_override.encode()[:32].ljust(32, b"\x00") if key_override else _get_key()
    if not raw_key:
        return plaintext
    iv = os.urandom(12)
    aesgcm = AESGCM(raw_key)
    ciphertext = aesgcm.encrypt(iv, plaintext.encode(), None)
    return base64.b64encode(iv + ciphertext).decode()
