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
