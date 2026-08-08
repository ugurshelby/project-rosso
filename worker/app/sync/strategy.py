"""
Spotify sync strategy (2026-07-28: YT Music + Apple Music kaldırıldı, plan 07).

apply_spotify_diff(diff, ...) → SyncResult

- Spotify: check snapshot_id first — if equal, no-op.
           Use /playlists/{id}/items (Feb 2026 endpoints — old /tracks removed).
"""
import asyncio
import logging
from dataclasses import dataclass, field
from typing import Optional
import httpx

from app.sync.diff import PlaylistDiff, TrackRef

logger = logging.getLogger(__name__)


@dataclass
class SyncResult:
    added: int = 0
    removed: int = 0
    skipped_removals: int = 0
    errors: int = 0
    notes: list[str] = field(default_factory=list)


# ─── Spotify ─────────────────────────────────────────────────────────────────

async def apply_spotify_diff(
    diff: PlaylistDiff,
    playlist_platform_id: str,
    access_token: str,
    current_snapshot_id: Optional[str],
) -> SyncResult:
    result = SyncResult()
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=30) as client:
        # Fetch current snapshot_id — if same as stored, no-op (plan sync §5)
        resp = await client.get(
            f"https://api.spotify.com/v1/playlists/{playlist_platform_id}",
            headers=headers,
            params={"fields": "snapshot_id"},
        )
        if resp.status_code == 200:
            live_snapshot = resp.json().get("snapshot_id")
            if live_snapshot and live_snapshot == current_snapshot_id:
                logger.info("Spotify snapshot_id unchanged — skipping sync (no-op)")
                result.notes.append("snapshot_id_match_noop")
                return result

        # Add tracks — Feb 2026: /playlists/{id}/items
        for i in range(0, len(diff.to_add), 100):
            batch = diff.to_add[i:i + 100]
            uris = [f"spotify:track:{t.platform_id}" for t in batch]
            try:
                r = await client.post(
                    f"https://api.spotify.com/v1/playlists/{playlist_platform_id}/items",
                    headers=headers,
                    json={"uris": uris},
                )
                if r.status_code in (200, 201):
                    result.added += len(batch)
                else:
                    result.errors += len(batch)
                    logger.warning("Spotify add error %s: %s", r.status_code, r.text[:200])
            except Exception as exc:
                result.errors += len(batch)
                logger.error("Spotify add exception: %s", exc)

        # Remove tracks — Feb 2026: /playlists/{id}/items (DELETE)
        #
        # ⚠ Gövde anahtarı "tracks" DEĞİL **"items"**. Uç yeniden adlandırılırken
        # parametre de değişti (Migration Guide: "Parameter tracks renamed to
        # items"). Eskisi 400 "No uris provided" döner — 2026-08-05'te canlıda
        # ölçüldü, silme sessizce hiç çalışmıyordu.
        #
        # ⚠ Öğe biçimi de sabit: {"uri": "..."} nesnesi. Düz string dizisi
        # ("items": ["spotify:track:x"]) 400 "Invalid base62 id" verir.
        for i in range(0, len(diff.to_remove), 100):
            batch = diff.to_remove[i:i + 100]
            items_body = [{"uri": f"spotify:track:{t.platform_id}"} for t in batch]
            try:
                r = await client.request(
                    "DELETE",
                    f"https://api.spotify.com/v1/playlists/{playlist_platform_id}/items",
                    headers=headers,
                    json={"items": items_body},
                )
                if r.status_code in (200, 201):
                    result.removed += len(batch)
                else:
                    result.errors += len(batch)
                    logger.warning("Spotify remove error %s", r.status_code)
            except Exception as exc:
                result.errors += len(batch)
                logger.error("Spotify remove exception: %s", exc)

    return result


