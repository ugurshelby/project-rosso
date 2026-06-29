"""genre_runner cooldown kapısı testleri."""
from datetime import datetime, timedelta, timezone

from app.pipeline import genre_runner


class _Query:
    """Zincirlenebilir sahte PostgREST sorgu objesi."""
    def __init__(self, rows):
        self._rows = rows
    # not_ bir property gibi davranır → kendini döndürür
    @property
    def not_(self):
        return self
    def select(self, *a, **k):
        return self
    def is_(self, *a, **k):
        return self
    def order(self, *a, **k):
        return self
    def limit(self, *a, **k):
        return self
    def execute(self):
        class _R:
            pass
        r = _R()
        r.data = self._rows
        return r


class _Client:
    def __init__(self, cooldown_rows, track_rows=None):
        self._cooldown_rows = cooldown_rows
        self._track_rows = track_rows or []
    def rpc(self, name, params):
        rows = self._cooldown_rows if name == "cooldown_get" else None
        return _Query(rows)
    def table(self, *a, **k):
        return _Query(self._track_rows)


def _settings():
    return type("S", (), {"spotify_client_id": "c", "spotify_client_secret": "s"})()


def test_blocked_returns_early():
    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _Client(cooldown_rows=[{"blocked_until": future, "reason": "429", "hit_count": 1}])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "blocked"


def test_empty_when_no_pending():
    client = _Client(cooldown_rows=[], track_rows=[])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "empty"


def test_empty_when_no_credentials():
    client = _Client(cooldown_rows=[], track_rows=[])
    settings = type("S", (), {"spotify_client_id": "", "spotify_client_secret": ""})()
    result = genre_runner.run_one_genre_batch(client, settings)
    assert result["outcome"] == "empty"
