"""genre_normalize — ham etiket/tür → kanonik tür sözlüğü testleri."""
from app.services.genre_normalize import normalize_genres


def test_deezer_kaba_turleri_kanonige():
    assert normalize_genres(["Rap/Hip Hop"]) == ["hip-hop"]
    assert normalize_genres(["Pop"]) == ["pop"]


def test_lastfm_etiketleri_kanonige():
    # Türk etiketleri doğru kanonik türlere
    assert normalize_genres(["arabesk", "damar"]) == ["arabesk"]
    assert normalize_genres(["türk sanat musikisi", "TSM"]) == ["türk sanat müziği"]
    assert normalize_genres(["Turkish Rap"]) == ["hip-hop"]


def test_gurultu_elenir():
    # "All", "baba", "turkish", sanatçı adı → kanonikte yok → düşürülür
    assert normalize_genres(["All", "baba", "turkish", "sagopa kajmer"]) == []


def test_union_ve_dedup():
    # Deezer + Last.fm birleşimi, tekrarlar tek
    result = normalize_genres(["Rap/Hip Hop", "Turkish Rap", "rap", "arabesk"])
    assert sorted(result) == ["arabesk", "hip-hop"]


def test_bos_giris():
    assert normalize_genres([]) == []
    assert normalize_genres(None) == []


def test_buyuk_kucuk_harf_duyarsiz():
    assert normalize_genres(["POP", "pop", "Pop"]) == ["pop"]
