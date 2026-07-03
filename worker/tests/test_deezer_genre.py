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


def test_track_scored_with_anchor_returns_artist_name():
    """Track hit'inden hem tür hem doğrulanmış sanatçı adı (çapa) döner."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def __init__(self, payload): self._p = payload
        def raise_for_status(self): pass
        def json(self): return self._p

    class _Http:
        def __init__(self): self.calls = 0
        def get(self, url, timeout=10):
            self.calls += 1
            if "search" in url:
                return _Resp({"data": [{
                    "artist": {"id": 301153511, "name": "manifest"},
                    "album": {"id": 754440531},
                }]})
            return _Resp({"genres": {"data": [{"name": "Pop"}]}})

    scored, anchor = get_deezer_track_scored_with_anchor("manifest", "Yaşanacaksa", _Http())
    assert anchor == "manifest"
    assert ("Pop", 0) in scored


def test_track_scored_with_anchor_no_result():
    """Track bulunamazsa ([], None)."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def raise_for_status(self): pass
        def json(self): return {"data": []}

    class _Http:
        def get(self, url, timeout=10): return _Resp()

    scored, anchor = get_deezer_track_scored_with_anchor("X", "Y", _Http())
    assert scored == []
    assert anchor is None


def test_track_anchor_429_raises_ratelimit():
    """Deezer search 429 → RateLimitError(provider='deezer')."""
    import httpx
    import pytest
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor
    from app.services.genre_errors import RateLimitError

    class _Resp:
        status_code = 429
        headers = {"Retry-After": "30"}
        def raise_for_status(self):
            raise httpx.HTTPStatusError("429", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, timeout=10): return _Resp()

    with pytest.raises(RateLimitError) as exc:
        get_deezer_track_scored_with_anchor("X", "Y", _Http())
    assert exc.value.provider == "deezer"
    assert exc.value.retry_after == 30.0


def test_numeric_title_skips_deezer_query_entirely():
    """Tamamen sayısal başlık (örn. '129') Deezer'a hiç sorgu atmaz, boş döner."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    calls = []

    class _Http:
        def get(self, url, timeout=10):
            calls.append(url)
            raise AssertionError("Deezer'a sorgu atılmamalıydı")

    result, anchor = get_deezer_track_scored_with_anchor("Şehinşah", "129", _Http())

    assert result == []
    assert anchor is None
    assert calls == []


def test_numeric_title_with_whitespace_also_skipped():
    """Baştaki/sondaki boşluklu sayısal başlık da (' 129 ') atlanır."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Http:
        def get(self, url, timeout=10):
            raise AssertionError("Deezer'a sorgu atılmamalıydı")

    result, anchor = get_deezer_track_scored_with_anchor("Şehinşah", " 129 ", _Http())
    assert result == []
    assert anchor is None


def test_non_numeric_title_still_queries_deezer():
    """Normal başlık (sayısal olmayan) sorgu atar. İki aşamalı: fold-exact boş
    dönerse düz arama da denenir → 2 search çağrısı (Fable 5, 2026-07-03)."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def raise_for_status(self): pass
        def json(self): return {"data": []}

    class _Http:
        def __init__(self): self.calls = 0
        def get(self, url, timeout=10):
            self.calls += 1
            return _Resp()

    http = _Http()
    get_deezer_track_scored_with_anchor("Şehinşah", "Pirana", http)
    # Aşama A (fold-exact) + Aşama B (düz) = 2 search çağrısı
    assert http.calls == 2


# ─────────────────────────────────────────────────────────────────────
# fold() — unicode-fold arama düzeltmesi (Fable 5, 2026-07-03)
# İ'li track'lerde Deezer 5/5 kurtarma. İ→I ön-değişim + NFD + combining at + lower.
# ─────────────────────────────────────────────────────────────────────
def test_fold_turkce_i_ve_aksanlar():
    from app.services.deezer_genre import fold
    assert fold("DAİM") == "daim"
    assert fold("Gülşen") == "gulsen"
    assert fold("İstanbul") == "istanbul"
    assert fold("Ceza") == "ceza"          # aksan yok → sadece lower
    assert fold("") == ""


def test_iki_asamali_stage_a_fold_exact():
    """Aşama A: fold'lu artist:"..." track:"..." kesin araması. İ'li giriş
    fold'lanmış sorguyla eşleşir → tür döner + doğru çapa."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def __init__(self, p): self._p = p
        def raise_for_status(self): pass
        def json(self): return self._p

    class _Http:
        def __init__(self): self.urls = []
        def get(self, url, timeout=10):
            self.urls.append(url)
            if "search" in url:
                # fold'lu sorgu geldiyse hit döndür
                if "daim" in url.lower():
                    return _Resp({"data": [{
                        "artist": {"id": 1, "name": "Gülşen"},
                        "album": {"id": 50},
                    }]})
                return _Resp({"data": []})
            return _Resp({"genres": {"data": [{"name": "Pop"}]}})

    http = _Http()
    scored, anchor = get_deezer_track_scored_with_anchor("Gülşen", "DAİM", http)
    assert ("Pop", 0) in scored
    assert anchor == "Gülşen"


def test_stage_b_plain_search_with_artist_verification():
    """Aşama B: fold-exact boş dönerse düz 'A T' araması + sanatçı doğrulaması.
    Doğru sanatçı bulunursa kabul."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def __init__(self, p): self._p = p
        def raise_for_status(self): pass
        def json(self): return self._p

    class _Http:
        def __init__(self): self.search_count = 0
        def get(self, url, timeout=10):
            if "search" in url:
                self.search_count += 1
                # 1. çağrı (fold-exact) boş; 2. çağrı (düz) hit
                if self.search_count == 1:
                    return _Resp({"data": []})
                return _Resp({"data": [{
                    "artist": {"id": 2, "name": "Ceza"},
                    "album": {"id": 60},
                    "title": "Holocaust",
                }]})
            return _Resp({"genres": {"data": [{"name": "Rap/Hip Hop"}]}})

    http = _Http()
    scored, anchor = get_deezer_track_scored_with_anchor("Ceza", "Holocaust", http)
    assert ("Rap/Hip Hop", 0) in scored
    assert anchor == "Ceza"
    assert http.search_count == 2  # iki aşama da denendi


def test_stage_b_rejects_wrong_artist():
    """Aşama B: düz arama yanlış sanatçının track'ini döndürürse (artist <0.85)
    REDDEDİLİR — 'Stabil - Kovala' sorgusu Ati242 döndürdü senaryosu."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def __init__(self, p): self._p = p
        def raise_for_status(self): pass
        def json(self): return self._p

    class _Http:
        def __init__(self): self.search_count = 0
        def get(self, url, timeout=10):
            if "search" in url:
                self.search_count += 1
                if self.search_count == 1:
                    return _Resp({"data": []})  # fold-exact boş
                # düz arama YANLIŞ sanatçı döndürüyor
                return _Resp({"data": [{
                    "artist": {"id": 9, "name": "Ati242"},
                    "album": {"id": 70},
                    "title": "Kovala",
                }]})
            return _Resp({"genres": {"data": [{"name": "Trap"}]}})

    http = _Http()
    scored, anchor = get_deezer_track_scored_with_anchor("Stabil", "Kovala", http)
    # yanlış sanatçı → tür kabul edilmez
    assert scored == []
