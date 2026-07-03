"""recently_played_runner — play_events yazımı + yeni track INSERT + ISRC testleri."""
from app.pipeline import recently_played_runner as runner


class _WriteClient:
    """Fake Supabase client — connections + tracks + play_events izler."""
    def __init__(self, connections, existing_tracks):
        self._connections = connections
        self._existing_tracks = existing_tracks
        self.play_events_written: list[dict] = []
        self.tracks_inserted: list[dict] = []
        self.last_sync_updated: dict[str, str] = {}
        self.deactivated: list[str] = []

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._filters = {}
                self._payload = None
            def select(self, *a, **k): return self
            def eq(self, col, val):
                self._filters[col] = val
                return self
            def limit(self, *a, **k): return self
            def ilike(self, *a, **k): return self
            def insert(self, payload):
                self._payload = payload
                self._insert = True
                return self
            def upsert(self, payload, **k):
                self._payload = payload
                self._upsert = True
                return self
            def update(self, payload):
                self._payload = payload
                self._update = True
                return self
            def execute(self):
                if name == "platform_connections" and hasattr(self, "_update"):
                    if self._payload.get("is_active") is False:
                        client.deactivated.append(self._filters.get("user_id", ""))
                    if "last_recently_played_sync_at" in self._payload:
                        client.last_sync_updated[self._filters.get("user_id", "")] = \
                            self._payload.get("last_recently_played_sync_at")
                    return type("R", (), {"data": []})()
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "tracks" and hasattr(self, "_insert"):
                    new_id = f"new-{len(client.tracks_inserted)}"
                    client.tracks_inserted.append(self._payload)
                    return type("R", (), {"data": [{**self._payload, "id": new_id}]})()
                if name == "tracks":
                    return type("R", (), {"data": client._existing_tracks})()
                if name == "play_events" and hasattr(self, "_upsert"):
                    client.play_events_written.append(self._payload)
                    return type("R", (), {"data": [self._payload]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_new_track_inserted_with_isrc_and_play_event_written(monkeypatch):
    """Eşleşmeyen track yeni satır olarak eklenir (ISRC dahil), play_event yazılır."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))
    monkeypatch.setattr(runner, "fetch_recently_played", lambda tok, after, h: [
        {"played_at": "2026-07-02T10:00:00Z", "spotify_id": "sp1", "title": "Song",
         "artists": ["Artist"], "isrc": "US1234567", "duration_ms": 180000},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],  # eşleşme yok → yeni INSERT
    )

    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")

    assert result["outcome"] == "success"
    assert len(client.tracks_inserted) == 1
    assert client.tracks_inserted[0]["isrc"] == "US1234567"
    assert client.tracks_inserted[0]["spotify_id"] == "sp1"
    assert len(client.play_events_written) == 1
    assert client.play_events_written[0]["source"] == "api_realtime"
    # ms_played gerçek track süresinden gelir (Spotify recently-played API bunu vermez,
    # track.duration_ms fallback kullanılır — Fable 5 keşif bulgusu, 2026-07-02)
    assert client.play_events_written[0]["ms_played"] == 180000
    assert client.last_sync_updated["u1"] == "2026-07-02T10:00:00Z"


def test_empty_garbage_item_not_inserted(monkeypatch):
    """Boş title/artists/spotify_id olan item track olarak INSERT edilmez,
    play_event de yazılmaz (P0 çöp bug'ı guard'ı, 2026-07-03)."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))
    monkeypatch.setattr(runner, "fetch_recently_played", lambda tok, after, h: [
        {"played_at": "2026-07-02T10:00:00Z", "spotify_id": None, "title": "",
         "artists": [], "isrc": None, "duration_ms": 0},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],
    )
    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")

    assert result["outcome"] == "success"
    assert client.tracks_inserted == []       # çöp track INSERT edilmez
    assert client.play_events_written == []   # play_event de yazılmaz


def test_blocked_provider_skips_sync():
    """Cooldown aktifse hiçbir işlem yapılmaz."""
    import app.pipeline.recently_played_runner as r
    orig_is_blocked = r.cooldown.is_blocked
    r.cooldown.is_blocked = lambda c, p: (True, 300)
    try:
        client = _WriteClient(connections=[], existing_tracks=[])
        result = r.run_one_recently_played_sync(client, http=None, crypto_key="key")
        assert result["outcome"] == "blocked"
    finally:
        r.cooldown.is_blocked = orig_is_blocked


def test_401_deactivates_connection(monkeypatch):
    """401 alınca platform_connections.is_active=false yazılır, cron devam eder."""
    from app.services.spotify_recently_played import SpotifyAuthError
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))

    def raise_401(tok, after, h):
        raise SpotifyAuthError()
    monkeypatch.setattr(runner, "fetch_recently_played", raise_401)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],
    )
    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")
    assert result["outcome"] == "success"  # cron çökmeden devam eder
    assert client.deactivated == ["u1"]


def test_429_sets_cooldown_and_stops_batch(monkeypatch):
    """429 alınca set_cooldown çağrılır, kalan kullanıcılar bu turda işlenmez."""
    from app.services.spotify_recently_played import SpotifyRateLimitError
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))

    def raise_429(tok, after, h):
        raise SpotifyRateLimitError(30.0)
    monkeypatch.setattr(runner, "fetch_recently_played", raise_429)

    cooldowns = []
    monkeypatch.setattr(runner.cooldown, "set_cooldown",
                        lambda c, p, ra, reason: cooldowns.append((p, ra)))

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],
    )
    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")
    assert ("spotify_recently_played", 30.0) in cooldowns
