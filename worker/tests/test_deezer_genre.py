"""deezer_genre — artist+title → album genre testleri (fake http)."""
from app.services.deezer_genre import get_deezer_genres


class _FakeResp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self):
        pass
    def json(self):
        return self._payload


class _FakeHttp:
    """search → album_id; album → genres döndüren sahte http client."""
    def __init__(self, search_payload, album_payload):
        self._search = search_payload
        self._album = album_payload
        self.calls = []
    def get(self, url, **kwargs):
        self.calls.append(url)
        if "/search" in url:
            return _FakeResp(self._search)
        if "/album/" in url:
            return _FakeResp(self._album)
        return _FakeResp({})


def test_artist_title_album_genre():
    http = _FakeHttp(
        search_payload={"data": [{"id": 1, "album": {"id": 99}, "artist": {"id": 5}}]},
        album_payload={"genres": {"data": [{"name": "Rap/Hip Hop"}]}},
    )
    genres = get_deezer_genres("Ezhel", "Geceler", http)
    assert genres == ["Rap/Hip Hop"]
    # search + album çağrıldı
    assert any("/search" in c for c in http.calls)
    assert any("/album/99" in c for c in http.calls)


def test_track_bulunamadi():
    http = _FakeHttp(search_payload={"data": []}, album_payload={})
    assert get_deezer_genres("Yok", "Yok", http) == []


def test_album_genre_bos():
    http = _FakeHttp(
        search_payload={"data": [{"id": 1, "album": {"id": 99}}]},
        album_payload={"genres": {"data": []}},
    )
    assert get_deezer_genres("Müslüm Gürses", "Affet", http) == []


def test_get_deezer_artist_genres_bulur(monkeypatch):
    """Sanatçı araması başarılıysa genre listesi döner."""
    search_resp = {
        "data": [{
            "artist": {"id": 183499},
            "album": {"id": 999}
        }]
    }
    album_resp = {"genres": {"data": [{"name": "Post-Rock"}, {"name": "Ambient"}]}}

    class _HTTP:
        def get(self, url, timeout=10):
            class _R:
                def raise_for_status(self): pass
                def json(self_):
                    if "/artist/" in url and "top" in url:
                        # /artist/{id}/top endpoint'i — track listesi döner (album.id için)
                        return {"data": [{"album": {"id": 999}}]}
                    if "/album/" in url:
                        return album_resp
                    return search_resp
            return _R()

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("April Rain", _HTTP())
    assert isinstance(result, list)
    assert len(result) >= 1
    assert "Post-Rock" in result


def test_get_deezer_artist_genres_bulamazsa_bos(monkeypatch):
    """Sanatçı bulunamazsa boş liste döner, exception fırlatmaz."""
    class _HTTP:
        def get(self, url, timeout=10):
            class _R:
                def raise_for_status(self): pass
                def json(self): return {"data": []}
            return _R()

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("BilinmeyenSanatci", _HTTP())
    assert result == []


def test_get_deezer_artist_genres_http_hatasi():
    """HTTP hatası exception fırlatmaz, boş döner."""
    class _HTTP:
        def get(self, url, timeout=10):
            raise Exception("connection error")

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("April Rain", _HTTP())
    assert result == []


def test_get_deezer_artist_genres_bos_artist():
    """Boş sanatçı adı için boş liste döner."""
    class _HTTP:
        def get(self, url, timeout=10):
            raise AssertionError("HTTP çağrısı yapılmamalı")

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("", _HTTP())
    assert result == []
