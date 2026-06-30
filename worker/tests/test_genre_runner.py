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


# ─── Aşama A: collect_artist_ids (artist ID toplama) ─────────────────────────

class _UpdateQuery:
    """update().eq().execute() zinciri — yazılan değerleri kaydeder."""
    def __init__(self, sink):
        self._sink = sink
        self._payload = None
    def select(self, *a, **k):
        return self
    def is_(self, *a, **k):
        return self
    @property
    def not_(self):
        return self
    def order(self, *a, **k):
        return self
    def limit(self, *a, **k):
        return self
    def update(self, payload):
        self._payload = payload
        return self
    def eq(self, *a, **k):
        return self
    def execute(self):
        if self._payload is not None:
            self._sink.append(self._payload)
        class _R:
            data = []
        return _R()


class _ArtistIdClient:
    """tracks select → artist-ID'siz track'ler; update → yazılanları topla."""
    def __init__(self, pending_tracks):
        self._pending = pending_tracks
        self.updates: list = []
    def table(self, name):
        q = _UpdateQuery(self.updates)
        q._rows = self._pending  # select().execute() bunu döndürsün
        # execute select için: rows döndür
        def _exec():
            if q._payload is not None:
                self.updates.append(q._payload)
            class _R:
                data = self._pending if q._payload is None else []
            return _R()
        q.execute = _exec
        return q


def test_collect_artist_ids_yazar(monkeypatch):
    """spotify_artist_ids NULL track'ler için /tracks lookup → artist ID yazılır."""
    import app.services.spotify_artist as sa

    def _fake_lookup(ids, cid, secret, http):
        return ({tid: ["artist-" + tid] for tid in ids}, False)  # (map, quota_hit)

    monkeypatch.setattr(sa, "get_track_artist_ids", _fake_lookup)

    client = _ArtistIdClient(pending_tracks=[
        {"id": "uuid-1", "spotify_id": "sp1"},
        {"id": "uuid-2", "spotify_id": "sp2"},
    ])
    result = genre_runner.collect_artist_ids(client, _settings(), batch_limit=50)

    assert result["outcome"] == "success"
    assert result["updated"] == 2
    # iki track için spotify_artist_ids yazıldı
    assert any("spotify_artist_ids" in u for u in client.updates)


def test_collect_artist_ids_empty():
    client = _ArtistIdClient(pending_tracks=[])
    result = genre_runner.collect_artist_ids(client, _settings(), batch_limit=50)
    assert result["outcome"] == "empty"
    assert result["updated"] == 0


# ─── Bölüm C: genre_pending temizleme ────────────────────────────────────────

class _PendingClient:
    """tracks(genres IS NULL) → boş; export_jobs.update yakalanır."""
    def __init__(self, genres_null_rows):
        self._null_rows = genres_null_rows
        self.cleared = False
    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._is_export_update = False
            def select(self, *a, **k): return self
            def is_(self, *a, **k): return self
            def limit(self, *a, **k): return self
            def update(self, payload):
                if name == "export_jobs" and payload.get("genre_pending") is False:
                    self._is_export_update = True
                return self
            def eq(self, *a, **k): return self
            def execute(self):
                if self._is_export_update:
                    client.cleared = True
                class _R:
                    data = client._null_rows if name == "tracks" else []
                return _R()
        return _Q()


def test_genre_pending_temizlenir_eksik_yokken():
    client = _PendingClient(genres_null_rows=[])   # genres IS NULL track YOK
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is True


def test_genre_pending_temizlenmez_eksik_varken():
    client = _PendingClient(genres_null_rows=[{"id": "x"}])  # hâlâ eksik var
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is False
