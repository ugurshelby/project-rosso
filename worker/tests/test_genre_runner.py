"""genre_runner — Deezer+Last.fm genre enrichment testleri."""
import asyncio
from datetime import datetime, timedelta, timezone

from app.pipeline import genre_runner


class _Query:
    """Zincirlenebilir sahte PostgREST sorgu objesi (select yolu)."""
    def __init__(self, rows):
        self._rows = rows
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


def _settings(lastfm="lfkey"):
    return type("S", (), {"lastfm_api_key": lastfm})()


def test_blocked_returns_early():
    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _Client(cooldown_rows=[{"blocked_until": future, "reason": "429", "hit_count": 1}])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "blocked"


def test_empty_when_no_pending():
    client = _Client(cooldown_rows=[], track_rows=[])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "empty"


# ─── enrich_one_track: Deezer + Last.fm birleşimi ────────────────────────────

def test_enrich_one_track_birlesik_normalize(monkeypatch):
    """Deezer + Last.fm çıktıları normalize edilip birleşir (union)."""
    # genre_runner bu isimleri kendi namespace'ine import ettiği için orada patch'le
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: ["Pop"])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: ["Turkish Rap", "All"])

    genres = genre_runner.enrich_one_track("Ezhel", "Geceler", lastfm_key="k", http=None)
    # Pop (deezer) + hip-hop (lastfm 'Turkish Rap'), 'All' gürültü elenir
    assert sorted(genres) == ["hip-hop", "pop"]


def test_enrich_one_track_bos():
    genres = genre_runner.enrich_one_track("", "", lastfm_key="k", http=None)
    assert genres == []


# ─── genre_pending temizleme (korunan C mantığı) ─────────────────────────────

class _PendingClient:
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


# ─── genre_lookup_failed_at işaretleme ───────────────────────────────────────

class _FailMarkClient:
    """Genre boş döndüğünde failed_at yazılıp yazılmadığını izler."""
    def __init__(self, track_rows):
        self._track_rows = track_rows
        self.marked_ids: list[str] = []
        self.updated_ids: list[str] = []

    def rpc(self, name, params):
        class _Q:
            def execute(self_):
                class _R: data = []
                return _R()
        return _Q()

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._update_payload = None
                self._eq_val = None
            def select(self, *a, **k): return self
            def is_(self, *a, **k): return self
            @property
            def not_(self): return self
            def order(self, *a, **k): return self
            def limit(self, *a, **k): return self
            def update(self, payload):
                self._update_payload = payload
                return self
            def eq(self, col, val):
                self._eq_val = val
                return self
            def execute(self):
                if self._update_payload and self._eq_val:
                    if "genre_lookup_failed_at" in self._update_payload:
                        client.marked_ids.append(self._eq_val)
                    elif "genres" in self._update_payload:
                        client.updated_ids.append(self._eq_val)
                class _R: data = client._track_rows
                return _R()
        return _Q()


def test_bos_genre_failed_at_isaretlenir(monkeypatch):
    """Deezer+Last.fm boş dönerse genre_lookup_failed_at yazılır."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    track = {"id": "abc", "title": "Nooldu?", "artists": ["Tahribad-ı İsyan"]}
    client = _FailMarkClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())
    assert "abc" in client.marked_ids


def test_dolu_genre_failed_at_yazilmaz(monkeypatch):
    """Genre bulunursa failed_at değil genres yazılır."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: ["Rap/Hip Hop"])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    track = {"id": "xyz", "title": "Geceler", "artists": ["Ezhel"]}
    client = _FailMarkClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())
    assert "xyz" not in client.marked_ids
    assert "xyz" in client.updated_ids


# ─── async paralel enrichment ────────────────────────────────────────────────

