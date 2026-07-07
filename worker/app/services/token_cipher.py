"""
AES-256-GCM token cipher — matches TS token-cipher.ts.
Format: "iv_base64:tag_base64:data_base64" (3 parça, ':' ile ayrılmış —
TS encrypt()'in ürettiği gerçek format, tek blob DEĞİL).
"""
import base64
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


class KeyMismatchError(RuntimeError):
    """TOKEN_ENCRYPTION_KEY tam 64 karakter → TS ve Python farklı yorumlar.

    TS `raw.slice(0,32)` UTF-8 kullanır; Python 64 uzunlukta `bytes.fromhex`
    kullanırdı → aynı anahtardan FARKLI 32 bayt türetilir, TS'in şifrelediğini
    Python çözemez (sessiz 401 kök nedeni). Bu tuzağı erken/açık hata ile önle.
    """


def _get_key() -> bytes:
    raw = os.environ.get("TOKEN_ENCRYPTION_KEY", "")
    if not raw:
        return b""
    # Güvenlik guard'ı (Fable 5 #1): 64 karakterlik anahtar iki tarafta uyumsuz.
    # TS tarafı 64-hex'i hex olarak DECODE ETMEZ (ilk 32 karakteri UTF-8 alır),
    # bu yüzden burada da fromhex KULLANMA — açıkça reddet ki sessizce sapmasın.
    if len(raw) == 64:
        raise KeyMismatchError(
            "TOKEN_ENCRYPTION_KEY tam 64 karakter — TS (UTF-8 slice) ile Python "
            "uyumsuz olur. 32 veya 44 karakterlik (base64) bir anahtar kullanın."
        )
    return raw.encode()[:32].ljust(32, b"\x00")


def decrypt_token(ciphertext: str, key_override: str = "") -> str:
    """TS token-cipher.ts ile şifrelenmiş token'ı çözer.

    Anahtar YOKSA (dev/test) ciphertext'i olduğu gibi döndürür. Anahtar VARSA
    ve çözme başarısızsa artık SESSİZCE ciphertext döndürmez — RAISE eder.
    Eski davranış, çözülemeyen şifreli blob'u düz token sanıp `Bearer <blob>`
    gönderiyor → upstream 401 sessizce yutuluyordu (Fable 5 #1).
    """
    raw_key = key_override.encode()[:32].ljust(32, b"\x00") if key_override else _get_key()
    if not raw_key:
        return ciphertext  # dev/test: anahtar yok, olduğu gibi geç

    parts = ciphertext.split(":")
    if len(parts) != 3:
        # 3-parçalı format değil → zaten düz metin (şifrelenmemiş) kabul et
        return ciphertext
    iv_b64, tag_b64, data_b64 = parts
    iv = base64.b64decode(iv_b64)
    tag = base64.b64decode(tag_b64)
    data = base64.b64decode(data_b64)

    aesgcm = AESGCM(raw_key)
    # cryptography lib AESGCM.decrypt tag'in ciphertext sonuna eklenmesini bekler.
    # Başarısızlık artık yutulmaz → çağıran gerçek hatayı görür (sessiz 401 yok).
    plaintext = aesgcm.decrypt(iv, data + tag, None)
    return plaintext.decode()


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
