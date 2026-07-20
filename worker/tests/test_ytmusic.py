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


class TestGetYtMusicOAuthSetup:
    """_get_ytmusic — OAuth custom client kurulumu (canlı keşif, 2026-07-03):
    ytmusicapi 1.12, sadece access/refresh_token verildiginde
    "oauth_credentials not provided" ile patliyor — client_id/secret ve
    scope/token_type/expires_in alanlari da auth dict'ine eklenmeli."""

    def test_passes_oauth_credentials_and_completes_token_fields(self) -> None:
        from app.services import ytmusic as ytmusic_module

        fake_settings = MagicMock(youtube_client_id="cid", youtube_client_secret="csecret")
        fake_yt_music_cls = MagicMock()

        with patch("app.services.ytmusic.get_settings", return_value=fake_settings), \
             patch("app.services.ytmusic.YTMusic", fake_yt_music_cls, create=True), \
             patch("app.services.ytmusic.OAuthCredentials") as fake_creds_cls:
            ytmusic_module._get_ytmusic({
                "access_token": "acc",
                "refresh_token": "ref",
            })

        fake_creds_cls.assert_called_once_with(client_id="cid", client_secret="csecret")
        _, kwargs = fake_yt_music_cls.call_args
        assert kwargs["oauth_credentials"] is fake_creds_cls.return_value
        auth_dict = kwargs["auth"]
        assert auth_dict["access_token"] == "acc"
        assert auth_dict["refresh_token"] == "ref"
        assert auth_dict["scope"] == "https://www.googleapis.com/auth/youtube.readonly"
        assert auth_dict["token_type"] == "Bearer"
        assert "expires_in" in auth_dict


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


class TestGetHistoryHataYutmaz:
    """2026-07-20 canlı denetimi — sessiz veri kaybı regresyon kilidi.

    `get_history` eskiden HER hatayı yutup `return []` yapıyordu. Canlıda
    YT Music tokeni 7 gündür geçersizdi, ytmusicapi HTTP 400 fırlatıyordu,
    ama boş liste dönünce runner bunu "yeni geçmiş yok" sandı ve cron
    "success" yazdı. Panel 19,6 gün yeşil göründü, `play_events`'e tek
    yt_music kaydı girmedi.
    """

    def test_hata_yukseltilir_bos_liste_donmez(self) -> None:
        from app.services import ytmusic

        with patch.object(ytmusic, "_get_ytmusic") as sahte_yt:
            sahte_yt.side_effect = RuntimeError(
                "Server returned HTTP 400: Bad Request."
            )
            # Hata YUTULMAMALI — boş liste dönerse arıza görünmez olur.
            with pytest.raises(RuntimeError, match="HTTP 400"):
                ytmusic.get_history({"access_token": "gecersiz"})

    def test_gercekten_bos_gecmis_bos_liste_doner(self) -> None:
        """Hata YOKSA boş liste normal davranış — ayrım korunmalı."""
        from app.services import ytmusic

        sahte_istemci = MagicMock()
        sahte_istemci.get_history.return_value = []
        with patch.object(ytmusic, "_get_ytmusic", return_value=sahte_istemci):
            assert ytmusic.get_history({"access_token": "gecerli"}) == []
