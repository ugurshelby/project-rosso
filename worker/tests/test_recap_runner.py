"""Recap payload üretimi — v2 (FAZ R3).

En kritik davranışlar (ikisi de CANLI veri kaybından doğdu):
  1. Kısmi güncelleme — payload BAŞTAN KURULMAZ (year_extras sessiz silinmesi)
  2. Nöbetçi — eksik kapsam 'success' SAYILMAZ (yanlış rolle 0 satır yazımı)
  3. Kullanıcı listesi DB tarafında (REST ~1000 satır kırpması — Ferzan olayı)
  4. Bir kullanıcının hatası diğerlerini durdurmaz (izolasyon)
"""
from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock

from app.pipeline.recap_runner import (
    build_cover_payload,
    refresh_user_recaps,
    run_recap_refresh,
)


# ── saf helper ───────────────────────────────────────────────────────────────

def test_kapak_payloadi_yillik_ve_aylik_ayrisir():
    assert build_cover_payload("year", "2025")["cover"]["issue_label"] == "ANNUAL ARCHIVE"
    assert build_cover_payload("month", "Mayıs 2026")["cover"]["issue_label"] == "MONTHLY ISSUE"


def test_kapak_payloadi_gorsel_dosyasi_YAZMAZ():
    """Görsel seçimi UI'da deterministik hash ile yapılır.

    Payload'a yazılsaydı, görsel havuzu değiştiğinde donmuş payload silinmiş
    bir dosyaya işaret ederdi (kırık görsel). Bilinçli olarak dışarıda.
    """
    payload = build_cover_payload("year", "2025")
    assert "art" not in payload["cover"]
    assert "image" not in payload["cover"]
    assert ".webp" not in str(payload)


# ── sahte client ─────────────────────────────────────────────────────────────

class _FakeClient:
    def __init__(
        self,
        user_ids: list[str] | None = None,
        periods: list[dict[str, Any]] | None = None,
        missing: list[str] | None = None,
    ):
        self._user_ids = user_ids if user_ids is not None else ["u1"]
        self._periods = periods if periods is not None else [
            {"period_type": "year", "period_label": "2025",
             "period_start": "2025-01-01", "period_end": "2025-12-31"},
        ]
        self._missing = missing or []
        self.calls: list[tuple[str, Any]] = []
        self.upsert_raises: Exception | None = None
        self.user_ids_raises: Exception | None = None

    def rpc(self, name: str, args: Any):
        self.calls.append((name, args))
        res = MagicMock()

        if name == "recap_user_ids":
            if self.user_ids_raises:
                raise self.user_ids_raises
            res.data = self._user_ids
        elif name == "recap_periods_with_data":
            res.data = self._periods
        elif name == "upsert_recap_partial":
            if self.upsert_raises:
                raise self.upsert_raises
            res.data = 1
        elif name == "audit_recap_coverage":
            res.data = [{
                "expected_periods": len(self._periods),
                "stored_periods": len(self._periods) - len(self._missing),
                "missing_labels": self._missing,
            }]
        else:
            res.data = []

        res.execute = lambda: res
        return res


# ── KORUMA (a): kısmi güncelleme ─────────────────────────────────────────────

def test_yazim_upsert_recap_partial_KULLANIR_build_recap_DEGIL():
    """🔴 Payload baştan kuran bir fonksiyon çağrılmamalı.

    Eski `build_recap` payload'ı sıfırdan kuruyordu → yalnız onu çalıştırmak
    `year_extras`'ı sessizce siliyordu (canlı olay 2026-07-20). Yeni yol
    `jsonb ||` ile birleştiren `upsert_recap_partial`.
    """
    client = _FakeClient()
    refresh_user_recaps(client, "u1")

    names = [n for n, _ in client.calls]
    assert "upsert_recap_partial" in names
    assert "build_recap" not in names, "payload baştan kuruluyor → veri kaybı sınıfı"


