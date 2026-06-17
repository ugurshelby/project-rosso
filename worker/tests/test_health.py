"""Worker iskelet sağlık testi — DB gerektirmez (RUN_WORKER=0)."""
import os

os.environ["RUN_WORKER"] = "0"  # arka plan döngüsünü kapat

from fastapi.testclient import TestClient  # noqa: E402

from main import app  # noqa: E402


def test_health_ok():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok", "service": "rosso-worker"}
