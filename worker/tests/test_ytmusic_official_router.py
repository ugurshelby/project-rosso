"""ytmusic_router — resmi YouTube Data API v3 tabanlı playlist yazma endpoint'leri.

ytmusicapi'nin OAuth ile kırık iç API çağrılarının yerini alır (bkz.
test_ytmusic_official_api.py + docs/plans .../FAZ P3.6)."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers.ytmusic_router import router


@pytest.fixture(autouse=True)
def _clear_worker_secret(monkeypatch):
    """WORKER_SHARED_SECRET yok → auth atlanır (deterministik, ortamdan bağımsız)."""
    monkeypatch.delenv("WORKER_SHARED_SECRET", raising=False)


def _make_app():
    app = FastAPI()
    app.include_router(router)
    return app


def test_search_official_endpoint_returns_video(monkeypatch):
    import app.services.ytmusic_official as yt_official

    monkeypatch.setattr(
        yt_official,
        "search_video_official",
        lambda client, access_token, title, artist: {"video_id": "v1", "title": "T", "channel_title": "C"},
    )

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/official/search",
        json={"access_token": "tok", "title": "T", "artist": "A"},
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["video_id"] == "v1"


def test_search_official_endpoint_returns_quota_exceeded_error(monkeypatch):
    import app.services.ytmusic_official as yt_official

    def raise_quota(client, access_token, title, artist):
        raise yt_official.YtQuotaExceededError("dolu")

    monkeypatch.setattr(yt_official, "search_video_official", raise_quota)

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/official/search",
        json={"access_token": "tok", "title": "T", "artist": "A"},
    )
    assert resp.status_code == 429


def test_create_playlist_official_endpoint(monkeypatch):
    import app.services.ytmusic_official as yt_official

    monkeypatch.setattr(
        yt_official, "create_playlist_official", lambda access_token, title, description="": "PL1"
    )

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/official/playlists/create",
        json={"access_token": "tok", "title": "Rosso Test"},
    )
    assert resp.status_code == 200
    assert resp.json()["playlistId"] == "PL1"


def test_add_playlist_item_official_endpoint(monkeypatch):
    import app.services.ytmusic_official as yt_official

    monkeypatch.setattr(
        yt_official,
        "add_playlist_item_official",
        lambda access_token, playlist_id, video_id: "added",
    )

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/official/playlists/add-item",
        json={"access_token": "tok", "playlist_id": "PL1", "video_id": "v1"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "added"
