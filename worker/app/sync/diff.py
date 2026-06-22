"""
Playlist diff engine.

compute_playlist_diff(source_tracks, target_tracks) → {to_add, to_remove}

Keyed by ISRC where available; falls back to videoId (YT) or Apple song ID.
"""
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class TrackRef:
    """Platform-agnostic track reference used for diffing."""
    isrc: Optional[str]
    platform_id: str  # spotify_id / apple_id / yt videoId
    title: str
    artist: str


@dataclass
class PlaylistDiff:
    to_add: list[TrackRef] = field(default_factory=list)
    to_remove: list[TrackRef] = field(default_factory=list)


def _track_key(track: TrackRef) -> str:
    """ISRC takes precedence; platform_id is fallback."""
    return track.isrc if track.isrc else track.platform_id


def compute_playlist_diff(
    source: list[TrackRef],
    target: list[TrackRef],
    conflict_policy: str,
    target_platform: str,
) -> PlaylistDiff:
    """
    Computes what needs to be added/removed from *target* to match *source*.

    Rules (plan §6.7):
    - source_wins + Apple target → ValueError (Apple can't remove).
    - source_wins: to_add = in source not target; to_remove = in target not source.
    - union: to_add = in source not target; to_remove = [] (never remove).
    - manual: no-op (caller notifies user).
    """
    if conflict_policy == "source_wins" and target_platform == "apple_music":
        raise ValueError(
            "source_wins is not supported when target is Apple Music — "
            "Apple is append-only. Use 'union' or 'manual'."
        )

    if conflict_policy == "manual":
        return PlaylistDiff()

    source_keys = {_track_key(t): t for t in source}
    target_keys = {_track_key(t): t for t in target}

    to_add = [t for k, t in source_keys.items() if k not in target_keys]

    if conflict_policy == "source_wins":
        to_remove = [t for k, t in target_keys.items() if k not in source_keys]
    else:
        # union — only add, never remove
        to_remove = []

    return PlaylistDiff(to_add=to_add, to_remove=to_remove)
