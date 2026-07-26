"""cover_backfill_runner — kapak dolgusu + §1.6 rate-limit güvenlik kapıları."""
from app.pipeline import cover_backfill_runner as runner


class _FakeResp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self):
        pass
    def json(self):
        return self._payload


class _FakeHttp:
    """Her track için album.images döndürür; istek sayısını sayar."""
    def __init__(self, image_url="https://i/cover.jpg"):
        self.image_url = image_url
        self.get_calls = 0
    def get(self, url, **kwargs):
        self.get_calls += 1
        return _FakeResp({"album": {"images": [{"url": self.image_url, "width": 640}]}})


class _Client:
    def __init__(self, tracks):
        self._tracks = tracks
        self.updates = []  # (id, image_url)
    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._is_update = False
                self._payload = None
                self._eq = {}
            def select(self, *a, **k): return self
            def is_(self, *a, **k): return self
            @property
            def not_(self): return self
            def limit(self, *a, **k): return self
            def update(self, payload):
                self._is_update = True
                self._payload = payload
                return self
            def eq(self, col, val):
                self._eq[col] = val
                return self
            def execute(self):
                if name == "tracks" and self._is_update:
                    client.updates.append((self._eq.get("id"), self._payload.get("image_url")))
                    return type("R", (), {"data": [{}]})()
                if name == "tracks":
                    return type("R", (), {"data": client._tracks})()
                return type("R", (), {"data": []})()
        return _Q()


class _Settings:
    spotify_client_id = "id"
    spotify_client_secret = "secret"


def _patch_token(monkeypatch, token="tok"):
    monkeypatch.setattr(runner, "_get_access_token", lambda *a, **k: token)


def test_bos_kapaklar_doldurulur(monkeypatch):
    _patch_token(monkeypatch)
    monkeypatch.setattr(runner, "_with_retry", lambda fn, *a, **k: fn())
    client = _Client([
        {"id": "t1", "spotify_id": "sp1"},
        {"id": "t2", "spotify_id": "sp2"},
    ])
    http = _FakeHttp()
    result = runner.run_cover_backfill(client, _Settings(), http)

    assert result["outcome"] == "success"
    assert result["updated"] == 2
    assert client.updates == [("t1", "https://i/cover.jpg"), ("t2", "https://i/cover.jpg")]


def test_dolduracak_track_yoksa_empty(monkeypatch):
    _patch_token(monkeypatch)
    client = _Client([])  # image_url NULL + spotify_id dolu track yok
    result = runner.run_cover_backfill(client, _Settings(), _FakeHttp())
    assert result["outcome"] == "empty"
    assert result["updated"] == 0


def test_429_kotasi_turu_hemen_durdurur(monkeypatch):
    """§1.6: SpotifyQuotaExhausted → tur ANINDA durur, o ana kadar yazılanlar korunur.
    İkinci track'e HİÇ istek atılmaz (ceza beslenmesin)."""
    _patch_token(monkeypatch)

    calls = {"n": 0}
    def fake_retry(fn, *a, **k):
        calls["n"] += 1
        if calls["n"] == 1:
            return fn()  # ilk track başarılı
        raise runner.SpotifyQuotaExhausted("kota")  # ikincide kota
    monkeypatch.setattr(runner, "_with_retry", fake_retry)

    client = _Client([
        {"id": "t1", "spotify_id": "sp1"},
        {"id": "t2", "spotify_id": "sp2"},
        {"id": "t3", "spotify_id": "sp3"},
    ])
    result = runner.run_cover_backfill(client, _Settings(), _FakeHttp())

    assert result["quota_hit"] is True
    assert result["outcome"] == "partial"
    assert result["updated"] == 1               # yalnız t1 yazıldı
    assert client.updates == [("t1", "https://i/cover.jpg")]
    assert calls["n"] == 2                        # t3'e HİÇ istek atılmadı (döngü kırıldı)


def test_kapak_yoksa_atlanir(monkeypatch):
    """Album images boş dönerse o track atlanır, hata olmaz."""
    _patch_token(monkeypatch)
    monkeypatch.setattr(runner, "_with_retry", lambda fn, *a, **k: fn())

    class _NoImageHttp:
        def get(self, url, **kwargs):
            return _FakeResp({"album": {"images": []}})
    client = _Client([{"id": "t1", "spotify_id": "sp1"}])
    result = runner.run_cover_backfill(client, _Settings(), _NoImageHttp())

    assert result["updated"] == 0
    assert result["skipped"] == 1
    assert client.updates == []


def test_token_yoksa_error(monkeypatch):
    _patch_token(monkeypatch, token=None)
    client = _Client([{"id": "t1", "spotify_id": "sp1"}])
    result = runner.run_cover_backfill(client, _Settings(), _FakeHttp())
    assert result["outcome"] == "error"
    assert result["updated"] == 0


def test_largest_image_en_buyugu_secer():
    """Sıralamaya güvenme — width'e göre seç (playlist deseni)."""
    images = [
        {"url": "kucuk", "width": 64},
        {"url": "buyuk", "width": 640},
        {"url": "orta", "width": 300},
    ]
    assert runner._largest_image(images) == "buyuk"

def test_largest_image_bos():
    assert runner._largest_image([]) is None
    assert runner._largest_image(None) is None
