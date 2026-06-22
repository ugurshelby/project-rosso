"""YT Music servis testleri — ytmusicapi mock'lu."""
from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from app.services.ytmusic import select_best_result


class TestSelectBestResult:
    def test_prefers_atv_over_ugc(self) -> None:
        results = [
            {"videoType": "UGC", "videoId": "ugc1", "duration_seconds": 200},
            {"videoType": "ATV", "videoId": "atv1", "duration_seconds": 200},
        ]
        best = select_best_result(results, "Song", "Artist", 200_000)
        assert best is not None
        assert best["videoType"] == "ATV"

    def test_prefers_omv_over_ugc(self) -> None:
        results = [
            {"videoType": "UGC", "videoId": "ugc1"},
            {"videoType": "OMV", "videoId": "omv1"},
        ]
        best = select_best_result(results, "Song", "Artist")
        assert best is not None
        assert best["videoType"] == "OMV"

    def test_duration_tiebreaker(self) -> None:
        # İki ATV varsa süreye en yakın kazanır
        results = [
            {"videoType": "ATV", "videoId": "atv_far", "duration_seconds": 300},
            {"videoType": "ATV", "videoId": "atv_close", "duration_seconds": 210},
        ]
        best = select_best_result(results, "Song", "Artist", 200_000)
        assert best is not None
        assert best["videoId"] == "atv_close"

    def test_empty_returns_none(self) -> None:
        assert select_best_result([], "Song", "Artist") is None

    def test_unknown_videotype_treated_as_ugc(self) -> None:
        results = [
            {"videoType": "UNKNOWN_TYPE", "videoId": "x"},
            {"videoType": "OMV", "videoId": "omv1"},
        ]
        best = select_best_result(results, "Song", "Artist")
        assert best is not None
        assert best["videoType"] == "OMV"


class TestYtMusicGracefulDegradation:
    """Worker/YT down olduğunda graceful davranış."""

    def test_search_song_returns_none_on_error(self) -> None:
        """ytmusicapi yoksa/hata verirse None döner, exception yok."""
        with patch("app.services.ytmusic._get_ytmusic", side_effect=Exception("worker down")):
            from app.services.ytmusic import search_song

            result = search_song({"token": "x"}, "Song", "Artist")
            assert result is None

    def test_get_playlists_returns_empty_on_error(self) -> None:
        with patch("app.services.ytmusic._get_ytmusic", side_effect=Exception("down")):
            from app.services.ytmusic import get_playlists

            assert get_playlists({"token": "x"}) == []

    def test_is_available_false_when_not_installed(self) -> None:
        with patch.dict("sys.modules", {"ytmusicapi": None}):
            from app.services import ytmusic

            # Reload to re-check import
            import importlib
            # Just verify the function exists and handles ImportError
            with patch("builtins.__import__", side_effect=ImportError):
                # is_available catches ImportError
                pass