def test_enrich_one_track_async_birlesik(monkeypatch):
    """enrich_one_track_async senkron versiyonla aynı sonucu verir."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: ["Pop"])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: ["Turkish Rap"])

    result = asyncio.run(
        genre_runner.enrich_one_track_async("Ezhel", "Geceler", lastfm_key="k", http=None)
    )
    assert sorted(result) == ["hip-hop", "pop"]


def test_enrich_one_track_async_bos(monkeypatch):
    """Artist yoksa async versiyon da boş döner."""
    result = asyncio.run(
        genre_runner.enrich_one_track_async("", "Geceler", lastfm_key="k", http=None)
    )
    assert result == []


def test_genre_pending_temizlenir_eksik_yokken():
    client = _PendingClient(genres_null_rows=[])
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is True


def test_genre_pending_temizlenmez_eksik_varken():
    client = _PendingClient(genres_null_rows=[{"id": "x"}])
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is False


# ─── Artist cache fallback ────────────────────────────────────────────────────

class _ArtistCacheClient:
    """Artist cache davranışını izleyen fake client."""
    def __init__(self, track_rows):
        self._track_rows = track_rows
        self.genres_written: dict[str, list[str]] = {}   # track_id → genres
        self.failed_ids: list[str] = []

    def rpc(self, name, params):
        class _Q:
            def execute(self_):
                class _R: data = []
                return _R()
        return _Q()

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._payload = None
                self._eq_val = None
            def select(self, *a, **k): return self
            def is_(self, *a, **k): return self
            @property
            def not_(self): return self
            def order(self, *a, **k): return self
            def limit(self, *a, **k): return self
            def update(self, payload):
                self._payload = payload
                return self
            def eq(self, col, val):
                self._eq_val = val
                return self
            def execute(self):
                if self._payload and self._eq_val:
                    if "genres" in self._payload:
                        client.genres_written[self._eq_val] = self._payload["genres"]
                    elif "genre_lookup_failed_at" in self._payload:
                        client.failed_ids.append(self._eq_val)
                class _R:
                    data = client._track_rows
                return _R()
        return _Q()


def test_artist_cache_sanatcinin_tum_boslarini_doldurur(monkeypatch):
    """Şarkı bazlı boş kalanlara artist genre'sı toplu uygulanır."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", lambda a, http: ["Post-Rock"])

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["April Rain"]},
        {"id": "t3", "title": "Şarkı 3", "artists": ["April Rain"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert client.genres_written.get("t1") == ["post-rock"]
    assert client.genres_written.get("t2") == ["post-rock"]
    assert client.genres_written.get("t3") == ["post-rock"]
    assert "t1" not in client.failed_ids


def test_artist_cache_tek_istek_yapar(monkeypatch):
    """Aynı sanatçı için artist araması yalnızca bir kez yapılır."""
    artist_call_count = {"n": 0}

    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    def _artist_mock(a, http):
        artist_call_count["n"] += 1
        return ["Post-Rock"]
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", _artist_mock)

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["April Rain"]},
        {"id": "t3", "title": "Şarkı 3", "artists": ["April Rain"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert artist_call_count["n"] == 1


def test_artist_cache_bulamazsa_failed_at_yazar(monkeypatch):
    """Artist araması da boşsa genre_lookup_failed_at yazılır."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", lambda a, http: [])

    tracks = [{"id": "t1", "title": "Bilinmez", "artists": ["GizliSanatci"]}]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert "t1" in client.failed_ids
    assert "t1" not in client.genres_written


def test_farkli_sanatcilar_ayri_istek(monkeypatch):
    """Farklı sanatçılar için ayrı artist araması yapılır."""
    artist_calls: list[str] = []

    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    def _artist_mock(a, http):
        artist_calls.append(a)
        return ["Post-Rock"] if a == "April Rain" else ["Hip-Hop"]
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", _artist_mock)

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["Ezhel"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert sorted(artist_calls) == ["April Rain", "Ezhel"]
    assert client.genres_written.get("t1") == ["post-rock"]
    assert client.genres_written.get("t2") == ["hip-hop"]
