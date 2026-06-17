"""process_export saf yardımcı testleri (I/O'suz çekirdek)."""
from app.jobs.process_export import (
    classify_zip_entry,
    chunked,
    build_play_event_rows,
)


# ─── classify_zip_entry: ZIP içindeki dosya tipini belirle ───

def test_classify_streaming_audio():
    assert classify_zip_entry("Spotify Extended Streaming History/StreamingHistory_Audio_0.json") == "streaming"


def test_classify_streaming_video():
    assert classify_zip_entry("StreamingHistory_Video_2023.json") == "streaming"


def test_classify_playlist():
    assert classify_zip_entry("Playlist1.json") == "playlist"


def test_classify_library():
    assert classify_zip_entry("YourLibrary.json") == "library"


def test_classify_identity_is_skipped():
    # identity.json işlenmez (research/güvenlik) — silinmeli, kaydedilmemeli
    assert classify_zip_entry("identity.json") == "identity"


def test_classify_unknown_ignored():
    assert classify_zip_entry("Userdata.json") == "ignore"


# ─── chunked: batch'leme ───

def test_chunked_splits():
    out = list(chunked([1, 2, 3, 4, 5], 2))
    assert out == [[1, 2], [3, 4], [5]]


def test_chunked_empty():
    assert list(chunked([], 10)) == []


# ─── build_play_event_rows: ham eventler → DB satırları (user_id eklenir) ───

def test_build_rows_adds_user_id_and_filters_invalid():
    raw = [
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000, "ip_addr": "1.2.3.4"},
        {"ts": "2023-01-01T00:01:00Z", "master_metadata_track_name": "B",
         "spotify_track_uri": "spotify:track:B", "ms_played": 100},  # <5000 → elenir
    ]
    rows = build_play_event_rows(raw, user_id="u1")
    assert len(rows) == 1
    assert rows[0]["user_id"] == "u1"
    assert rows[0]["raw_track_name"] == "A"
    assert "ip_addr" not in rows[0]


def test_build_rows_dedups():
    raw = [
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000},
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000},
    ]
    rows = build_play_event_rows(raw, user_id="u1")
    assert len(rows) == 1
