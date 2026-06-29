"""export_runner saf helper testleri — yalın play_events dönüşümü."""
from app.pipeline.export_runner import (
    to_play_event_row,
    to_podcast_event_row,
    split_music_podcast,
    _spotify_id_from_uri,
)


def test_to_play_event_row_omits_raw_fields():
    normalized = {
        "played_at": "2024-01-01T00:00:00Z",
        "content_type": "music",
        "raw_track_name": "Song",
        "raw_artist_name": "Artist",
        "spotify_track_uri": "spotify:track:A",
        "ms_played": 6000,
        "platform": "spotify",
        "source": "spotify_export",
        "conn_country": "TR",
        "reason_start": "trackdone",
        "reason_end": "fwdbtn",
        "shuffle": True,
        "skipped": False,
        "offline": False,
        "incognito_mode": False,
    }
    row = to_play_event_row(normalized, user_id="u1", track_id="track-uuid")
    # Yalın şema: raw alanlar ASLA olmamalı
    assert "raw_track_name" not in row
    assert "raw_artist_name" not in row
    assert "spotify_track_uri" not in row
    assert "content_type" not in row
    # Olması gerekenler
    assert row["track_id"] == "track-uuid"
    assert row["user_id"] == "u1"
    assert row["played_at"] == "2024-01-01T00:00:00Z"
    assert row["ms_played"] == 6000
    assert row["conn_country"] == "TR"
    assert row["reason_end"] == "fwdbtn"
    assert row["shuffle"] is True


def test_to_podcast_event_row():
    normalized = {
        "played_at": "2024-01-01T00:00:00Z",
        "content_type": "podcast",
        "episode_name": "Ep 1",
        "episode_show_name": "Show",
        "spotify_episode_uri": "spotify:episode:E",
        "ms_played": 9000,
        "skipped": False,
        "offline": True,
    }
    row = to_podcast_event_row(normalized, user_id="u1")
    assert row["episode_name"] == "Ep 1"
    assert row["spotify_episode_uri"] == "spotify:episode:E"
    assert row["user_id"] == "u1"
    assert row["offline"] is True


def test_split_music_podcast():
    rows = [
        {"content_type": "music", "spotify_track_uri": "spotify:track:A"},
        {"content_type": "podcast", "spotify_episode_uri": "spotify:episode:E"},
        {"content_type": "music", "spotify_track_uri": "spotify:track:B"},
        {"content_type": "unknown"},
    ]
    music, podcast = split_music_podcast(rows)
    assert len(music) == 2
    assert len(podcast) == 1  # unknown atılır


def test_spotify_id_from_uri():
    assert _spotify_id_from_uri("spotify:track:2oW85y") == "2oW85y"
    assert _spotify_id_from_uri("spotify:episode:E") is None
    assert _spotify_id_from_uri(None) is None
