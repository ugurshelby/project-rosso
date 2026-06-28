"""Spotify per-track /tracks/{id} servisi testleri (I/O'suz).

NOT: /tracks?ids= (batch) Dev Mode'da 403 Forbidden veriyor; /tracks/{id} (tekil)
200 çalışıyor. Bu yüzden servis tekil çağrı + throttle kullanır (2026-06-22 bulgusu).
"""
from unittest.mock import MagicMock, patch, call
import pytest

from app.services.spotify_batch import get_tracks_by_ids


def _track_resp(tid: str, isrc: str = "USRC1700001") -> MagicMock:
    """Tek bir /tracks/{id} 200 yanıtı (tek track objesi döndürür)."""
    resp = MagicMock()
    resp.json.return_value = {
        "id": tid,
        "name": "Test Track",
        "external_ids": {"isrc": isrc},
        "artists": [{"name": "Artist A"}],
        "duration_ms": 180000,
        "album": {"name": "Test Album"},
    }
    resp.raise_for_status = MagicMock()
    return resp


def test_get_tracks_by_ids_returns_metadata_keyed_by_id():
    http = MagicMock()
    http.get.side_effect = [_track_resp("abc"), _track_resp("def")]
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_batch.time.sleep"):
        out, quota_hit = get_tracks_by_ids(["abc", "def"], "cid", "csec", http)

    assert set(out.keys()) == {"abc", "def"}
    assert out["abc"]["isrc"] == "USRC1700001"
    assert out["abc"]["artists"] == ["Artist A"]
    assert out["abc"]["spotify_id"] == "abc"
    # tüm track'ler başarıyla alındı → kota tetiklenmedi
    assert quota_hit is False
    # tekil endpoint: her ID için ayrı GET çağrısı
    assert http.get.call_count == 2


def test_get_tracks_by_ids_uses_single_track_endpoint():
    http = MagicMock()
    http.get.side_effect = [_track_resp("abc")]
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_batch.time.sleep"):
        get_tracks_by_ids(["abc"], "cid", "csec", http)

    # /tracks?ids= (batch, 403) DEĞİL, /tracks/{id} (tekil) kullanılmalı
    url = http.get.call_args.args[0]
    assert url == "https://api.spotify.com/v1/tracks/abc"


def test_get_tracks_by_ids_throttles_between_calls():
    http = MagicMock()
    http.get.side_effect = [_track_resp("a"), _track_resp("b"), _track_resp("c")]
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_batch.time.sleep") as mock_sleep:
        get_tracks_by_ids(["a", "b", "c"], "cid", "csec", http)

    # her çağrı arası throttle uygulanmalı (kota dostu)
    assert mock_sleep.call_count >= 1


def test_get_tracks_by_ids_skips_failed_single_lookup():
    # bir track 404/None dönerse atlanır, diğerleri devam eder
    bad = MagicMock()
    bad.json.return_value = None
    http = MagicMock()
    http.get.side_effect = [_track_resp("ok"), None]  # ikincisi None döner
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_batch.time.sleep"):
        out, quota_hit = get_tracks_by_ids(["ok", "bad"], "cid", "csec", http)
    assert set(out.keys()) == {"ok"}
    # KRİTİK: 404/None gerçek kota değil — quota_hit tetiklenmemeli.
    # (Aksi halde silinmiş track cursor'ı yanlış yere kaydırır.)
    assert quota_hit is False


def test_get_tracks_by_ids_returns_partial_on_quota_exhausted():
    # _with_retry, 429 cap aşımında SpotifyQuotaExhausted fırlatır (gerçek mekanizma).
    # İlk track başarılı, ikinci kota tükenmesiyle fırlatır → kısmi sonuç dönmeli.
    from app.services.spotify_lookup import SpotifyQuotaExhausted
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    http = MagicMock()  # token cache dolu → http.get çağrılmaz (mock _with_retry)

    with patch(
        "app.services.spotify_batch._with_retry",
        side_effect=[_track_resp("a1"), SpotifyQuotaExhausted("cap")],
    ), patch("app.services.spotify_batch.time.sleep"):
        out, quota_hit = get_tracks_by_ids(["a1", "a2"], "cid", "csec", http)

    assert "a1" in out  # ilk track toplandı
    assert "a2" not in out  # kota tükendi, kalan atlandı
    # KRİTİK: gerçek kota tükenmesi → quota_hit=True (açık sinyal).
    assert quota_hit is True


def test_get_tracks_by_ids_empty_input_returns_empty():
    http = MagicMock()
    out, quota_hit = get_tracks_by_ids([], "cid", "csec", http)
    assert out == {}
    assert quota_hit is False
    http.get.assert_not_called()


def test_get_tracks_by_ids_no_token_returns_empty_no_quota():
    # Token alınamazsa boş sonuç döner ama bu bir kota tükenmesi DEĞİL.
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = None
    mod._token_cache["expires_at"] = 0.0
    http = MagicMock()
    with patch("app.services.spotify_batch._get_access_token", return_value=None):
        out, quota_hit = get_tracks_by_ids(["x"], "cid", "csec", http)
    assert out == {}
    assert quota_hit is False
