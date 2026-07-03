"""youtube_token — worker-tarafı YT Music access token okuma + refresh testleri.

get_valid_spotify_token (app/services/spotify_token.py) ile aynı desen —
resmi YouTube Data API'si (liked videos) ytmusicapi'nin RefreshingToken
mekanizmasından bağımsız çalıştığı için kendi refresh'ini gerektiriyor
(canlı keşif, 2026-07-03: token 1 gündür expired, hiçbir yenileme yoktu,
her cron 401 alıyordu)."""
from datetime import datetime, timedelta, timezone

from app.services.youtube_token import get_valid_youtube_token


class _Query:
    def __init__(self, rows):
        self._rows = rows
    def select(self, *a, **k): return self
    def eq(self, *a, **k): return self
    def update(self, payload):
        self._payload = payload
        return self
    def execute(self):
        return type("R", (), {"data": self._rows})()


class _Client:
    def __init__(self, rows):
        self._rows = rows
        self.updated_payload = None
    def table(self, name):
        q = _Query(self._rows)
        orig_execute = q.execute
        def execute():
            if hasattr(q, "_payload"):
                self.updated_payload = q._payload
            return orig_execute()
        q.execute = execute
        return q


def test_token_not_expired_returns_decrypted_access_token(monkeypatch):
    """Token süresi dolmamışsa refresh YAPILMAZ, direkt decrypt edilip döner."""
    import app.services.youtube_token as mod
    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: f"plain-{ct}")

    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _Client([{
        "access_token": "enc_access", "refresh_token": "enc_refresh",
        "token_expires": future, "is_active": True,
    }])

    token = get_valid_youtube_token(client, "user1", "key", http=None)
    assert token == "plain-enc_access"


def test_token_expired_refreshes_and_updates_db(monkeypatch):
    """Token süresi dolmuşsa Google'a refresh atılır, DB güncellenir, yeni token döner."""
    import app.services.youtube_token as mod
    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: f"plain-{ct}")
    monkeypatch.setattr(mod, "encrypt_token", lambda pt, key: f"enc-{pt}")

    class _Resp:
        status_code = 200
        def json(self):
            return {"access_token": "new_access", "expires_in": 3600}
        def raise_for_status(self): pass

    seen_calls = []
    class _Http:
        def post(self, url, data=None, timeout=10):
            seen_calls.append((url, data))
            return _Resp()

    past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    client = _Client([{
        "access_token": "enc_old", "refresh_token": "enc_refresh",
        "token_expires": past, "is_active": True,
    }])

    token = get_valid_youtube_token(client, "user1", "key", http=_Http())
    assert token == "new_access"
    assert client.updated_payload["access_token"] == "enc-new_access"
    assert seen_calls[0][0] == "https://oauth2.googleapis.com/token"
    assert seen_calls[0][1]["refresh_token"] == "plain-enc_refresh"


def test_refresh_failure_returns_none(monkeypatch):
    """Google refresh isteği başarısız olursa None döner (crash yok)."""
    import app.services.youtube_token as mod
    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: f"plain-{ct}")

    class _Http:
        def post(self, url, data=None, timeout=10):
            raise ConnectionError("network down")

    past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    client = _Client([{
        "access_token": "enc_old", "refresh_token": "enc_refresh",
        "token_expires": past, "is_active": True,
    }])

    token = get_valid_youtube_token(client, "user1", "key", http=_Http())
    assert token is None


def test_no_connection_returns_none():
    """Bağlantı yoksa None döner."""
    client = _Client([])
    token = get_valid_youtube_token(client, "user1", "key", http=None)
    assert token is None
