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


def test_decrypt_token_empty_key_returns_ciphertext_as_is(monkeypatch):
    """Anahtar HİÇ yoksa (env de boş) decrypt denenmez, ciphertext döner (dev)."""
    monkeypatch.delenv("TOKEN_ENCRYPTION_KEY", raising=False)
    ciphertext = _ts_style_encrypt("plain", _TEST_KEY)
    result = decrypt_token(ciphertext, "")
    assert result == ciphertext


# ── Güvenlik guard'ları (Fable 5 #1) ──────────────────────────────────────────
import os  # noqa: E402
import pytest  # noqa: E402
from app.services.token_cipher import KeyMismatchError, _get_key  # noqa: E402


def test_64_char_key_reddedilir(monkeypatch):
    """Tam 64 karakterlik anahtar TS↔Python uyumsuz → KeyMismatchError."""
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", "a" * 64)
    with pytest.raises(KeyMismatchError):
        _get_key()


def test_44_char_key_calisir(monkeypatch):
    """44 karakterlik (base64) anahtar iki tarafta uyumlu — kabul edilir."""
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", "a" * 44)
    key = _get_key()
    assert len(key) == 32


def test_anahtar_varken_bozuk_ciphertext_raise_eder():
    """Anahtar VAR + 3-parçalı ama çözülemeyen girdi → artık SESSİZCE ciphertext
    döndürmez, raise eder (sessiz 401 kök nedeni ortadan kalkar)."""
    import base64
    fake = ":".join([
        base64.b64encode(b"\x00" * 12).decode(),
        base64.b64encode(b"\x00" * 16).decode(),
        base64.b64encode(b"garbage-data").decode(),
    ])
    with pytest.raises(Exception):
        decrypt_token(fake, _TEST_KEY)
