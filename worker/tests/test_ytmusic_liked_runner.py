"""ytmusic_liked_runner — liked_songs_events yazımı testleri (platform-agnostik şema)."""
from app.pipeline import ytmusic_liked_runner as runner
from app.services.token_cipher import encrypt_token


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


def test_encrypted_access_token_is_decrypted_before_fetch(monkeypatch):
    """DB'deki access_token AES-256-GCM ile şifrelidir — fetch_liked_videos'a
    şifresi çözülmüş halde geçilmeli (canlı testte keşfedilen bug: şifreli
    string doğrudan Google API'ye gönderiliyordu, her zaman başarısız oluyordu)."""
    key = "0123456789abcdef0123456789abcdef"
    encrypted = encrypt_token("real-plaintext-token", key)
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", key)

    seen_tokens = []
    def fake_fetch(tok, h):
        seen_tokens.append(tok)
        return []
    monkeypatch.setattr(runner, "fetch_liked_videos", fake_fetch)

    client = _WriteClient(connections=[{"user_id": "u1", "access_token": encrypted}])
    runner.run_one_ytmusic_liked_sync(client, http=None)

    assert seen_tokens == ["real-plaintext-token"]


def test_no_connections_returns_empty():
    client = _WriteClient(connections=[])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)
    assert result["outcome"] == "empty"
    assert client.liked_events_written == []


def test_fetch_failure_for_one_user_does_not_stop_others(monkeypatch):
    """Bir kullanıcının fetch'i başarısız olsa diğer kullanıcı yine işlenir."""
    calls = {"count": 0}
    def fake_fetch(tok, h):
        calls["count"] += 1
        if tok == "bad-token":
            raise Exception("api error")
        return [{"video_id": "v2", "title": "T2", "channel_title": "C2", "published_at": "2026-01-02T00:00:00Z"}]
    monkeypatch.setattr(runner, "fetch_liked_videos", fake_fetch)

    client = _WriteClient(connections=[
        {"user_id": "u1", "access_token": "bad-token"},
        {"user_id": "u2", "access_token": "good-token"},
    ])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "success"
    assert len(client.liked_events_written) == 1
    assert client.liked_events_written[0]["external_id"] == "v2"
