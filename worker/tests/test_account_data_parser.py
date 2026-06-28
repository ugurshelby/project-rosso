"""Account Data parser testleri."""
from app.parser.account_data_parser import (
    classify_account_entry,
    parse_inferences,
    parse_your_library,
    parse_sound_capsule,
    parse_wrapped,
)
# Bu testler isim-tabanlı (içeriksiz) tespiti doğrular → from_namelist yardımcısı.
# İçerik-tabanlı detect_zip_type için test_zip_detect.py'a bakın.
from app.services.zip_detect import detect_zip_type_from_namelist as detect_zip_type


# ─── classify_account_entry ──────────────────────────────────────────────────

def test_classify_hard_discard():
    assert classify_account_entry("Identifiers.json") == "hard_discard"
    assert classify_account_entry("UserAttributes.json") == "hard_discard"
    assert classify_account_entry("Identity.json") == "hard_discard"
    assert classify_account_entry("AdsIdentitySecondPartyIdentifiers.json") == "hard_discard"


def test_classify_known_files():
    assert classify_account_entry("YourLibrary.json") == "your_library"
    assert classify_account_entry("Inferences.json") == "inferences"
    assert classify_account_entry("Wrapped2025.json") == "wrapped"
    assert classify_account_entry("YourSoundCapsule.json") == "sound_capsule"


def test_classify_streaming_in_account_zip():
    assert classify_account_entry("StreamingHistory_music_0.json") == "streaming"


def test_classify_unknown_skip():
    assert classify_account_entry("SomethingElse.json") == "skip"
    assert classify_account_entry("Payments.json") == "skip"


# ─── parse_your_library ───────────────────────────────────────────────────────

def test_parse_library_list_format():
    data = [
        {"uri": "spotify:track:abc123", "name": "Song A"},
        {"uri": "spotify:track:def456", "name": "Song B"},
        {"uri": "spotify:episode:ghi789", "name": "Episode (atlanmalı)"},
    ]
    rows = parse_your_library(data)
    assert len(rows) == 2
    assert all(r["event_type"] == "liked" for r in rows)
    assert rows[0]["spotify_uri"] == "spotify:track:abc123"


def test_parse_library_dict_format():
    data = {
        "tracks": [{"uri": "spotify:track:zzz999"}],
        "albums": [{"uri": "spotify:album:aaa111"}],
    }
    rows = parse_your_library(data)
    assert len(rows) == 1
    assert rows[0]["spotify_uri"] == "spotify:track:zzz999"


def test_parse_library_no_uri_skipped():
    data = [{"name": "Track without URI"}]
    rows = parse_your_library(data)
    assert len(rows) == 0


def test_parse_library_occurred_at_none():
    data = [{"uri": "spotify:track:abc123"}]
    rows = parse_your_library(data)
    assert rows[0]["occurred_at"] is None


# ─── parse_inferences ─────────────────────────────────────────────────────────

def test_parse_inferences_filters_music():
    data = {
        "inferences": [
            "music_genre_pop",
            "age_group_18_24",
            "artist_fan",
            "car_driver",
            "rock_enthusiast",
        ]
    }
    result = parse_inferences(data)
    assert result["all_count"] == 5
    assert "music_genre_pop" in result["music_labels"]
    assert "artist_fan" in result["music_labels"]
    assert "rock_enthusiast" in result["music_labels"]
    # demografik etiketler filtrelenmeli
    assert "age_group_18_24" not in result["music_labels"]
    assert "car_driver" not in result["music_labels"]


def test_parse_inferences_empty():
    result = parse_inferences({"inferences": []})
    assert result["all_count"] == 0
    assert result["music_labels"] == []


def test_parse_inferences_list_format():
    data = ["music_pop", "drama_series"]
    result = parse_inferences(data)
    assert result["all_count"] == 2
    assert "music_pop" in result["music_labels"]


# ─── detect_zip_type ─────────────────────────────────────────────────────────

def test_detect_streaming_history():
    namelist = [
        "Spotify Extended Streaming History/StreamingHistory_music_0.json",
        "Spotify Extended Streaming History/StreamingHistory_music_1.json",
    ]
    assert detect_zip_type(namelist) == "streaming_history"


def test_detect_account_data():
    namelist = [
        "Spotify Account Data/Inferences.json",
        "Spotify Account Data/YourLibrary.json",
        "Spotify Account Data/Identifiers.json",
    ]
    assert detect_zip_type(namelist) == "account_data"


def test_detect_technical_log():
    namelist = [
        "Spotify Technical Log/AddedToCollection.json",
        "Spotify Technical Log/CarDetectionEvent.json",
    ]
    assert detect_zip_type(namelist) == "technical_log"


def test_detect_unknown():
    namelist = ["SomeRandomFile.json", "AnotherFile.txt"]
    assert detect_zip_type(namelist) == "unknown"


def test_detect_mixed_zip():
    # Spotify Account Data export'u streaming history'yi de içerir → mixed
    namelist = [
        "StreamingHistory_music_0.json",
        "StreamingHistory_music_1.json",
        "YourLibrary.json",
        "Inferences.json",
        "Wrapped2025.json",
    ]
    assert detect_zip_type(namelist) == "mixed"


def test_detect_mixed_with_techlog():
    # Streaming + techlog sinyali → mixed
    namelist = [
        "StreamingHistory_music_0.json",
        "AddedToCollection.json",
    ]
    assert detect_zip_type(namelist) == "mixed"


def test_detect_streaming_only():
    # Yalnızca streaming → streaming_history
    namelist = [
        "StreamingHistory_music_0.json",
        "StreamingHistory_music_1.json",
    ]
    assert detect_zip_type(namelist) == "streaming_history"
