"""
Monthly auto-playlist generator job (plan §7.2).

Triggered by pgmq 'auto_playlist_queue' message (pg_cron fires 1st of month 01:00 UTC).

Critical rules:
- playlist_month = previous month (cron runs on 1 Jun → "May 2026 — Top 50")
- Every platform gets a NEW list each month — never sync to existing list (apple-critical §3)
- Apple append-only is irrelevant here: fresh new playlist each month, no removals
- YT: throttle + 429 backoff (no formula-based quota)
- One platform failure must not stop other platforms (isolation)
"""
from __future__ import annotations

import asyncio
import base64
import logging
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional

import httpx
from supabase import create_client

from app.playlist_rules.rules import top_month, top_year, RuleTrack
from app.services.yt_throttle import throttle_sleep, backoff_sleep

logger = logging.getLogger(__name__)

# Varsayılan playlist kapakları — TÜM kullanıcılar için ortak (Efendim 2026-07-25).
# worker/assets/playlist-covers/monthly/{01..12}.jpg + annual.jpg.
# Kapaklar ≤256KB olmalı (Spotify limiti); repo'ya eklenirken küçültülür.
_COVERS_DIR = Path(__file__).resolve().parent.parent.parent / "assets" / "playlist-covers"


def _cover_path_for(rule_type: str, month: int) -> Optional[Path]:
    """Kural tipine göre varsayılan kapak dosyası. Yoksa None (kapak atlanır)."""
    if rule_type == "top_year":
        p = _COVERS_DIR / "annual.jpg"
    else:
        p = _COVERS_DIR / "monthly" / f"{month:02d}.jpg"
    return p if p.is_file() else None

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
WORKER_URL = os.environ.get("WORKER_URL", "http://localhost:8000")
SPOTIFY_CLIENT_ID = os.environ.get("SPOTIFY_CLIENT_ID", "")
SPOTIFY_CLIENT_SECRET = os.environ.get("SPOTIFY_CLIENT_SECRET", "")

MONTH_NAMES = [
    "", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
]


def _previous_month() -> tuple[int, int]:
    """Return (year, month) for the month BEFORE now. Cron runs on 1 Jun → May."""
    now = datetime.now(timezone.utc)
    first_of_this_month = now.replace(day=1)
    last_month = first_of_this_month - timedelta(days=1)
    return last_month.year, last_month.month


def _month_playlist_name(year: int, month: int) -> str:
    """Aylık playlist adı — kullanıcı kararı 2026-07-09: 'Mayıs - 2026'.
    Top-N ismin içinde YOK; dil şimdilik Türkçe (i18n gelince locale'e bağlanır)."""
    return f"{MONTH_NAMES[month]} - {year}"


def _year_playlist_name(year: int) -> str:
    """Yıllık playlist adı — 'Mayıs - 2026' kararıyla tutarlı: yalnız yıl → '2025'."""
    return str(year)


def _db():
    return create_client(SUPABASE_URL, SUPABASE_KEY)


# ── Token helpers ──────────────────────────────────────────────────────────────

def _get_platform_token(user_id: str, platform: str) -> dict:
    db = _db()
    resp = (
        db.table("platform_connections")
        .select("access_token, music_user_token, refresh_token, is_active, subscription_active")
        .eq("user_id", user_id)
        .eq("platform", platform)
        .single()
        .execute()
    )
    return resp.data or {}


def _decrypt_token(ciphertext: str) -> str:
    """Decrypt AES-256-GCM token (mirrors TS token-cipher.ts)."""
    from app.services.token_cipher import decrypt
    return decrypt(ciphertext)


# ── Platform playlist creators ────────────────────────────────────────────────

