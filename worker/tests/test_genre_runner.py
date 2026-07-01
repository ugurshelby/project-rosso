"""genre_runner — genre DNA enrichment testleri (çok kaynak, ağırlıklı, genre_data)."""
from datetime import datetime, timedelta, timezone

from app.pipeline import genre_runner


# ─────────────────────────────────────────────────────────────────────
# Fake Supabase client — tracks batch + update izleme
# ─────────────────────────────────────────────────────────────────────
class _Query:
    def __init__(self, rows):
        self._rows = rows
    @property
    def not_(self):
        return self
    def select(self, *a, **k): return self
    def is_(self, *a, **k): return self
    def order(self, *a, **k): return self
    def limit(self, *a, **k): return self
    def execute(self):
        return type("R", (), {"data": self._rows})()


class _CooldownClient:
    def __init__(self, cooldown_rows, track_rows=None):
        self._cooldown_rows = cooldown_rows
        self._track_rows = track_rows or []
    def rpc(self, name, params):
        rows = self._cooldown_rows if name == "cooldown_get" else None
        return _Query(rows)
    def table(self, *a, **k):
        return _Query(self._track_rows)


class _WriteClient:
    """Track update'lerini izler: genre_data + genres yazımı, failed_at işaretleme."""
    def __init__(self, track_rows):
        self._track_rows = track_rows
        self.written: dict[str, dict] = {}     # track_id → update payload
        self.failed_ids: list[str] = []

    def rpc(self, name, params):
        class _Q:
            def execute(self_):
                return type("R", (), {"data": []})()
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
                    if "genre_lookup_failed_at" in self._payload:
                        client.failed_ids.append(self._eq_val)
                    else:
                        client.written[self._eq_val] = self._payload
                return type("R", (), {"data": client._track_rows})()
        return _Q()


def _settings(lastfm="lfkey"):
    return type("S", (), {"lastfm_api_key": lastfm})()


# ─────────────────────────────────────────────────────────────────────
# Cooldown / boş batch kapıları (korunan mantık)
# ─────────────────────────────────────────────────────────────────────
def test_blocked_returns_early():
    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _CooldownClient(cooldown_rows=[{"blocked_until": future, "reason": "429", "hit_count": 1}])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "blocked"


def test_empty_when_no_pending():
    client = _CooldownClient(cooldown_rows=[], track_rows=[])
    result = genre_runner.run_one_genre_batch(client, _settings())
    assert result["outcome"] == "empty"


# ─────────────────────────────────────────────────────────────────────
# build_track_genre_data — çok kaynak → genre_data (3 slot)
# ─────────────────────────────────────────────────────────────────────
def test_track_genre_data_cok_kaynak(monkeypatch):
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [("Pop", 0)])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored",
                        lambda a, t, k, http: [("Turkish Rap", 100), ("All", 50)])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres",
                        lambda a, t, http: [("hip hop", 3)])

    data = genre_runner.build_track_genre_data("Ezhel", "Geceler", lastfm_key="k", http=None)
    # 'All' gürültü elenir; hip-hop (lastfm+mb) baskın, pop ikincil
    assert "hip-hop" in data["slots"]
    assert "pop" in data["slots"]
    assert len(data["slots"]) <= 3
    assert data["weights"][0] == 0.60


def test_track_genre_data_bos_tum_kaynaklar(monkeypatch):
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda a, t, http: [])

    data = genre_runner.build_track_genre_data("X", "Y", lastfm_key="k", http=None)
    assert data["slots"] == []


def test_track_genre_data_bos_artist():
    data = genre_runner.build_track_genre_data("", "Y", lastfm_key="k", http=None)
    assert data["slots"] == []


# ─────────────────────────────────────────────────────────────────────
# Boş slot doldurma: artist profilinden
# ─────────────────────────────────────────────────────────────────────
def test_bos_slot_sadece_dogrulanmis_artist_turu_ile_dolar():
    # Track 1 slot buldu. Artist profilinde r&b DOĞRULANMIŞ (2 kaynak),
    # trap tek-kaynak (güvenilmez). Sadece r&b eklenmeli.
    track_data = {"slots": ["hip-hop"], "weights": [0.60],
                  "raw_scores": {"hip-hop": 100}, "sources": {"hip-hop": ["lastfm_track"]}}
    artist_profile = {
        "slots": ["hip-hop", "r&b", "trap"],
        "weights": [0.40, 0.25, 0.15],
        "sources": {
            "hip-hop": ["lastfm_artist", "deezer_artist"],
            "r&b": ["lastfm_artist", "musicbrainz_artist"],  # doğrulanmış
            "trap": ["lastfm_artist"],                        # tek-kaynak → elenir
        },
    }

    filled = genre_runner.fill_empty_slots(track_data, artist_profile)
    assert "hip-hop" in filled["slots"]
    assert "r&b" in filled["slots"]       # doğrulanmış → eklendi
    assert "trap" not in filled["slots"]  # tek-kaynak → elendi
    assert len(filled["slots"]) == len(set(filled["slots"]))


