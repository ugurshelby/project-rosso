"""Spotify lookup servisi testleri — G.2/G.3 (I/O'suz)."""
from unittest.mock import MagicMock, patch
import pytest

from app.services.spotify_lookup import (
    search_track,
    upsert_track,
    lookup_and_upsert,
    _with_retry,
)


# ─── _with_retry ─────────────────────────────────────────────────────────────

def test_retry_succeeds_on_first_attempt():
    fn = MagicMock(return_value="ok")
    result = _with_retry(fn)
    assert result == "ok"
    fn.assert_called_once()


def test_retry_raises_non_retriable_immediately():
    import httpx
    mock_resp = MagicMock()
    mock_resp.status_code = 404
    mock_resp.headers = {}
    err = httpx.HTTPStatusError("not found", request=MagicMock(), response=mock_resp)
    fn = MagicMock(side_effect=err)
    with pytest.raises(httpx.HTTPStatusError):
        _with_retry(fn)
    assert fn.call_count == 1  # 404 → retry değil


def test_retry_exhausts_on_generic_error():
    import os
    fn = MagicMock(side_effect=ConnectionError("timeout"))
    with patch("app.services.spotify_lookup._MAX_RETRIES", 2), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep"):
        with pytest.raises(ConnectionError):
            _with_retry(fn)
    assert fn.call_count == 2


def test_retry_after_over_cap_aborts_without_sleeping():
    """429 Retry-After cap'i aşıyorsa worker SAATLERCE sleep etmemeli.

    Gerçek olay (2026-06-22): Spotify Retry-After=70771 (~19.6 saat) döndürdü,
    worker time.sleep(70771) ile saatlerce bloke oldu → tüm job asılı kaldı.
    Doğru davranış: cap aşılırsa hiç sleep yapmadan SpotifyQuotaExhausted fırlatır
    (circuit-breaker sinyali) → çağıran o job için lookup'ı bırakır
    (project rules §2 servis izolasyonu, §3 event silinmez).
    """
    import httpx
    from app.services.spotify_lookup import SpotifyQuotaExhausted

    mock_resp = MagicMock()
    mock_resp.status_code = 429
    mock_resp.headers = {"Retry-After": "70771"}  # ~19.6 saat
    err = httpx.HTTPStatusError("rate limited", request=MagicMock(), response=mock_resp)
    fn = MagicMock(side_effect=err)

    with patch("app.services.spotify_lookup._MAX_RETRIES", 3), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep") as mock_sleep:
        with pytest.raises(SpotifyQuotaExhausted):
            _with_retry(fn)

    # Kritik: cap'i aşan Retry-After için HİÇ sleep yapılmamalı (saatlerce bloke yok)
    mock_sleep.assert_not_called()
    # Ve absürt bekleme için boşuna tekrar denenmemeli
    assert fn.call_count == 1


def test_retry_after_within_cap_sleeps_capped_value():
    """429 Retry-After cap içindeyse normal retry: bekle ve tekrar dene."""
    import httpx
    from app.services.spotify_lookup import _MAX_RETRY_AFTER

    mock_resp = MagicMock()
    mock_resp.status_code = 429
    mock_resp.headers = {"Retry-After": "5"}  # cap (60) altında
    err = httpx.HTTPStatusError("rate limited", request=MagicMock(), response=mock_resp)
    # İlk 429, sonra başarı
    fn = MagicMock(side_effect=[err, "ok"])

    with patch("app.services.spotify_lookup._MAX_RETRIES", 3), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep") as mock_sleep:
        result = _with_retry(fn)

    assert result == "ok"
    slept = [call.args[0] for call in mock_sleep.call_args_list]
    assert slept == [5.0]
    assert all(s <= _MAX_RETRY_AFTER for s in slept)


# ─── search_track ────────────────────────────────────────────────────────────

def _mock_http(json_data: dict) -> MagicMock:
    http = MagicMock()
    resp = MagicMock()
    resp.json.return_value = json_data
    resp.raise_for_status = MagicMock()
    http.get.return_value = resp
    http.post.return_value = resp  # token endpoint
    return http


def _spotify_item(track_id: str = "abc123", isrc: str = "USRC1700609") -> dict:
    return {
        "id": track_id,
        "name": "Test Track",
        "external_ids": {"isrc": isrc},
        "artists": [{"name": "Artist A"}],
        "duration_ms": 180000,
        "album": {"name": "Test Album"},
    }