async def _create_spotify_playlist(
    user_id: str,
    name: str,
    track_ids: list[str],
    cover_path: Optional[Path] = None,
) -> Optional[str]:
    """Create Spotify playlist, add tracks, follow (kütüphane), kapak yükle.

    Returns playlist_id or None.

    ── 2026-07-25 (Efendim canlıda gördü, engine.ts ile paralel düzeltme) ──
    · FOLLOW: /me/playlists POST playlist'i OLUŞTURUR ama kullanıcının
      KÜTÜPHANESİNE eklemez — ayrıca PUT .../followers gerekir, yoksa
      "Kitaplığım"da görünmez. İkincil: başarısız olsa da playlist durur.
    · KAPAK: varsayılan aylık/yıllık kapak PUT .../images ile yüklenir.
      `ugc-image-upload` scope'u ister (0 kullanıcı yeniden bağlanınca gelir);
      yoksa 403 → yalnız loglanır, playlist yine tam.
    """
    tokens = _get_platform_token(user_id, "spotify")
    if not tokens.get("is_active") or not tokens.get("access_token"):
        logger.warning("Spotify not connected for user %s", user_id)
        return None
    access_token = _decrypt_token(tokens["access_token"])

    async with httpx.AsyncClient() as client:
        # /me çağrısı bağlantıyı erken doğrular (403/401 burada yakalanır) —
        # allowlist dışı kullanıcıda create'e boşuna gitmeyiz.
        me_resp = await client.get(
            "https://api.spotify.com/v1/me",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if me_resp.status_code != 200:
            logger.error("Spotify /me failed: %s", me_resp.status_code)
            return None

        # B13 (2026-07-10): Spotify Şub-2026'da POST /users/{id}/playlists ucunu
        # KALDIRDI (canlı test → 403). Yeni uç: POST /me/playlists. TS tarafı
        # (engine.ts) 2026-07-09'da geçmişti; Python unutulmuştu.
        # ⚠ ORTAK NOT: Spotify uçları iki dilde AYRI yaşıyor. Uç değişince
        # HEM engine.ts HEM burayı güncelle. Aynı hatayı ikinci kez yeme.
        create_resp = await client.post(
            "https://api.spotify.com/v1/me/playlists",
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
            json={"name": name, "public": False, "description": "Auto-generated by Rosso"},
        )
        if create_resp.status_code not in (200, 201):
            logger.error("Spotify create playlist failed: %s", create_resp.status_code)
            return None
        playlist_id = create_resp.json()["id"]

        # Add tracks in batches of 100 (Spotify limit)
        for i in range(0, len(track_ids), 100):
            batch = track_ids[i : i + 100]
            uris = [f"spotify:track:{tid}" for tid in batch]
            await client.post(
                f"https://api.spotify.com/v1/playlists/{playlist_id}/items",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"uris": uris},
            )

        # FOLLOW — kütüphaneye ekle (ikincil, hata playlist'i düşürmez).
        try:
            follow_resp = await client.put(
                f"https://api.spotify.com/v1/playlists/{playlist_id}/followers",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"public": False},
            )
            if follow_resp.status_code not in (200, 204):
                logger.warning(
                    "Spotify follow failed (%s) — playlist %s kütüphanede görünmeyebilir",
                    follow_resp.status_code, playlist_id,
                )
        except Exception as exc:  # noqa: BLE001
            logger.warning("Spotify follow exception %s: %s", playlist_id, exc)

        # KAPAK — varsayılan kapak (ikincil, ugc-image-upload scope ister).
        if cover_path is not None:
            try:
                b64 = base64.b64encode(cover_path.read_bytes()).decode("ascii")
                img_resp = await client.put(
                    f"https://api.spotify.com/v1/playlists/{playlist_id}/images",
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "image/jpeg",
                    },
                    content=b64,
                )
                if img_resp.status_code not in (200, 202):
                    logger.warning(
                        "Spotify kapak yüklenemedi (%s) playlist %s — scope eksik olabilir",
                        img_resp.status_code, playlist_id,
                    )
            except Exception as exc:  # noqa: BLE001
                logger.warning("Spotify kapak exception %s: %s", playlist_id, exc)

    logger.info("Spotify playlist created: %s (%d tracks)", playlist_id, len(track_ids))
    return playlist_id


async def _create_apple_playlist(
    user_id: str,
    name: str,
    track_ids: list[str],
) -> Optional[str]:
    """Create Apple Music playlist (NEW list each month — no sync). Returns playlist_id or None."""
    tokens = _get_platform_token(user_id, "apple_music")
    if not tokens.get("is_active") or not tokens.get("music_user_token"):
        logger.warning("Apple Music not connected for user %s", user_id)
        return None
    if not tokens.get("subscription_active"):
        logger.warning("Apple Music no subscription for user %s", user_id)
        return None

    music_user_token = _decrypt_token(tokens["music_user_token"])

    # Get Apple developer token via worker endpoint
    async with httpx.AsyncClient() as client:
        dev_token_resp = await client.get(f"{WORKER_URL}/apple-music/token")
        if dev_token_resp.status_code != 200:
            logger.error("Failed to get Apple developer token")
            return None
        developer_token = dev_token_resp.json().get("token", "")

        # Create playlist
        create_resp = await client.post(
            "https://api.music.apple.com/v1/me/library/playlists",
            headers={
                "Authorization": f"Bearer {developer_token}",
                "Music-User-Token": music_user_token,
                "Content-Type": "application/json",
            },
            json={"attributes": {"name": name}},
        )
        if create_resp.status_code not in (200, 201):
            logger.error("Apple create playlist failed: %s", create_resp.status_code)
            return None
        playlist_data = create_resp.json().get("data", [])
        if not playlist_data:
            return None
        playlist_id = playlist_data[0]["id"]

        # Add tracks in batches of 100
        for i in range(0, len(track_ids), 100):
            batch = track_ids[i : i + 100]
            tracks_payload = [{"id": tid, "type": "songs"} for tid in batch]
            await client.post(
                f"https://api.music.apple.com/v1/me/library/playlists/{playlist_id}/tracks",
                headers={
                    "Authorization": f"Bearer {developer_token}",
                    "Music-User-Token": music_user_token,
                    "Content-Type": "application/json",
                },
                json={"data": tracks_payload},
            )

    logger.info("Apple playlist created: %s (%d tracks)", playlist_id, len(track_ids))
    return playlist_id


