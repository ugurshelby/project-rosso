"""ytmusic_liked_runner — liked_songs_events yazımı testleri (platform-agnostik şema).

get_valid_youtube_token (app/services/youtube_token.py) token okuma/yenileme
sorumluluğunu üstlendi (canlı keşif, 2026-07-03: token expired olduğunda
hiçbir yenileme yoktu, her cron 401 alıyordu) — runner artık bu fonksiyonu
kullanıyor, kendi ayrı test kapsamı test_youtube_token.py'de.
"""
from app.pipeline import ytmusic_liked_runner as runner


class _WriteClient:
    def __init__(self, connections):
        self._connections = connections
        self.liked_events_written: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def select(self, *a, **k): return self
            def eq(self, *a, **k): return self
            def upsert(self, payload, **k):
                self._payload = payload
                return self
            def execute(self):
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "liked_songs_events" and hasattr(self, "_payload"):
                    client.liked_events_written.append(self._payload)
                    return type("R", (), {"data": [self._payload]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_liked_videos_written_as_events(monkeypatch):
    """YT Music beğenisi liked_songs_events'e platform='yt_music' + external_id ile yazılır."""
    monkeypatch.setattr(runner, "get_valid_youtube_token", lambda client, user_id, key, http: "valid-token")
    monkeypatch.setattr(runner, "fetch_liked_videos", lambda tok, h: [
        {"video_id": "v1", "title": "Song", "channel_title": "Artist", "published_at": "2026-01-01T00:00:00Z"},
    ])

    client = _WriteClient(connections=[{"user_id": "u1", "access_token": "tok"}])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "success"
    assert len(client.liked_events_written) == 1
    written = client.liked_events_written[0]
    assert written["platform"] == "yt_music"
    assert written["external_id"] == "v1"
    assert written["event_type"] == "liked"
    assert written["occurred_at"] == "2026-01-01T00:00:00Z"
    # spotify_uri bu kayıt için doldurulmamalı (Spotify'a özel alan)
    assert "spotify_uri" not in written or written.get("spotify_uri") is None


def test_token_fetch_uses_get_valid_youtube_token(monkeypatch):
    """Runner artık token'ı dogrudan degil, get_valid_youtube_token uzerinden alir
    (bu fonksiyon gerekirse otomatik refresh yapar)."""
    seen_args = []
    def fake_get_token(client, user_id, key, http):
        seen_args.append((user_id, key))
        return "refreshed-token"
    monkeypatch.setattr(runner, "get_valid_youtube_token", fake_get_token)

    seen_tokens = []
    def fake_fetch(tok, h):
        seen_tokens.append(tok)
        return []
    monkeypatch.setattr(runner, "fetch_liked_videos", fake_fetch)

    client = _WriteClient(connections=[{"user_id": "u1", "access_token": "irrelevant"}])
    runner.run_one_ytmusic_liked_sync(client, http=None, crypto_key="mykey")

    assert seen_args == [("u1", "mykey")]
    assert seen_tokens == ["refreshed-token"]


def test_no_token_skips_user(monkeypatch):
    """get_valid_youtube_token None dönerse fetch çağrılmaz, event yazılmaz.
    B11: tek kullanıcı ve o da tokensızsa outcome 'error' — 'success' DEĞİL."""
    monkeypatch.setattr(runner, "get_valid_youtube_token", lambda client, user_id, key, http: None)
    fetch_called = []
    monkeypatch.setattr(runner, "fetch_liked_videos", lambda tok, h: fetch_called.append(1))

    client = _WriteClient(connections=[{"user_id": "u1", "access_token": "tok"}])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "error"   # tek bağlantı, token ölü → gerçek arıza
    assert fetch_called == []
    assert client.liked_events_written == []


def test_no_connections_returns_empty():
    client = _WriteClient(connections=[])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)
    assert result["outcome"] == "empty"
    assert client.liked_events_written == []


def test_fetch_failure_for_one_user_does_not_stop_others(monkeypatch):
    """Bir kullanıcının fetch'i başarısız olsa diğer kullanıcı yine işlenir.
    B11: karışık sonuç artık 'partial' — bir kullanıcı patlarken 'success' DEMEZ."""
    monkeypatch.setattr(runner, "get_valid_youtube_token", lambda client, user_id, key, http: f"token-{user_id}")

    def fake_fetch(tok, h):
        if tok == "token-u1":
            raise Exception("api error")
        return [{"video_id": "v2", "title": "T2", "channel_title": "C2", "published_at": "2026-01-02T00:00:00Z"}]
    monkeypatch.setattr(runner, "fetch_liked_videos", fake_fetch)

    client = _WriteClient(connections=[
        {"user_id": "u1", "access_token": "bad-token"},
        {"user_id": "u2", "access_token": "good-token"},
    ])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    # diğer kullanıcı işlendi (izolasyon korunur) AMA sonuç dürüst: partial
    assert result["outcome"] == "partial"
    assert result["errors"] == 1
    assert len(client.liked_events_written) == 1
    assert client.liked_events_written[0]["external_id"] == "v2"


def test_all_tokens_dead_reports_error_not_success(monkeypatch):
    """B11: token yenilenemeyince kullanıcı sessizce atlanıp 'success' denmesin.
    Tüm bağlantılar tokensızsa outcome='error' (Railway'de gördüğümüz asıl bug)."""
    monkeypatch.setattr(runner, "get_valid_youtube_token", lambda client, user_id, key, http: None)
    monkeypatch.setattr(runner, "fetch_liked_videos", lambda tok, h: [])

    client = _WriteClient(connections=[
        {"user_id": "u1", "access_token": "expired"},
        {"user_id": "u2", "access_token": "expired"},
    ])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "error"     # "success, events:0" DEĞİL
    assert result["errors"] == 2
    assert result["events_written"] == 0


def test_partial_when_one_token_dead_one_ok(monkeypatch):
    """B11: bir token ölü, biri sağlam → partial (kısmen çalıştı, dürüst)."""
    def token(client, user_id, key, http):
        return None if user_id == "u1" else "good"
    monkeypatch.setattr(runner, "get_valid_youtube_token", token)
    monkeypatch.setattr(runner, "fetch_liked_videos", lambda tok, h: [
        {"video_id": "v9", "title": "T", "channel_title": "C", "published_at": "2026-01-03T00:00:00Z"},
    ])

    client = _WriteClient(connections=[
        {"user_id": "u1", "access_token": "expired"},
        {"user_id": "u2", "access_token": "good"},
    ])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "partial"
    assert result["errors"] == 1
    assert result["events_written"] == 1
