"""ytmusic_router — /yt/playlists/remove-items endpoint testi."""
import pytest
from fastapi.testclient import TestClient

from app.routers.ytmusic_router import router
from fastapi import FastAPI


@pytest.fixture(autouse=True)
def _clear_worker_secret(monkeypatch):
    """Varsayılan: WORKER_SHARED_SECRET yok → auth atlanır (deterministik).

    Ortamda (.env.local) secret set olsa bile bu fixture onu temizler; böylece
    auth'a bakmayan testler her ortamda aynı davranır. Auth testleri kendi
    içinde setenv ile secret'ı yeniden tanımlar.
    """
    monkeypatch.delenv("WORKER_SHARED_SECRET", raising=False)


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


def test_history_endpoint_calls_get_history(monkeypatch):
    import app.services.ytmusic as yt_svc
    monkeypatch.setattr(yt_svc, "get_history", lambda tok: [{"videoId": "v1", "title": "Song"}])

    client = TestClient(_make_app())
    resp = client.post("/yt/history", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 200
    assert resp.json()["data"][0]["videoId"] == "v1"


def test_library_endpoint_calls_get_library_songs(monkeypatch):
    import app.services.ytmusic as yt_svc
    monkeypatch.setattr(yt_svc, "get_library_songs", lambda tok: [{"videoId": "v2", "title": "Song2"}])

    client = TestClient(_make_app())
    resp = client.post("/yt/library", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 200
    assert resp.json()["data"][0]["videoId"] == "v2"


# ─── Paylaşılan gizli anahtar (X-Worker-Secret) auth ─────────────────────────

def test_missing_secret_rejected_when_configured(monkeypatch):
    """WORKER_SHARED_SECRET tanımlıyken header'sız istek 401."""
    monkeypatch.setenv("WORKER_SHARED_SECRET", "super-secret")
    client = TestClient(_make_app())
    resp = client.post("/yt/history", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 401


def test_wrong_secret_rejected(monkeypatch):
    """Yanlış X-Worker-Secret → 401."""
    monkeypatch.setenv("WORKER_SHARED_SECRET", "super-secret")
    client = TestClient(_make_app())
    resp = client.post(
        "/yt/history",
        json={"oauth_token": {"access_token": "x"}},
        headers={"X-Worker-Secret": "wrong"},
    )
    assert resp.status_code == 401


def test_correct_secret_accepted(monkeypatch):
    """Doğru X-Worker-Secret → normal akış (200)."""
    import app.services.ytmusic as yt_svc
    monkeypatch.setenv("WORKER_SHARED_SECRET", "super-secret")
    monkeypatch.setattr(yt_svc, "get_history", lambda tok: [{"videoId": "v1", "title": "Song"}])

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/history",
        json={"oauth_token": {"access_token": "x"}},
        headers={"X-Worker-Secret": "super-secret"},
    )
    assert resp.status_code == 200
    assert resp.json()["data"][0]["videoId"] == "v1"


def test_no_secret_env_skips_check(monkeypatch):
    """WORKER_SHARED_SECRET boş/yok (yerel dev) → auth atlanır, istek geçer."""
    import app.services.ytmusic as yt_svc
    monkeypatch.delenv("WORKER_SHARED_SECRET", raising=False)
    monkeypatch.setattr(yt_svc, "get_history", lambda tok: [{"videoId": "v1", "title": "Song"}])

    client = TestClient(_make_app())
    resp = client.post("/yt/history", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 200
