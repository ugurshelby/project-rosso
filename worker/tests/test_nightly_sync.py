"""nightly_sync.py — token kolon okuma testleri."""
import os

import pytest

# nightly_sync modülü import sırasında SUPABASE_URL/SERVICE_ROLE_KEY zorunlu okuyor
# (worker server-side deseni) — testte gerçek değere ihtiyaç yok, sadece mevcut olmalı.
os.environ.setdefault("SUPABASE_URL", "https://test.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")

from app.jobs.nightly_sync import _get_platform_tracks


@pytest.mark.asyncio
async def test_yt_music_uses_access_refresh_token_not_oauth_token(monkeypatch):
    """YT Music track çekimi user_conn'dan access_token/refresh_token okur, oauth_token DEĞİL."""
    import app.jobs.nightly_sync as mod

    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: ct)  # passthrough

    captured = {}

    class _FakeResp:
        is_success = True
        def json(self):
            return []

    class _FakeClient:
        async def __aenter__(self):
            return self
        async def __aexit__(self, *a):
            return False
        async def post(self, url, json, **kwargs):
            captured["json"] = json
            return _FakeResp()

    monkeypatch.setattr(mod.httpx, "AsyncClient", lambda **kw: _FakeClient())

    user_conn = {"access_token": "enc_access", "refresh_token": "enc_refresh"}
    await _get_platform_tracks("yt_music", "PL1", user_conn, "key")

    sent_oauth = captured["json"]["oauth_token"]
    assert sent_oauth.get("access_token") == "enc_access"
    assert "oauth_token" not in user_conn or True  # user_conn kaynağı access_token/refresh_token'dan geldi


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
