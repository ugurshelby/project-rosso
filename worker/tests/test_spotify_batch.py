"""Spotify batch /tracks?ids= servisi testleri (I/O'suz)."""
from unittest.mock import MagicMock, patch
import pytest

from app.services.spotify_batch import get_tracks_by_ids, _chunk_ids


def _track_obj(tid: str, isrc: str = "USRC1700001") -> dict:
    return {
        "id": tid,
        "name": "Test Track",
        "external_ids": {"isrc": isrc},
        "artists": [{"name": "Artist A"}],
        "duration_ms": 180000,
        "album": {"name": "Test Album"},
    }


def _mock_http_tracks(tracks: list[dict]) -> MagicMock:
    http = MagicMock()
    resp = MagicMock()
    resp.json.return_value = {"tracks": tracks}
    resp.raise_for_status = MagicMock()
    http.get.return_value = resp
    return http


def test_chunk_ids_groups_by_50():
    ids = [str(i) for i in range(120)]
    chunks = list(_chunk_ids(ids, 50))
    assert [len(c) for c in chunks] == [50, 50, 20]


def test_get_tracks_by_ids_returns_metadata_keyed_by_id():
    http = _mock_http_tracks([_track_obj("abc"), _track_obj("def")])
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    out = get_tracks_by_ids(["abc", "def"], "cid", "csec", http)

    assert set(out.keys()) == {"abc", "def"}
    assert out["abc"]["isrc"] == "USRC1700001"
    assert out["abc"]["artists"] == ["Artist A"]
    assert out["abc"]["spotify_id"] == "abc"


def test_get_tracks_by_ids_skips_null_entries():
    # Spotify returns null for unknown ids
    http = _mock_http_tracks([_track_obj("abc"), None])
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    out = get_tracks_by_ids(["abc", "bad"], "cid", "csec", http)
    assert set(out.keys()) == {"abc"}


def test_get_tracks_by_ids_returns_partial_on_quota_exhausted():
    # _with_retry, 429 cap aşımında SpotifyQuotaExhausted fırlatır (gerçek mekanizma).
    # İlk grup başarılı, ikinci grup kota tükenmesiyle fırlatır → kısmi sonuç dönmeli.
    from app.services.spotify_lookup import SpotifyQuotaExhausted
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    ok = MagicMock()
    ok.json.return_value = {"tracks": [_track_obj("a1")]}
    ok.raise_for_status = MagicMock()

    http = MagicMock()  # token cache dolu olduğu için http.get çağrılmaz
    ids = [f"a{i}" for i in range(60)]  # 2 grup (50 + 10)

    with patch(
        "app.services.spotify_batch._with_retry",
        side_effect=[ok, SpotifyQuotaExhausted("cap")],
    ):
        out = get_tracks_by_ids(ids, "cid", "csec", http)

    assert "a1" in out  # ilk grup toplandı
    # ikinci grup atlandı, çökme yok


def test_get_tracks_by_ids_empty_input_returns_empty():
    http = MagicMock()
    out = get_tracks_by_ids([], "cid", "csec", http)
    assert out == {}
    http.get.assert_not_called()