async def _create_yt_playlist(
    user_id: str,
    name: str,
    video_ids: list[str],
) -> Optional[str]:
    """Create YT Music playlist via worker service. Uses throttle + 429 backoff."""
    tokens = _get_platform_token(user_id, "yt_music")
    if not tokens.get("is_active") or not tokens.get("refresh_token"):
        logger.warning("YT Music not connected for user %s", user_id)
        return None

    import json as _json
    oauth_token = _json.loads(_decrypt_token(tokens["refresh_token"]))

    async with httpx.AsyncClient(timeout=30.0) as client:
        # Create playlist
        throttle_sleep()
        create_resp = await client.post(
            f"{WORKER_URL}/yt-music/create-playlist",
            json={"oauth_token": oauth_token, "name": name, "privacy": "PRIVATE"},
        )
        if not create_resp.is_success:
            if create_resp.status_code == 429:
                backoff_sleep(1)
            logger.error("YT create playlist failed: %s", create_resp.status_code)
            return None
        result = create_resp.json()
        if not result.get("available"):
            logger.warning("YT worker unavailable")
            return None
        playlist_id = result.get("data", {}).get("playlistId")
        if not playlist_id:
            return None

        # Add tracks
        throttle_sleep()
        add_resp = await client.post(
            f"{WORKER_URL}/yt-music/add-playlist-items",
            json={
                "oauth_token": oauth_token,
                "playlist_id": playlist_id,
                "video_ids": video_ids,
            },
        )
        if add_resp.status_code == 429:
            backoff_sleep(1)
            # retry once
            add_resp = await client.post(
                f"{WORKER_URL}/yt-music/add-playlist-items",
                json={
                    "oauth_token": oauth_token,
                    "playlist_id": playlist_id,
                    "video_ids": video_ids,
                },
            )

    logger.info("YT playlist created: %s (%d tracks)", playlist_id, len(video_ids))
    return playlist_id


# ── Track ID resolution ────────────────────────────────────────────────────────

def _resolve_track_ids(tracks: list[RuleTrack], platform: str) -> list[str]:
    """
    Look up platform-specific IDs for resolved tracks from the tracks table.
    Returns list of platform IDs (may be shorter than input if not all matched).
    """
    if not tracks:
        return []
    db = _db()
    track_ids = [t.track_id for t in tracks if t.track_id]
    if not track_ids:
        return []

    id_col = {
        "spotify": "spotify_id",
        "apple_music": "apple_id",
        "yt_music": "yt_video_id",
    }.get(platform)
    if not id_col:
        return []

    resp = (
        db.table("tracks")
        .select(f"id, {id_col}")
        .in_("id", track_ids)
        .execute()
    )
    rows = resp.data or []
    result = [row[id_col] for row in rows if row.get(id_col)]
    return result


# ── Platform push (bir kural için ortak) ────────────────────────────────────────

