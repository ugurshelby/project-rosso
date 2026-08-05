"""nightly_sync.py — token kolon okuma testleri."""
import os

import pytest

# nightly_sync modülü import sırasında SUPABASE_URL/SERVICE_ROLE_KEY zorunlu okuyor
# (worker server-side deseni) — testte gerçek değere ihtiyaç yok, sadece mevcut olmalı.
os.environ.setdefault("SUPABASE_URL", "https://test.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")

@pytest.mark.asyncio
async def test_run_nightly_sync_checks_cooldown_first(monkeypatch):
    """Merkezî geçit DB sorgusundan ÖNCE kontrol edilir; kapalıysa hiç iş yapılmaz.

    Plan 08 (2026-08-05): eski `cooldown.is_blocked(client, "nightly_sync")`
    ayrı havuzu kaldırıldı — o havuz Spotify'ın gerçek cezasından habersizdi
    (catalog uçları 429 alırken "temiz" görünüyordu). Artık `api_gate.check`.
    """
    import app.jobs.nightly_sync as mod
    from app.services.api_gate import GateDecision

    called = {"db": False}

    def fake_get_supabase():
        called["db"] = True
        return None

    monkeypatch.setattr(mod, "_get_supabase", fake_get_supabase)
    monkeypatch.setattr(
        "app.services.api_gate.check",
        lambda c, s, **k: GateDecision(allowed=False, reason="blocked", blocked_seconds=300),
    )

    result = await mod.run_nightly_sync()
    assert called["db"] is False  # geçit kontrolü DB sorgusundan önce yapılmalı
    assert result["outcome"] == "blocked"


@pytest.mark.asyncio
async def test_run_nightly_sync_butce_dolunca_atlanir(monkeypatch):
    """Ceza YOKKEN de bütçe bittiyse gece senkronu atlanır.

    Öncelik LOW: gece senkronu ertesi gün de çalışabilir; kalan kotayı
    kullanıcının ekranda gördüğü işlere (paket, son dinlenenler) saklar.
    """
    import app.jobs.nightly_sync as mod
    from app.services.api_gate import GateDecision

    called = {"db": False}

    def fake_get_supabase():
        called["db"] = True
        return None

    monkeypatch.setattr(mod, "_get_supabase", fake_get_supabase)
    monkeypatch.setattr(
        "app.services.api_gate.check",
        lambda c, s, **k: GateDecision(allowed=False, reason="priority", remaining=40, budget=300),
    )

    result = await mod.run_nightly_sync()
    assert called["db"] is False
    assert result["outcome"] == "skipped"
    assert result["gate_reason"] == "priority"
