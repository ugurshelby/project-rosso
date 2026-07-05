"""
Platform-specific sync strategies.

apply_diff(platform, diff, ...) → SyncResult

Key rules (plan §6.7 + research):
- Spotify: check snapshot_id first — if equal, no-op.
           Use /playlists/{id}/items (Feb 2026 endpoints — old /tracks removed).
- Apple:   append-only. to_remove is NOT applied; count written to skipped_removals.
- YT:      fresh snapshot at sync start, add first then remove.
           429 backoff via yt_throttle. No formula-based quota.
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
        for i in range(0, len(diff.to_remove), 100):
            batch = diff.to_remove[i:i + 100]
            tracks_body = [{"uri": f"spotify:track:{t.platform_id}"} for t in batch]
            try:
                r = await client.request(
                    "DELETE",
                    f"https://api.spotify.com/v1/playlists/{playlist_platform_id}/items",
                    headers=headers,
                    json={"tracks": tracks_body},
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


# ─── Apple Music ─────────────────────────────────────────────────────────────

async def apply_apple_diff(
    diff: PlaylistDiff,
    playlist_platform_id: str,
    music_user_token: str,
    developer_token: str,
) -> SyncResult:
    """
    Apple Music is append-only (plan sync §9, apple-critical §3).
    to_remove is NOT applied — count written to skipped_removals.
    """
    result = SyncResult()
    result.skipped_removals = len(diff.to_remove)

    if diff.to_remove:
        result.notes.append(
            f"{len(diff.to_remove)} tracks would be removed but Apple Music is append-only"
        )

    if not diff.to_add:
        return result

    headers = {
        "Authorization": f"Bearer {developer_token}",
        "Music-User-Token": music_user_token,
        "Content-Type": "application/json",
    }
    url = f"https://api.music.apple.com/v1/me/library/playlists/{playlist_platform_id}/tracks"

    async with httpx.AsyncClient(timeout=30) as client:
        for i in range(0, len(diff.to_add), 100):
            batch = diff.to_add[i:i + 100]
            data_payload = [{"id": t.platform_id, "type": "songs"} for t in batch]
            try:
                r = await client.post(url, headers=headers, json={"data": data_payload})
                if r.status_code in (200, 204):
                    result.added += len(batch)
                else:
                    result.errors += len(batch)
                    logger.warning("Apple add error %s: %s", r.status_code, r.text[:200])
            except Exception as exc:
                result.errors += len(batch)
                logger.error("Apple add exception: %s", exc)

    return result


# ─── YouTube Music ───────────────────────────────────────────────────────────

def _safe_body(resp) -> str:
    """Log için yanıt gövdesini güvenli/kısa döndürür (parse hatasında ham metin)."""
    try:
        return str(resp.json())[:300]
    except Exception:  # noqa: BLE001
        return (getattr(resp, "text", "") or "")[:300]


def _yt_op_ok(resp) -> bool:
    """/yt/playlists/add-items ve /remove-items başarı kontrolü.

    Bu endpoint'ler HER ZAMAN HTTP 200 döner; gerçek sonuç gövdede
    {"success": true|false} olarak gelir. Bu yüzden yalnız status_code
    yeterli değildir — gövdedeki success alanı da True olmalıdır. Aksi halde
    worker "başarısız" dese bile sync yanlışlıkla "eklendi/çıkarıldı" sayardı
    (Fable 5 denetimi 2026-07-04).
    """
    if resp.status_code != 200:
        return False
    try:
        return resp.json().get("success") is True
    except Exception:  # noqa: BLE001
        return False


async def apply_yt_diff(
    diff: PlaylistDiff,
    playlist_platform_id: str,
    worker_url: str,
    oauth_token: dict,
) -> SyncResult:
    """
    YT Music sync (plan sync §14-15, yt-critical §5):
    1. Fresh snapshot is taken at the start of nightly_sync (caller).
    2. Add first (duplicates=False), then remove.
    3. 429 backoff via YtThrottle.
    No formula-based quota.
    """
    from app.services.yt_throttle import YtThrottle
    from app.services.worker_auth import worker_secret_headers

    result = SyncResult()
    throttle = YtThrottle()

    async with httpx.AsyncClient(timeout=60, headers=worker_secret_headers()) as client:
        # Add
        if diff.to_add:
            video_ids = [t.platform_id for t in diff.to_add]
            try:
                await throttle.wait()
                r = await client.post(
                    f"{worker_url}/yt/playlists/add-items",
                    json={"oauth_token": oauth_token, "playlist_id": playlist_platform_id, "video_ids": video_ids},
                )
                if r.status_code == 429:
                    await throttle.on_429()
                    await throttle.wait()
                    r = await client.post(
                        f"{worker_url}/yt/playlists/add-items",
                        json={"oauth_token": oauth_token, "playlist_id": playlist_platform_id, "video_ids": video_ids},
                    )
                if _yt_op_ok(r):
                    result.added += len(video_ids)
                else:
                    result.errors += len(video_ids)
                    logger.warning("YT add başarısız (status=%s, body=%s)", r.status_code, _safe_body(r))
            except Exception as exc:
                result.errors += len(diff.to_add)
                logger.error("YT add exception: %s", exc)

        # Remove
        if diff.to_remove:
            video_ids = [t.platform_id for t in diff.to_remove]
            try:
                await throttle.wait()
                r = await client.post(
                    f"{worker_url}/yt/playlists/remove-items",
                    json={"oauth_token": oauth_token, "playlist_id": playlist_platform_id, "video_ids": video_ids},
                )
                if r.status_code == 429:
                    await throttle.on_429()
                    await throttle.wait()
                    r = await client.post(
                        f"{worker_url}/yt/playlists/remove-items",
                        json={"oauth_token": oauth_token, "playlist_id": playlist_platform_id, "video_ids": video_ids},
                    )
                if _yt_op_ok(r):
                    result.removed += len(video_ids)
                else:
                    result.errors += len(video_ids)
                    logger.warning("YT remove başarısız (status=%s, body=%s)", r.status_code, _safe_body(r))
            except Exception as exc:
                result.errors += len(diff.to_remove)
                logger.error("YT remove exception: %s", exc)

    return result