async def _push_rule_to_platforms(
    db,
    *,
    rule_id: str,
    user_id: str,
    playlist_name: str,
    tracks: list[RuleTrack],
    target_platforms: list[str],
    cover_path: Optional[Path] = None,
) -> int:
    """Bir kuralın track listesini her platforma bağımsız yazar. Başarılı platform
    sayısını döner. Bir platformun hatası diğerlerini durdurmaz (izolasyon).

    `cover_path`: varsayılan playlist kapağı (yalnız Spotify'da yükleniyor;
    Apple/YT kapak yükleme ayrı iş, şimdilik kapsam dışı)."""
    ok = 0
    for platform in target_platforms:
        platform_ids = _resolve_track_ids(tracks, platform)
        playlist_id: Optional[str] = None
        status = "failed"
        error_msg: Optional[str] = None

        try:
            if platform == "spotify":
                playlist_id = await _create_spotify_playlist(
                    user_id, playlist_name, platform_ids, cover_path=cover_path
                )
            elif platform == "apple_music":
                playlist_id = await _create_apple_playlist(user_id, playlist_name, platform_ids)
            elif platform == "yt_music":
                playlist_id = await _create_yt_playlist(user_id, playlist_name, platform_ids)

            if playlist_id:
                status = "completed" if len(platform_ids) == len(tracks) else "partial"
                ok += 1
            else:
                status = "failed"
        except Exception as exc:
            logger.error("Platform %s failed for rule %s: %s", platform, rule_id, exc)
            error_msg = str(exc)
            status = "failed"

        db.table("auto_playlist_runs").insert({
            "rule_id": rule_id,
            "generated_playlist_id": playlist_id,
            "platform": platform,
            "status": status,
            "track_count": len(platform_ids) if playlist_id else 0,
            "error_message": error_msg,
        }).execute()

    return ok


# ── Main job ───────────────────────────────────────────────────────────────────

async def run_auto_playlist_job() -> dict:
    """
    Process all active auto_playlist_rules (opt-in: enabled=true) for all users.

    - top_month: her ay çalışır → bir önceki ayın top listesi ("Mayıs - 2026")
    - top_year:  yalnız OCAK'ta çalışır → bir önceki yılın top listesi ("2025")
      (cron her ay çalışsa da yıllık her ay üretilmemeli)

    Her platform HER ZAMAN yeni liste alır (apple-critical §3). İzole hata yönetimi.
    Dönüş: {outcome, rules_processed, playlists_ok, errors} — cron run_log'a yazar.
    """
    db = _db()
    now = datetime.now(timezone.utc)
    year, month = _previous_month()
    prev_year = now.year - 1
    is_january = (now.month == 1)
    logger.info(
        "Auto-playlist job: month=%s %d, yearly=%s",
        MONTH_NAMES[month], year, ("yes(%d)" % prev_year) if is_january else "no",
    )

    rules_resp = (
        db.table("auto_playlist_rules")
        .select("id, user_id, rule_type, track_count, target_platforms, name_format, enabled")
        .eq("enabled", True)
        .in_("rule_type", ["top_month", "top_year"])
        .execute()
    )
    rules = rules_resp.data or []
    logger.info("Found %d active rules", len(rules))

    processed = 0
    playlists_ok = 0
    errors = 0

    for rule in rules:
        rule_id = rule["id"]
        user_id = rule["user_id"]
        n = rule["track_count"]
        rule_type = rule.get("rule_type", "top_month")
        target_platforms: list[str] = rule.get("target_platforms") or []

        if not target_platforms:
            logger.info("Rule %s has no target platforms, skipping", rule_id)
            continue

        # Yıllık kural yalnız Ocak'ta çalışır
        if rule_type == "top_year" and not is_january:
            continue

        try:
            if rule_type == "top_year":
                tracks = top_year(user_id, prev_year, n=n)
                playlist_name = _year_playlist_name(prev_year)
                cover_path = _cover_path_for("top_year", month)
            else:
                tracks = top_month(user_id, year, month, n=n)
                playlist_name = _month_playlist_name(year, month)
                cover_path = _cover_path_for("top_month", month)
        except Exception as exc:
            logger.error("Rule engine failed for rule %s: %s", rule_id, exc)
            errors += 1
            continue

        if not tracks:
            logger.info("No tracks for rule %s (user %s)", rule_id, user_id)
            continue

        logger.info(
            "Rule %s (%s): '%s' — %d tracks → %s",
            rule_id, rule_type, playlist_name, len(tracks), target_platforms,
        )

        try:
            playlists_ok += await _push_rule_to_platforms(
                db, rule_id=rule_id, user_id=user_id, playlist_name=playlist_name,
                tracks=tracks, target_platforms=target_platforms, cover_path=cover_path,
            )
            processed += 1
        except Exception as exc:  # noqa: BLE001
            logger.error("Rule %s push failed: %s", rule_id, exc)
            errors += 1

        db.table("auto_playlist_rules").update(
            {"last_run_at": now.isoformat()}
        ).eq("id", rule_id).execute()

    outcome = "success" if errors == 0 else ("partial" if processed > 0 else "error")
    logger.info("Auto-playlist job complete: processed=%d ok=%d errors=%d", processed, playlists_ok, errors)
    return {
        "outcome": outcome,
        "rules_processed": processed,
        "playlists_ok": playlists_ok,
        "errors": errors,
    }
