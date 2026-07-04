"""ytmusic_router — device-code OAuth start/poll endpoint testi."""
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


def test_device_start_endpoint_returns_code(monkeypatch):
    import app.services.ytmusic as yt_svc

    monkeypatch.setattr(
        yt_svc,
        "start_device_auth",
        lambda: {
            "device_code": "dev-1",
            "user_code": "WXYZ-1234",
            "verification_url": "https://www.google.com/device",
            "expires_in": 1800,
            "interval": 5,
        },
    )

    client = TestClient(_make_app())
    resp = client.post("/yt/oauth/device/start")
    assert resp.status_code == 200
    body = resp.json()
    assert body["user_code"] == "WXYZ-1234"
    assert body["device_code"] == "dev-1"


def test_device_poll_endpoint_returns_status(monkeypatch):
    import app.services.ytmusic as yt_svc

    monkeypatch.setattr(
        yt_svc,
        "poll_device_auth",
        lambda device_code: {"status": "success", "access_token": "a", "refresh_token": "r", "expires_in": 3600},
    )

    client = TestClient(_make_app())
    resp = client.post("/yt/oauth/device/poll", json={"device_code": "dev-1"})
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
