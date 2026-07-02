"""spotify_recently_played — pagination ile sıfır kayıp fetch testleri."""
from app.services.spotify_recently_played import fetch_recently_played


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def _item(played_at, track_id, isrc=None, duration_ms=210000):
    return {
        "played_at": played_at,
        "track": {
            "id": track_id,
            "name": f"Track {track_id}",
            "artists": [{"name": "Artist"}],
            "external_ids": {"isrc": isrc} if isrc else {},
            "duration_ms": duration_ms,
        },
    }


def test_single_page_no_pagination_needed():
    """50'den az track varsa tek çağrı yeterli, next None."""
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [_item("2026-07-02T10:00:00Z", "t1", "US1234567")],
                "next": None,
            })

    result = fetch_recently_played("token", None, _Http())
    assert len(result) == 1
    assert result[0]["spotify_id"] == "t1"
    assert result[0]["isrc"] == "US1234567"
    assert result[0]["duration_ms"] == 210000


def test_pagination_follows_next_until_null():
    """next dolu olduğu sürece takip edilir, sıfır kayıp."""
    calls = []

    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append((url, params))
            if len(calls) == 1:
                return _Resp({
                    "items": [_item(f"2026-07-02T1{i}:00:00Z", f"t{i}") for i in range(50)],
                    "next": "https://api.spotify.com/v1/me/player/recently-played?before=X",
                })
            return _Resp({
                "items": [_item("2026-07-02T09:00:00Z", "t50")],
                "next": None,
            })

    result = fetch_recently_played("token", None, _Http())
    assert len(result) == 51  # 50 + 1 — sıfır kayıp
    assert len(calls) == 2
    # ikinci çağrı next URL'ini olduğu gibi kullanır (yeni params eklenmez)
    assert calls[1][0] == "https://api.spotify.com/v1/me/player/recently-played?before=X"


def test_after_param_used_when_provided():
    """after_ms verilirse ilk çağrıya after parametresi eklenir."""
    captured = {}

    class _Http:
        def get(self, url, headers=None, params=None):
            captured["params"] = params
            return _Resp({"items": [], "next": None})

    fetch_recently_played("token", 1719900000000, _Http())
    assert captured["params"]["after"] == 1719900000000


def test_401_raises_auth_error():
    """401 → AuthError yükseltilir (çağıran is_active=false yapabilsin diye)."""
    import httpx
    import pytest
    from app.services.spotify_recently_played import fetch_recently_played, SpotifyAuthError

    class _Resp:
        status_code = 401
        def raise_for_status(self):
            raise httpx.HTTPStatusError("401", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, headers=None, params=None): return _Resp()

    with pytest.raises(SpotifyAuthError):
        fetch_recently_played("token", None, _Http())


def test_429_raises_rate_limit_error_with_retry_after():
    """429 → SpotifyRateLimitError(retry_after) yükseltilir."""
    import httpx
    import pytest
    from app.services.spotify_recently_played import fetch_recently_played, SpotifyRateLimitError

    class _Resp:
        status_code = 429
        headers = {"Retry-After": "30"}
        def raise_for_status(self):
            raise httpx.HTTPStatusError("429", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, headers=None, params=None): return _Resp()

    with pytest.raises(SpotifyRateLimitError) as exc:
        fetch_recently_played("token", None, _Http())
    assert exc.value.retry_after == 30.0