def test_yazim_yalniz_kendi_alanini_gonderir():
    """Kısmi güncellemenin anlamı: payload'da yalnız o turun ürettiği anahtar.

    FAZ R1'de yeni kart eklenince aynı desen sürecek — 'cover' anahtarı
    silinmeyecek, üstüne eklenecek.
    """
    client = _FakeClient()
    refresh_user_recaps(client, "u1")

    _, args = next((n, a) for n, a in client.calls if n == "upsert_recap_partial")
    assert set(args["p_payload"].keys()) == {"cover"}


# ── KORUMA (b): nöbetçi ──────────────────────────────────────────────────────

def test_eksik_kapsam_success_SAYILMAZ():
    """🔴 En kritik test. 'Yazdım' demek yetmez — gerçekten yazıldı mı?

    Eski sistemde fonksiyon yanlış rolle çağrılınca guard CTE'si hata vermeden
    0 satır dönüyordu; cron "success" yazıyordu ama hiçbir şey yazılmamıştı.
    Nöbetçi bu sessizliği kırar (project rules §1.5: success ≠ doğru sonuç).
    """
    client = _FakeClient(
        periods=[
            {"period_type": "year", "period_label": "2025",
             "period_start": "2025-01-01", "period_end": "2025-12-31"},
            {"period_type": "year", "period_label": "2024",
             "period_start": "2024-01-01", "period_end": "2024-12-31"},
        ],
        missing=["2024"],  # nöbetçi bir dönemin yazılmadığını görüyor
    )
    out = run_recap_refresh(client)

    assert out["outcome"] == "partial", "eksik kapsam success sayıldı → sessiz kayıp"
    assert out["incomplete_users"] == 1


def test_tam_kapsam_success_doner():
    client = _FakeClient()
    out = run_recap_refresh(client)
    assert out["outcome"] == "success"
    assert out["incomplete_users"] == 0
    assert out["recaps_written"] == 1


def test_nobetci_her_kullanici_icin_calisir():
    client = _FakeClient(user_ids=["u1", "u2", "u3"])
    run_recap_refresh(client)
    audits = [n for n, _ in client.calls if n == "audit_recap_coverage"]
    assert len(audits) == 3


# ── Kullanıcı listesi + izolasyon ────────────────────────────────────────────

def test_kullanici_listesi_DB_tarafinda_alinir():
    """project rules §1.65: `.select().limit()` + set() ~1000 satırda sessizce kırpar.

    253k satırlık play_events'te bu, yalnız EN ESKİ kullanıcıların görünmesi
    demekti — Ferzan iki cron'dan da sessizce düşmüştü (2026-07-17).
    """
    client = _FakeClient()
    run_recap_refresh(client)
    assert client.calls[0][0] == "recap_user_ids"


def test_kullanici_listesi_alinamazsa_SESSIZCE_devam_ETMEZ():
    """RPC kaybı kırpma bug'ını geri getirir → tur iptal, görünür hata."""
    client = _FakeClient()
    client.user_ids_raises = RuntimeError("rpc down")
    out = run_recap_refresh(client)

    assert out["outcome"] == "error"
    assert "rpc down" in out["error"]
    # Eski `.limit(100000)` yoluna DÜŞMEMELİ.
    assert not any(n == "play_events" for n, _ in client.calls)


def test_bir_kullanicinin_hatasi_digerlerini_durdurmaz():
    client = _FakeClient(user_ids=["u1", "u2"])
    client.upsert_raises = RuntimeError("yazım hatası")
    out = run_recap_refresh(client)

    assert out["users_processed"] == 2, "bir kullanıcı patlayınca tur durmuş"
    assert out["errors"] >= 2
    assert out["outcome"] == "partial"


def test_donem_yoksa_yazim_yapilmaz():
    client = _FakeClient(periods=[])
    stats = refresh_user_recaps(client, "u1")
    assert stats == {"periods": 0, "written": 0, "errors": 0}
    assert not any(n == "upsert_recap_partial" for n, _ in client.calls)


def test_kullanici_yoksa_empty():
    client = _FakeClient(user_ids=[])
    out = run_recap_refresh(client)
    assert out["outcome"] == "empty"
