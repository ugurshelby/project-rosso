"""spotify_playlists — playlist listeleme + snapshot_id kontrolü + item pagination."""
from app.services.spotify_playlists import (
    fetch_user_playlists,
    fetch_playlist_snapshot_id,
    fetch_playlist_items,
)


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def test_fetch_user_playlists_single_page():
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [{"id": "pl1", "name": "My Playlist", "snapshot_id": "snap1",
                           "tracks": {"total": 10}}],
                "next": None,
            })
    result = fetch_user_playlists("tok", _Http())
    assert len(result) == 1
    assert result[0]["snapshot_id"] == "snap1"


def test_fetch_user_playlists_reads_track_count_from_new_items_field():
    """Spotify API (2026 şeması) artık playlist.tracks yerine playlist.items
    kullanıyor — canlı doğrulandı, 2026-07-02. track_count buradan okunmalı."""
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [{"id": "pl2", "name": "New Schema Playlist", "snapshot_id": "snap3",
                           "items": {"href": "...", "total": 16}}],
                "next": None,
            })
    result = fetch_user_playlists("tok", _Http())
    assert result[0]["track_count"] == 16


def test_fetch_user_playlists_prefers_old_tracks_field_if_present():
    """Eski şema (tracks.total) hâlâ desteklenmeli — geriye dönük uyumluluk."""
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [{"id": "pl3", "name": "Old Schema Playlist", "snapshot_id": "snap4",
                           "tracks": {"total": 25}}],
                "next": None,
            })
    result = fetch_user_playlists("tok", _Http())
    assert result[0]["track_count"] == 25


def test_fetch_playlist_snapshot_id_cheap_call():
    class _Http:
        def get(self, url, headers=None, params=None):
            assert params.get("fields") == "snapshot_id"
            return _Resp({"snapshot_id": "snap2"})
    result = fetch_playlist_snapshot_id("tok", "pl1", _Http())
    assert result == "snap2"


def test_fetch_playlist_items_pagination():
    calls = []
    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append(url)
            if len(calls) == 1:
                return _Resp({
                    "items": [{"track": {"id": f"t{i}", "name": "X", "artists": [],
                                          "external_ids": {}}, "added_at": "2026-01-01T00:00:00Z"}
                               for i in range(100)],
                    "next": "https://api.spotify.com/v1/playlists/pl1/items?offset=100",
                })
            return _Resp({"items": [], "next": None})
    result = fetch_playlist_items("tok", "pl1", _Http())
    assert len(result) == 100
    assert result[0]["position"] == 0
    assert result[99]["position"] == 99
