"""nightly_sync.py — token kolon okuma testleri."""
import os

import pytest

# nightly_sync modülü import sırasında SUPABASE_URL/SERVICE_ROLE_KEY zorunlu okuyor
# (worker server-side deseni) — testte gerçek değere ihtiyaç yok, sadece mevcut olmalı.
os.environ.setdefault("SUPABASE_URL", "https://test.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")

@pytest.mark.asyncio
async def test_run_nightly_sync_checks_cooldown_first(monkeypatch):
    """run_nightly_sync başlamadan önce is_blocked kontrolü yapar, bloklandıysa çıkar."""
    import app.jobs.nightly_sync as mod

    called = {"db": False}
    def fake_get_supabase():
        called["db"] = True
        return None
    monkeypatch.setattr(mod, "_get_supabase", fake_get_supabase)
    monkeypatch.setattr(mod.cooldown, "is_blocked", lambda c, p: (True, 300))

    result = await mod.run_nightly_sync()
    assert called["db"] is False  # cooldown kontrolü DB sorgusundan önce yapılmalı
    assert result == {"outcome": "blocked"}
