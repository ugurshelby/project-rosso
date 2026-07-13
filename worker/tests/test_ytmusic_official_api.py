"""YouTube Data API v3 (resmi) tabanlı playlist yazma — ytmusicapi'nin OAuth ile
kırık iç API çağrılarının yerine geçer (canlı keşif, 2026-07-04)."""
from unittest.mock import MagicMock, patch

import pytest


def _fake_response(status_code=200, json_data=None, text=""):
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = json_data or {}
    resp.text = text
    resp.ok = status_code < 400
    return resp


# ─── search_video_official ────────────────────────────────────────────────────

def test_search_video_official_returns_best_match(monkeypatch):
    from app.services import ytmusic_official

    monkeypatch.setattr(
        ytmusic_official, "increment_and_check", lambda client: 1
    )

    fake_search_response = _fake_response(200, {
        "items": [
            {
                "id": {"videoId": "abc123"},
                "snippet": {"title": "Motive - Sehrime Bombalar", "channelTitle": "Motive"},
            }
        ]
    })
    with patch("app.services.ytmusic_official.requests.get", return_value=fake_search_response):
        result = ytmusic_official.search_video_official(
            client=MagicMock(), access_token="tok", title="Sehrime Bombalar", artist="Motive"
        )

    assert result is not None
    assert result["video_id"] == "abc123"


def test_search_video_official_returns_none_when_no_results(monkeypatch):
    from app.services import ytmusic_official

    monkeypatch.setattr(ytmusic_official, "increment_and_check", lambda client: 1)
    fake_response = _fake_response(200, {"items": []})
    with patch("app.services.ytmusic_official.requests.get", return_value=fake_response):
        result = ytmusic_official.search_video_official(
            client=MagicMock(), access_token="tok", title="xxxx", artist="yyyy"
        )
    assert result is None


def test_search_video_official_raises_quota_exceeded_before_calling_api(monkeypatch):
    from app.services import ytmusic_official

    monkeypatch.setattr(ytmusic_official, "increment_and_check", lambda client: 101)

    with patch("app.services.ytmusic_official.requests.get") as mock_get:
        with pytest.raises(ytmusic_official.YtQuotaExceededError):
            ytmusic_official.search_video_official(
                client=MagicMock(), access_token="tok", title="x", artist="y"
            )
        mock_get.assert_not_called()


# ─── create_playlist_official ─────────────────────────────────────────────────

def test_create_playlist_official_returns_playlist_id():
    from app.services import ytmusic_official

    fake_response = _fake_response(200, {"id": "PLxyz"})
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        result = ytmusic_official.create_playlist_official(
            access_token="tok", title="Rosso Test", description=""
        )
    assert result == "PLxyz"


def test_create_playlist_official_sanitizes_angle_brackets():
    from app.services import ytmusic_official

    fake_response = _fake_response(200, {"id": "PLxyz"})
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response) as mock_post:
        ytmusic_official.create_playlist_official(
            access_token="tok", title="<script>Rosso</script>", description="desc <b>"
        )
    sent_json = mock_post.call_args.kwargs["json"]
    assert "<" not in sent_json["snippet"]["title"]
    assert ">" not in sent_json["snippet"]["title"]


def test_create_playlist_official_raises_on_max_playlists_error():
    from app.services import ytmusic_official

    fake_response = _fake_response(
        400,
        {"error": {"errors": [{"reason": "maxPlaylistExceeded"}]}},
        text='{"error": {"errors": [{"reason": "maxPlaylistExceeded"}]}}',
    )
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        with pytest.raises(ytmusic_official.YtMaxPlaylistsError):
            ytmusic_official.create_playlist_official(
                access_token="tok", title="Rosso Test", description=""
            )


# ─── add_playlist_item_official ───────────────────────────────────────────────

def test_add_playlist_item_official_success():
    from app.services import ytmusic_official

    fake_response = _fake_response(200, {"id": "item1"})
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        result = ytmusic_official.add_playlist_item_official(
            access_token="tok", playlist_id="PL1", video_id="vid1"
        )
    assert result == "added"


def test_add_playlist_item_official_skips_duplicate():
    from app.services import ytmusic_official

    fake_response = _fake_response(
        409,
        {"error": {"errors": [{"reason": "videoAlreadyInPlaylist"}]}},
        text='{"error": {"errors": [{"reason": "videoAlreadyInPlaylist"}]}}',
    )
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        result = ytmusic_official.add_playlist_item_official(
            access_token="tok", playlist_id="PL1", video_id="vid1"
        )
    assert result == "duplicate_skipped"


def test_add_playlist_item_official_raises_on_playlist_full():
    from app.services import ytmusic_official

    fake_response = _fake_response(
        403,
        {"error": {"errors": [{"reason": "playlistContainsMaximumNumberOfVideos"}]}},
        text='{"error": {"errors": [{"reason": "playlistContainsMaximumNumberOfVideos"}]}}',
    )
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        with pytest.raises(ytmusic_official.YtPlaylistFullError):
            ytmusic_official.add_playlist_item_official(
                access_token="tok", playlist_id="PL1", video_id="vid1"
            )


def test_add_playlist_item_official_returns_not_found_for_missing_video():
    from app.services import ytmusic_official

    fake_response = _fake_response(
        404,
        {"error": {"errors": [{"reason": "videoNotFound"}]}},
        text='{"error": {"errors": [{"reason": "videoNotFound"}]}}',
    )
    with patch("app.services.ytmusic_official.requests.post", return_value=fake_response):
        result = ytmusic_official.add_playlist_item_official(
            access_token="tok", playlist_id="PL1", video_id="vid1"
        )
    assert result == "not_found"


def test_add_playlist_item_official_retries_transient_error_then_succeeds(monkeypatch):
    """Canlı kanıt (2026-07-13): HTTP 409 SERVICE_UNAVAILABLE/ABORTED — Google'ın
    kendi geçici tıkanıklığı, kalıcı hata değil. Önceden tek denemede pes edip
    taşımanın kalanını (19 şarkı) sessizce terk ediyordu."""
    from app.services import ytmusic_official

    monkeypatch.setattr(ytmusic_official.time, "sleep", lambda *_: None)

    transient = _fake_response(
        409,
        {"error": {"status": "ABORTED", "errors": [{"reason": "SERVICE_UNAVAILABLE"}]}},
        text='{"error": {"status": "ABORTED"}}',
    )
    success = _fake_response(200, {"id": "item1"})
    with patch("app.services.ytmusic_official.requests.post", side_effect=[transient, success]):
        result = ytmusic_official.add_playlist_item_official(
            access_token="tok", playlist_id="PL1", video_id="vid1"
        )
    assert result == "added"


def test_add_playlist_item_official_raises_after_exhausting_transient_retries(monkeypatch):
    """Geçici hata 3 denemede de sürerse artık gerçekten pes edilir (sonsuz retry
    olmaz), ama en azından her denemeyi (kod/reason dahil) loglar."""
    from app.services import ytmusic_official

    monkeypatch.setattr(ytmusic_official.time, "sleep", lambda *_: None)

    transient = _fake_response(
        409,
        {"error": {"status": "ABORTED", "errors": [{"reason": "SERVICE_UNAVAILABLE"}]}},
        text='{"error": {"status": "ABORTED"}}',
    )
    with patch("app.services.ytmusic_official.requests.post", return_value=transient) as mock_post:
        with pytest.raises(RuntimeError):
            ytmusic_official.add_playlist_item_official(
                access_token="tok", playlist_id="PL1", video_id="vid1"
            )
    assert mock_post.call_count == 3
