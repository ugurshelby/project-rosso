"""export cron stale-job recovery testleri."""
from app.cron.export import recover_stale_jobs


class _Q:
    """update().eq().lt().execute() zinciri — filtreleri ve payload'ı yakalar."""
    def __init__(self, sink):
        self._sink = sink
        self._payload = None
        self._filters = {}
    def update(self, payload):
        self._payload = payload
        return self
    def eq(self, col, val):
        self._filters[("eq", col)] = val
        return self
    def lt(self, col, val):
        self._filters[("lt", col)] = val
        return self
    def execute(self):
        self._sink.append({"payload": self._payload, "filters": self._filters})
        class _R:
            data = []
        return _R()


class _Client:
    def __init__(self):
        self.calls = []
    def table(self, name):
        assert name == "export_jobs"
        return _Q(self.calls)


def test_recover_stale_jobs_queued_yapar():
    client = _Client()
    recover_stale_jobs(client, stale_minutes=15)

    assert len(client.calls) == 1
    call = client.calls[0]
    # processing → queued
    assert call["payload"]["status"] == "queued"
    assert call["filters"][("eq", "status")] == "processing"
    # started_at < (now - 15dk) filtresi var
    assert ("lt", "started_at") in call["filters"]


def test_recover_stale_jobs_eq_filtre_processing():
    """Yalnızca processing durumundaki işlere dokunur (taze/queued'a değil)."""
    client = _Client()
    recover_stale_jobs(client)
    assert client.calls[0]["filters"][("eq", "status")] == "processing"