def test_tek_kaynak_artist_turu_bos_track_e_yazilmaz():
    # manifest bug'ı: death metal sadece lastfm_artist → güvenilmez.
    # Track tamamen boş olsa bile tek-kaynak tür yazılmamalı.
    track_data = {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}
    artist_profile = {
        "slots": ["death metal", "pop"],
        "weights": [0.40, 0.25],
        "sources": {
            "death metal": ["lastfm_artist"],  # tek-kaynak → güvenilmez
            "pop": ["lastfm_artist"],          # tek-kaynak → güvenilmez
        },
    }
    filled = genre_runner.fill_empty_slots(track_data, artist_profile)
    assert filled["slots"] == []  # hiçbiri doğrulanmadı → boş


def test_tamamen_bos_track_dogrulanmis_artist_turleri_kopyalanir():
    track_data = {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}
    artist_profile = {
        "slots": ["pop", "r&b", "soul"],
        "weights": [0.40, 0.25, 0.15],
        "sources": {
            "pop": ["lastfm_artist", "deezer_artist"],
            "r&b": ["lastfm_artist", "db_tracks"],
            "soul": ["lastfm_artist", "musicbrainz_artist"],
        },
    }
    filled = genre_runner.fill_empty_slots(track_data, artist_profile)
    assert filled["slots"][:3] == ["pop", "r&b", "soul"]


# ─────────────────────────────────────────────────────────────────────
# run_one_genre_batch — uçtan uca: genre_data + genres yazımı
# ─────────────────────────────────────────────────────────────────────
def test_batch_genre_data_ve_genres_yazilir(monkeypatch):
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [("Rap/Hip Hop", 0)])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda a, t, http: [])
    # Artist profili boş → boş slot doldurma etkisiz
    monkeypatch.setattr(genre_runner, "get_or_build_artist_profile",
                        lambda *a, **k: {"slots": [], "weights": []})

    track = {"id": "xyz", "title": "Geceler", "artists": ["Ezhel"]}
    client = _WriteClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())

    assert "xyz" in client.written
    payload = client.written["xyz"]
    assert payload["genres"] == ["hip-hop"]
    assert payload["genre_data"]["slots"] == ["hip-hop"]
    assert payload["genre_source"] is not None


def test_batch_bos_genre_failed_at(monkeypatch):
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_or_build_artist_profile",
                        lambda *a, **k: {"slots": [], "weights": []})

    track = {"id": "abc", "title": "Bilinmez", "artists": ["GizliSanatci"]}
    client = _WriteClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())

    assert "abc" in client.failed_ids
    assert "abc" not in client.written


def test_batch_bos_track_dogrulanmis_artist_profilinden_dolar(monkeypatch):
    # Track kaynakları boş, artist profili DOĞRULANMIŞ (2 kaynak) → track dolar
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_or_build_artist_profile",
                        lambda *a, **k: {
                            "slots": ["post-rock", "ambient"],
                            "weights": [0.40, 0.25],
                            "sources": {
                                "post-rock": ["lastfm_artist", "deezer_artist"],
                                "ambient": ["lastfm_artist", "musicbrainz_artist"],
                            },
                        })

    track = {"id": "t1", "title": "Şarkı", "artists": ["April Rain"]}
    client = _WriteClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())

    assert "t1" in client.written
    assert "post-rock" in client.written["t1"]["genres"]
    assert client.written["t1"]["genre_source"] == "artist_profile"


def test_batch_tek_kaynak_artist_profili_failed_at(monkeypatch):
    # manifest bug'ı senaryosu: track boş + artist profili sadece tek-kaynak türler
    # → doğrulanmış tür yok → lookup_failed (yanlış veri YAZILMAZ)
    monkeypatch.setattr(genre_runner, "get_deezer_track_scored", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_or_build_artist_profile",
                        lambda *a, **k: {
                            "slots": ["death metal", "pop"],
                            "weights": [0.40, 0.25],
                            "sources": {
                                "death metal": ["lastfm_artist"],  # tek-kaynak
                                "pop": ["lastfm_artist"],
                            },
                        })

    track = {"id": "m1", "title": "Hileli", "artists": ["manifest"]}
    client = _WriteClient(track_rows=[track])
    genre_runner.run_one_genre_batch(client, _settings())

    assert "m1" in client.failed_ids       # doğrulanmış tür yok → failed
    assert "m1" not in client.written      # death metal YAZILMADI


# ─────────────────────────────────────────────────────────────────────
# genre_pending temizleme (korunan mantık)
# ─────────────────────────────────────────────────────────────────────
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
                return type("R", (), {"data": client._null_rows if name == "tracks" else []})()
        return _Q()


def test_genre_pending_temizlenir_eksik_yokken():
    client = _PendingClient(genres_null_rows=[])
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is True


def test_genre_pending_temizlenmez_eksik_varken():
    client = _PendingClient(genres_null_rows=[{"id": "x"}])
    genre_runner._clear_genre_pending_if_done(client)
    assert client.cleared is False