def test_search_track_returns_metadata():
    payload = {"tracks": {"items": [_spotify_item()]}}
    http = _mock_http(payload)

    # Token cache'i sıfırla
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    result = search_track("Test Track", "Artist A", "cid", "csecret", http)
    assert result is not None
    assert result["spotify_id"] == "abc123"
    assert result["isrc"] == "USRC1700609"
    assert result["artists"] == ["Artist A"]


def test_search_track_returns_none_when_no_results():
    payload = {"tracks": {"items": []}}
    http = _mock_http(payload)

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    result = search_track("Unknown", "Unknown Artist", "cid", "csecret", http)
    assert result is None


def test_search_track_returns_none_on_http_error():
    http = MagicMock()
    http.get.side_effect = Exception("network error")

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_lookup._MAX_RETRIES", 1), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep"):
        result = search_track("Track", "Artist", "cid", "csecret", http)
    assert result is None


# ─── upsert_track ────────────────────────────────────────────────────────────

def test_upsert_track_returns_id():
    client = MagicMock()
    mock_res = MagicMock()
    mock_res.data = [{"id": "track-uuid-1"}]
    (
        client.table.return_value
        .upsert.return_value
        .execute.return_value
    ) = mock_res

    track_data = {
        "spotify_id": "abc123",
        "isrc": "USRC1700609",
        "title": "Test Track",
        "artists": ["Artist A"],
        "duration_ms": 180000,
        "album": "Test Album",
    }
    result = upsert_track(track_data, client)
    assert result == "track-uuid-1"


def test_upsert_track_returns_none_on_error():
    client = MagicMock()
    client.table.return_value.upsert.return_value.execute.side_effect = Exception("DB error")
    track_data = {"spotify_id": "abc", "title": "T", "artists": []}
    result = upsert_track(track_data, client)
    assert result is None


# ─── lookup_and_upsert ───────────────────────────────────────────────────────

def test_lookup_and_upsert_full_pipeline():
    payload = {"tracks": {"items": [_spotify_item("xyz999")]}}
    http = _mock_http(payload)

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    supabase = MagicMock()
    mock_res = MagicMock()
    mock_res.data = [{"id": "db-id-1"}]
    supabase.table.return_value.upsert.return_value.execute.return_value = mock_res

    track_id = lookup_and_upsert("Track", "Artist", "cid", "csecret", http, supabase)
    assert track_id == "db-id-1"


def test_lookup_and_upsert_returns_none_when_search_fails():
    http = MagicMock()
    http.get.side_effect = Exception("network")

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_lookup._MAX_RETRIES", 1), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep"):
        result = lookup_and_upsert("T", "A", "cid", "csecret", http, MagicMock())
    assert result is None


# ─── Circuit breaker: kota tükenmesi sinyali ────────────────────────────────

def test_lookup_raises_quota_exhausted_on_over_cap_429():
    """Cap'i aşan 429 (kota tükendi) → SpotifyQuotaExhausted fırlat.

    Çağıran (process_export) bunu yakalayıp circuit'i açar: o job boyunca
    Spotify lookup'ı tamamen bırakır → binlerce boşuna istek + HTTP/2 çöküşü önlenir.
    """
    import httpx
    from app.services.spotify_lookup import SpotifyQuotaExhausted

    mock_resp = MagicMock()
    mock_resp.status_code = 429
    mock_resp.headers = {"Retry-After": "70771"}  # cap üstü → kota tükendi
    err = httpx.HTTPStatusError("rate limited", request=MagicMock(), response=mock_resp)

    http = MagicMock()
    http.get.side_effect = err

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    with patch("app.services.spotify_lookup._MAX_RETRIES", 3), \
         patch("app.services.spotify_lookup._RETRY_BASE_DELAY", 0.0), \
         patch("time.sleep"):
        with pytest.raises(SpotifyQuotaExhausted):
            lookup_and_upsert("Track", "Artist", "cid", "csecret", http, MagicMock())


def test_lookup_returns_none_on_normal_not_found():
    """Sonuç yoksa (normal 'bulunamadı') None döner — quota exhausted DEĞİL."""
    payload = {"tracks": {"items": []}}
    http = _mock_http(payload)

    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    result = lookup_and_upsert("Unknown", "Nobody", "cid", "csecret", http, MagicMock())
    assert result is None  # exception YOK, sadece None
