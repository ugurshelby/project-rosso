"""ytmusic_router — /yt/playlists/remove-items endpoint testi."""
from fastapi.testclient import TestClient

from app.routers.ytmusic_router import router
from fastapi import FastAPI


def _make_app():
    app = FastAPI()
    app.include_router(router)
    return app


def test_remove_items_endpoint_exists(monkeypatch):
    """POST /yt/playlists/remove-items çağrılabilir ve servis fonksiyonunu çağırır."""
    import app.services.ytmusic as yt_svc

    called = {}

    def fake_remove(oauth_token, playlist_id, video_ids):
        called["oauth_token"] = oauth_token
        called["playlist_id"] = playlist_id
        called["video_ids"] = video_ids
        return True

    monkeypatch.setattr(yt_svc, "remove_playlist_items", fake_remove)

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/playlists/remove-items",
        json={
            "oauth_token": {"access_token": "x"},
            "playlist_id": "PL123",
            "video_ids": ["vid1", "vid2"],
        },
    )
    assert resp.status_code == 200
    assert resp.json() == {"success": True}
    assert called["playlist_id"] == "PL123"
    assert called["video_ids"] == ["vid1", "vid2"]
