"""Tests for auto_playlist_generator (plan §7.2)."""
import json
from datetime import datetime, timezone, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.jobs.auto_playlist_generator import (
    _previous_month,
    _month_playlist_name,
    _year_playlist_name,
    MONTH_NAMES,
)


class TestPreviousMonth:
    def test_returns_previous_month(self):
        """_previous_month should always return month before current."""
        year, month = _previous_month()
        now = datetime.now(timezone.utc)
        # previous month
        expected_dt = (now.replace(day=1) - timedelta(days=1))
        assert year == expected_dt.year
        assert month == expected_dt.month

    def test_january_wraps_to_december_previous_year(self):
        """If called in January, should return December of previous year."""
        with patch("app.jobs.auto_playlist_generator.datetime") as mock_dt:
            mock_now = datetime(2026, 1, 1, 1, 0, 0, tzinfo=timezone.utc)
            mock_dt.now.return_value = mock_now

            year, month = _previous_month()

        assert year == 2025
        assert month == 12

    def test_june_returns_may(self):
        """Cron on June 1 → playlist for May."""
        with patch("app.jobs.auto_playlist_generator.datetime") as mock_dt:
            mock_now = datetime(2026, 6, 1, 1, 0, 0, tzinfo=timezone.utc)
            mock_dt.now.return_value = mock_now

            year, month = _previous_month()

        assert year == 2026
        assert month == 5


class TestPlaylistName:
    def test_month_name_format(self):
        """Kullanıcı kararı 2026-07-09: 'Mayıs - 2026' (Top-N YOK)."""
        assert _month_playlist_name(2026, 5) == "Mayıs - 2026"

    def test_month_name_aralik(self):
        assert _month_playlist_name(2025, 12) == "Aralık - 2025"

    def test_year_name_only_year(self):
        """Yıllık playlist adı yalnız yıl: '2025'."""
        assert _year_playlist_name(2025) == "2025"

    def test_previous_month_name_not_current(self):
        """Cron on June 1 → 'Mayıs - 2026', not 'Haziran'."""
        with patch("app.jobs.auto_playlist_generator.datetime") as mock_dt:
            mock_now = datetime(2026, 6, 1, 1, 0, tzinfo=timezone.utc)
            mock_dt.now.return_value = mock_now
            year, month = _previous_month()

        name = _month_playlist_name(year, month)
        assert name == "Mayıs - 2026"
        assert "Haziran" not in name


class TestResolveTrackIds:
    @patch("app.jobs.auto_playlist_generator._db")
    def test_returns_spotify_ids(self, mock_db):
        from app.jobs.auto_playlist_generator import _resolve_track_ids, RuleTrack

        rows = [
            {"id": "uuid-1", "spotify_id": "sp1"},
            {"id": "uuid-2", "spotify_id": "sp2"},
        ]
        table_mock = MagicMock()
        table_mock.select.return_value.in_.return_value.execute.return_value = MagicMock(data=rows)
        mock_db.return_value.table.return_value = table_mock

        tracks = [
            RuleTrack("uuid-1", "Song A", "Artist", 10, 10.0),
            RuleTrack("uuid-2", "Song B", "Artist", 5, 5.0),
        ]
        result = _resolve_track_ids(tracks, "spotify")
        assert result == ["sp1", "sp2"]

    @patch("app.jobs.auto_playlist_generator._db")
    def test_returns_empty_for_unknown_platform(self, mock_db):
        from app.jobs.auto_playlist_generator import _resolve_track_ids, RuleTrack

        tracks = [RuleTrack("uuid-1", "Song A", "Artist", 10, 10.0)]
        result = _resolve_track_ids(tracks, "tidal")
        assert result == []

    @patch("app.jobs.auto_playlist_generator._db")
    def test_skips_tracks_without_platform_id(self, mock_db):
        from app.jobs.auto_playlist_generator import _resolve_track_ids, RuleTrack

        rows = [
            {"id": "uuid-1", "apple_id": None},
            {"id": "uuid-2", "apple_id": "am2"},
        ]
        table_mock = MagicMock()
        table_mock.select.return_value.in_.return_value.execute.return_value = MagicMock(data=rows)
        mock_db.return_value.table.return_value = table_mock

        tracks = [
            RuleTrack("uuid-1", "Song A", "Artist", 10, 10.0),
            RuleTrack("uuid-2", "Song B", "Artist", 5, 5.0),
        ]
        result = _resolve_track_ids(tracks, "apple_music")
        assert result == ["am2"]
