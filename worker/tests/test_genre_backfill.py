"""genre_backfill — artist profilinden güvenli tür doldurma testleri."""
from app.pipeline.genre_backfill import resolve_backfill_genre


def test_single_genre_with_db_tracks_source_is_used():
    """Tek baskın tür + db_tracks kaynağı varsa o tür döner."""
    profile = {
        "slots": ["trap"],
        "sources": {"trap": ["lastfm_artist", "db_tracks"]},
    }
    assert resolve_backfill_genre(profile) == "trap"


def test_single_genre_without_db_tracks_source_returns_none():
    """Tek tür var ama db_tracks kaynağı yoksa (başka track'te doğrulanmamış) → None."""
    profile = {
        "slots": ["hip-hop"],
        "sources": {"hip-hop": ["lastfm_artist"]},
    }
    assert resolve_backfill_genre(profile) is None


def test_multiple_genres_returns_none_even_with_db_tracks():
    """Birden fazla tür varsa (çakışma riski, örn. Azer Bülbül) → None, dokunma."""
    profile = {
        "slots": ["arabesk", "black metal"],
        "sources": {
            "arabesk": ["lastfm_artist", "db_tracks"],
            "black metal": ["lastfm_artist"],
        },
    }
    assert resolve_backfill_genre(profile) is None


def test_empty_profile_returns_none():
    """Boş profil (slots yok) → None."""
    assert resolve_backfill_genre({"slots": [], "sources": {}}) is None
    assert resolve_backfill_genre({}) is None
