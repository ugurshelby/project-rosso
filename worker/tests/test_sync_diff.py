"""Tests for compute_playlist_diff (plan §6.7, Adım 1)."""
import pytest
from app.sync.diff import compute_playlist_diff, TrackRef


def _t(isrc, platform_id, title="Song", artist="Artist") -> TrackRef:
    return TrackRef(isrc=isrc, platform_id=platform_id, title=title, artist=artist)


class TestComputeDiff:
    def test_no_change_returns_empty_diff(self):
        tracks = [_t("USABC1234567", "sp1")]
        diff = compute_playlist_diff(tracks, tracks, "source_wins", "spotify")
        assert diff.to_add == []
        assert diff.to_remove == []

    def test_adds_missing_track(self):
        source = [_t("USABC1234567", "sp1"), _t("USXYZ9876543", "sp2")]
        target = [_t("USABC1234567", "sp1")]
        diff = compute_playlist_diff(source, target, "source_wins", "spotify")
        assert len(diff.to_add) == 1
        assert diff.to_add[0].platform_id == "sp2"
        assert diff.to_remove == []

    def test_removes_extra_track_source_wins(self):
        source = [_t("USABC1234567", "sp1")]
        target = [_t("USABC1234567", "sp1"), _t("USXYZ9876543", "sp2")]
        diff = compute_playlist_diff(source, target, "source_wins", "spotify")
        assert diff.to_remove[0].platform_id == "sp2"
        assert diff.to_add == []

    def test_union_never_removes(self):
        source = [_t("USABC1234567", "sp1")]
        target = [_t("USABC1234567", "sp1"), _t("USXYZ9876543", "sp2")]
        diff = compute_playlist_diff(source, target, "union", "spotify")
        assert diff.to_remove == []

    def test_manual_returns_no_op(self):
        source = [_t("USABC1234567", "sp1")]
        target: list[TrackRef] = []
        diff = compute_playlist_diff(source, target, "manual", "spotify")
        assert diff.to_add == []
        assert diff.to_remove == []

    def test_source_wins_apple_raises(self):
        source = [_t("USABC1234567", "sp1")]
        target: list[TrackRef] = []
        with pytest.raises(ValueError, match="Apple Music"):
            compute_playlist_diff(source, target, "source_wins", "apple_music")

    def test_union_apple_is_allowed(self):
        source = [_t("USABC1234567", "sp1")]
        target: list[TrackRef] = []
        diff = compute_playlist_diff(source, target, "union", "apple_music")
        assert len(diff.to_add) == 1
        assert diff.to_remove == []

    def test_uses_isrc_as_key_over_platform_id(self):
        """Same ISRC → same track even with different platform_id."""
        source = [_t("USABC1234567", "spotify-id-1")]
        target = [_t("USABC1234567", "apple-id-99")]  # different platform_id, same ISRC
        diff = compute_playlist_diff(source, target, "source_wins", "spotify")
        # They are the same song — no add or remove
        assert diff.to_add == []

    def test_no_isrc_falls_back_to_platform_id(self):
        """When ISRC is None, platform_id is used as key."""
        source = [_t(None, "vid1")]
        target = [_t(None, "vid2")]
        diff = compute_playlist_diff(source, target, "source_wins", "yt_music")
        assert len(diff.to_add) == 1   # vid1 not in target
        assert len(diff.to_remove) == 1  # vid2 not in source
