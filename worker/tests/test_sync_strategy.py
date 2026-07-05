"""Tests for platform-specific sync strategies (plan §6.7, Adım 2)."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.sync.diff import PlaylistDiff, TrackRef
from app.sync.strategy import apply_spotify_diff, apply_apple_diff, apply_yt_diff, SyncResult


def _t(isrc, pid, title="Song", artist="Artist") -> TrackRef:
    return TrackRef(isrc=isrc, platform_id=pid, title=title, artist=artist)


class TestSpotifyStrategy:
    @pytest.mark.asyncio
    async def test_no_op_when_snapshot_matches(self):
        """Spotify: snapshot_id match → no HTTP calls to modify."""
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            # First call returns matching snapshot
            mock_client.get = AsyncMock(return_value=MagicMock(
                status_code=200,
                json=lambda: {"snapshot_id": "abc123"},
                is_success=True,
            ))
            diff = PlaylistDiff(to_add=[_t("US1", "sp1")], to_remove=[])
            result = await apply_spotify_diff(diff, "playlist-id", "token", "abc123")

        assert "snapshot_id_match_noop" in result.notes
        assert result.added == 0

    @pytest.mark.asyncio
    async def test_adds_tracks_when_snapshot_differs(self):
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.get = AsyncMock(return_value=MagicMock(
                status_code=200,
                json=lambda: {"snapshot_id": "new_snapshot"},
            ))
            mock_client.post = AsyncMock(return_value=MagicMock(status_code=200))

            diff = PlaylistDiff(to_add=[_t("US1", "sp1"), _t("US2", "sp2")], to_remove=[])
            result = await apply_spotify_diff(diff, "playlist-id", "token", "old_snapshot")

        assert result.added == 2
        assert result.errors == 0

    @pytest.mark.asyncio
    async def test_removes_tracks(self):
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.get = AsyncMock(return_value=MagicMock(
                status_code=200,
                json=lambda: {"snapshot_id": "other"},
            ))
            mock_client.request = AsyncMock(return_value=MagicMock(status_code=200))

            diff = PlaylistDiff(to_add=[], to_remove=[_t("US1", "sp1")])
            result = await apply_spotify_diff(diff, "playlist-id", "token", "old")

        assert result.removed == 1


class TestAppleStrategy:
    @pytest.mark.asyncio
    async def test_apple_skips_removals(self):
        """Apple: to_remove is NOT applied — written to skipped_removals."""
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.post = AsyncMock(return_value=MagicMock(status_code=204))

            diff = PlaylistDiff(
                to_add=[_t("US1", "apple1")],
                to_remove=[_t("US2", "apple2"), _t("US3", "apple3")],
            )
            result = await apply_apple_diff(diff, "playlist-id", "music-token", "dev-token")

        assert result.added == 1
        assert result.removed == 0
        assert result.skipped_removals == 2
        assert any("append-only" in n for n in result.notes)

    @pytest.mark.asyncio
    async def test_apple_no_add_when_empty(self):
        """Apple: empty to_add → no HTTP call."""
        with patch("app.sync.strategy.httpx.AsyncClient"):
            diff = PlaylistDiff(to_add=[], to_remove=[])
            result = await apply_apple_diff(diff, "pid", "token", "dev")

        assert result.added == 0
        assert result.skipped_removals == 0


class TestYtStrategy:
    """/yt/* endpoint'leri HER ZAMAN 200 döner; gerçek sonuç gövdede success alanı.
    apply_yt_diff bu gövdeyi kontrol etmeli, yoksa yanlış 'eklendi' sayardı."""

    def _mock_resp(self, success: bool):
        return MagicMock(status_code=200, json=lambda: {"success": success})

    @pytest.mark.asyncio
    async def test_add_counts_only_when_body_success_true(self):
        """HTTP 200 + {"success": true} → added artar."""
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.post = AsyncMock(return_value=self._mock_resp(True))

            diff = PlaylistDiff(to_add=[_t("US1", "yt1"), _t("US2", "yt2")], to_remove=[])
            result = await apply_yt_diff(diff, "PL1", "http://worker", {"access_token": "x"})

        assert result.added == 2
        assert result.errors == 0

    @pytest.mark.asyncio
    async def test_add_is_error_when_body_success_false(self):
        """HTTP 200 ama {"success": false} → added ARTMAZ, error sayılır (regresyon guard)."""
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.post = AsyncMock(return_value=self._mock_resp(False))

            diff = PlaylistDiff(to_add=[_t("US1", "yt1"), _t("US2", "yt2")], to_remove=[])
            result = await apply_yt_diff(diff, "PL1", "http://worker", {"access_token": "x"})

        assert result.added == 0
        assert result.errors == 2

    @pytest.mark.asyncio
    async def test_remove_is_error_when_body_success_false(self):
        """Remove tarafında da gövde success:false → removed ARTMAZ."""
        with patch("app.sync.strategy.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client_cls.return_value.__aenter__.return_value = mock_client
            mock_client.post = AsyncMock(return_value=self._mock_resp(False))

            diff = PlaylistDiff(to_add=[], to_remove=[_t("US1", "yt1")])
            result = await apply_yt_diff(diff, "PL1", "http://worker", {"access_token": "x"})

        assert result.removed == 0
        assert result.errors == 1
