"""token_cipher — TS token-cipher.ts ile format uyumu testleri.

TS encrypt() formatı: "iv_base64:tag_base64:data_base64" (3 parça, ':' ile
ayrılmış). Python decrypt_token() bu formatı doğru çözmeli — daha önce
tek-blob (iv+tag+data birleşik base64) varsayan yanlış bir implementasyon
vardı, sessizce fallback yapıp decrypt hiç gerçekleşmeden şifreli veriyi
olduğu gibi döndürüyordu (canlı Spotify token'ıyla keşfedildi, 2026-07-02).
"""
import base64

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.services.token_cipher import decrypt_token, encrypt_token

_TEST_KEY = "a" * 32  # 32 karakter, ljust ile aynen kullanılır


def _ts_style_encrypt(plaintext: str, key: str) -> str:
    """TS encrypt()'in ürettiği formatı simüle eder: iv:tag:data (ayrı base64 parçaları)."""
    raw_key = key.encode()[:32].ljust(32, b"\x00")
    iv = b"\x01" * 12  # sabit iv, test için deterministik
    aesgcm = AESGCM(raw_key)
    ciphertext_with_tag = aesgcm.encrypt(iv, plaintext.encode(), None)
    # cryptography lib tag'i ciphertext sonuna ekliyor — TS formatı için ayır
    ciphertext = ciphertext_with_tag[:-16]
    tag = ciphertext_with_tag[-16:]
    return ":".join([
        base64.b64encode(iv).decode(),
        base64.b64encode(tag).decode(),
        base64.b64encode(ciphertext).decode(),
    ])


def test_decrypt_token_handles_ts_three_part_format():
    """TS'nin ürettiği iv:tag:data formatı doğru decrypt edilmeli."""
    ciphertext = _ts_style_encrypt("my-secret-token", _TEST_KEY)
    result = decrypt_token(ciphertext, _TEST_KEY)
    assert result == "my-secret-token"


def test_decrypt_token_roundtrip_with_encrypt_token():
    """encrypt_token → decrypt_token round-trip çalışmalı (Python-Python)."""
    plaintext = "another-secret-value"
    encrypted = encrypt_token(plaintext, _TEST_KEY)
    result = decrypt_token(encrypted, _TEST_KEY)
    assert result == plaintext


def test_decrypt_token_wrong_format_returns_ciphertext_as_is():
    """Geçersiz/tanınmayan format (fallback) — orijinal string döner, exception fırlatmaz."""
    result = decrypt_token("not-a-valid-ciphertext", _TEST_KEY)
    assert result == "not-a-valid-ciphertext"


def test_decrypt_token_empty_key_returns_ciphertext_as_is():
    """Key yoksa decrypt denenmez, ciphertext olduğu gibi döner."""
    ciphertext = _ts_style_encrypt("plain", _TEST_KEY)
    result = decrypt_token(ciphertext, "")
    assert result == ciphertext
