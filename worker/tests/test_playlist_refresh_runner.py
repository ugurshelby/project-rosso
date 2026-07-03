"""playlist_refresh_runner — snapshot_id diff ile playlist tazeleme testleri."""
from app.pipeline import playlist_refresh_runner as runner


class _WriteClient:
    def __init__(self, connections, existing_playlists):
        self._connections = connections
        self._existing_playlists = existing_playlists
        self.playlists_upserted: list[dict] = []
        self.playlist_tracks_deleted_for: list[str] = []
        self.playlist_tracks_inserted: list[dict] = []
        self.tracks_inserted: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._filters = {}
                self._is_delete = False
                self._is_insert = False
            def select(self, *a, **k): return self
            def eq(self, col, val):
                self._filters[col] = val
                if self._is_delete and col == "playlist_id":
                    client.playlist_tracks_deleted_for.append(val)
                return self
            def limit(self, *a, **k): return self
            def ilike(self, *a, **k): return self
            def delete(self):
                self._is_delete = True
                return self
            def upsert(self, payload, **k):
                self._payload = payload
                return self
            def insert(self, payload):
                self._payload = payload
                self._is_insert = True
                return self
            def execute(self):
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "playlists" and hasattr(self, "_payload"):
                    client.playlists_upserted.append(self._payload)
                    return type("R", (), {"data": [{**self._payload, "id": "pl-db-1"}]})()
                if name == "playlists":
                    return type("R", (), {"data": client._existing_playlists})()
                if name == "playlist_tracks" and self._is_delete:
                    return type("R", (), {"data": []})()
                if name == "playlist_tracks" and hasattr(self, "_payload") and getattr(self, "_is_insert", False):
                    client.playlist_tracks_inserted.append(self._payload)
                    return type("R", (), {"data": []})()
                if name == "tracks" and getattr(self, "_is_insert", False):
                    new_id = f"new-track-{len(client.tracks_inserted)}"
                    client.tracks_inserted.append(self._payload)
                    return type("R", (), {"data": [{**self._payload, "id": new_id}]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_snapshot_id_unchanged_skips_item_fetch(monkeypatch):
    """snapshot_id (fetch_user_playlists yanıtından) DB'dekiyle aynıysa
    fetch_playlist_items ÇAĞRILMAZ — ayrı bir snapshot_id GET'i de YAPILMAZ."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner, "fetch_user_playlists", lambda tok, h: [
        {"spotify_id": "pl1", "name": "P1", "snapshot_id": "same", "track_count": 5},
    ])

    called = {"items": False}
    def fake_items(tok, pid, h):
        called["items"] = True
        return []
    monkeypatch.setattr(runner, "fetch_playlist_items", fake_items)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc"}],
        existing_playlists=[{"id": "pl-db-1", "platform_id": "pl1", "snapshot_id": "same"}],
    )
    result = runner.run_one_playlist_refresh(client, http=None, crypto_key="key")

    assert called["items"] is False
    assert result["outcome"] == "success"


def test_snapshot_id_changed_fetches_items_and_reinserts(monkeypatch):
    """snapshot_id değiştiyse item'lar çekilir; playlist_tracks önce silinir
    sonra sırayla yeniden eklenir (UNIQUE(playlist_id, position) constraint'i
    upsert ile çakışır — Fable 5 keşif bulgusu, 2026-07-02)."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner, "fetch_user_playlists", lambda tok, h: [
        {"spotify_id": "pl1", "name": "P1", "snapshot_id": "new", "track_count": 1},
    ])
    monkeypatch.setattr(runner, "fetch_playlist_items", lambda tok, pid, h: [
        {"spotify_id": "t1", "isrc": None, "title": "Song", "artists": ["A"],
         "position": 0, "added_at": "2026-01-01T00:00:00Z"},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc"}],
        existing_playlists=[{"id": "pl-db-1", "platform_id": "pl1", "snapshot_id": "old"}],
    )
    result = runner.run_one_playlist_refresh(client, http=None, crypto_key="key")

    assert len(client.playlists_upserted) == 1
    assert client.playlists_upserted[0]["snapshot_id"] == "new"
    assert "pl-db-1" in client.playlist_tracks_deleted_for  # önce tam silme
    assert len(client.playlist_tracks_inserted) == 1        # sonra yeniden ekleme
    assert client.playlist_tracks_inserted[0]["position"] == 0
    # UI'da "son senkron" göstergesi için synced_at doldurulmalı (2026-07-03 keşfi:
    # playlists.synced_at kolonu var ama hiç yazılmıyordu)
    assert client.playlists_upserted[0]["synced_at"] is not None


def test_resolve_or_create_track_skips_empty_garbage():
    """Boş title/artists/spotify_id olan item için track INSERT edilmez, None
    döner (P0 çöp bug'ı guard'ı, 2026-07-03)."""
    class _Repo:
        def find_by_spotify_id(self, sid):
            return None
    client = _WriteClient(connections=[], existing_playlists=[])

    garbage = {"spotify_id": None, "isrc": None, "title": "", "artists": [], "position": 0}
    result = runner._resolve_or_create_track(client, _Repo(), garbage)

    assert result is None
    assert client.tracks_inserted == []  # hiç insert yok


def test_garbage_items_not_inserted_into_playlist_tracks(monkeypatch):
    """fetch_playlist_items çöp item döndürürse (boş item), playlist_tracks'e
    hiçbir satır yazılmaz."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner, "fetch_user_playlists", lambda tok, h: [
        {"spotify_id": "pl1", "name": "P1", "snapshot_id": "new", "track_count": 2},
    ])
    monkeypatch.setattr(runner, "fetch_playlist_items", lambda tok, pid, h: [
        {"spotify_id": None, "isrc": None, "title": "", "artists": [], "position": 0,
         "added_at": None},
        {"spotify_id": "t1", "isrc": None, "title": "Real", "artists": ["A"],
         "position": 1, "added_at": "2026-01-01T00:00:00Z"},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc"}],
        existing_playlists=[{"id": "pl-db-1", "platform_id": "pl1", "snapshot_id": "old"}],
    )
    runner.run_one_playlist_refresh(client, http=None, crypto_key="key")

    # Sadece gerçek track (t1) yazılmalı, çöp değil
    assert len(client.playlist_tracks_inserted) == 1
    assert len(client.tracks_inserted) == 1
