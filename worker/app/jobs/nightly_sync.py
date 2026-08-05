"""
Nightly library sync job.

Triggered by pgmq message (pg_cron sends it every night at 02:00).
Processes all active sync_rules within the per-user limit.

Spotify-only (2026-07-28: YT Music + Apple Music kaldırıldı, plan 07):
- Spotify: snapshot_id no-op if unchanged; /playlists/{id}/items (Feb 2026).
- One rule failing doesn't affect others (isolation).
"""
import asyncio
import logging
import os
from datetime import datetime, timezone

import httpx
from supabase import create_client

from app.services import cooldown
from app.services.token_cipher import decrypt_token
from app.sync.diff import compute_playlist_diff, TrackRef
from app.sync.strategy import apply_spotify_diff, SyncResult

logger = logging.getLogger(__name__)

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
WORKER_URL = os.environ.get("WORKER_URL", "http://localhost:8000")
MAX_ACTIVE_RULES_PER_USER = 10


def _get_supabase():
    return create_client(SUPABASE_URL, SUPABASE_KEY)


async def _get_platform_tracks(
    platform: str,
    platform_playlist_id: str,
    user_conn: dict,
    crypto_key: str,
) -> list[TrackRef]:
    """Fetch current tracks from the target platform (fresh snapshot)."""
    if platform == "spotify":
        token = decrypt_token(user_conn.get("access_token", ""), crypto_key)
        async with httpx.AsyncClient(timeout=30) as client:
            tracks: list[TrackRef] = []
            url = f"https://api.spotify.com/v1/playlists/{platform_playlist_id}/items"
            params = {"limit": 100, "fields": "items(track(id,name,artists,external_ids)),next"}
            while url:
                r = await client.get(url, headers={"Authorization": f"Bearer {token}"}, params=params)
                if not r.is_success:
                    break
                data = r.json()
                for item in data.get("items", []):
                    t = item.get("track")
                    if not t:
                        continue
                    isrc = t.get("external_ids", {}).get("isrc")
                    artists = [a["name"] for a in t.get("artists", [])]
                    tracks.append(TrackRef(
                        isrc=isrc,
                        platform_id=t["id"],
                        title=t.get("name", ""),
                        artist=", ".join(artists),
                    ))
                url = data.get("next")
                params = {}  # next URL includes all params
            return tracks

    return []


async def run_nightly_sync():
    """Main entry point — processes all enabled sync rules."""
    from app.db import get_client
    from app.services import api_gate

    # ── Merkezî geçit (plan 08 / 2026-08-05) ────────────────────────────────
    # ⚠ ESKİDEN ayrı bir havuz kullanıyordu (`"nightly_sync"`) ve Spotify'ın
    # gerçek cezasından habersizdi: catalog uçları 429 alırken bu havuz "temiz"
    # görünüyor, senkron istek atmaya devam ediyordu.
    #
    # Öncelik LOW: gece senkronu kullanıcının o an baktığı bir şey değil,
    # ertesi gün de çalışabilir. Bütçe azaldığında ilk duran bu olmalı.
    #
    # `count=20`: senkron turu playlist başına birkaç istek atar. Bütçe baştan
    # ayrılır ki tur ortasında kota bitip yarım senkron kalmasın.
    _gate_client = get_client()
    gate = api_gate.check(
        _gate_client, api_gate.SCOPE_USER, count=20, priority=api_gate.PRIORITY_LOW
    )
    if not gate.allowed:
        logger.warning(
            "Nightly sync: geçit kapalı (%s) — tur atlandı, kota üst katlara saklandı",
            gate.reason,
        )
        return {"outcome": "blocked" if gate.reason == "blocked" else "skipped",
                "gate_reason": gate.reason}

    db = _get_supabase()
    crypto_key = os.environ.get("TOKEN_ENCRYPTION_KEY", "")

    # Fetch all enabled sync rules with playlist info
    resp = db.table("sync_rules").select(
        "id, user_id, playlist_id, target_platforms, conflict_policy, "
        "playlists(name, platform, platform_id, snapshot_id)"
    ).eq("enabled", True).execute()

    rules = resp.data or []
    logger.info("Nightly sync: %d active rules", len(rules))

    # Group by user, enforce per-user limit
    rules_by_user: dict[str, list[dict]] = {}
    for rule in rules:
        uid = rule["user_id"]
        rules_by_user.setdefault(uid, []).append(rule)

    # S3: hedef-platform bazlı sonuç sayaçları — sync_runs'a yazılan durum job
    # outcome'ına da yansısın; pipeline_runs'taki koşulsuz 'success' yalanı bitsin.
    targets_ok = 0
    targets_failed = 0

    for user_id, user_rules in rules_by_user.items():
        if len(user_rules) > MAX_ACTIVE_RULES_PER_USER:
            logger.warning(
                "User %s has %d rules (limit %d) — processing first %d only",
                user_id, len(user_rules), MAX_ACTIVE_RULES_PER_USER, MAX_ACTIVE_RULES_PER_USER,
            )
            user_rules = user_rules[:MAX_ACTIVE_RULES_PER_USER]

        # Fetch platform connections for this user once
        conn_resp = db.table("platform_connections").select(
            "platform, access_token, refresh_token, music_user_token, subscription_active"
        ).eq("user_id", user_id).eq("is_active", True).execute()
        conns = {c["platform"]: c for c in (conn_resp.data or [])}

        for rule in user_rules:
            playlist_info = rule.get("playlists") or {}
            source_platform = playlist_info.get("platform")
            source_platform_id = playlist_info.get("platform_id")
            snapshot_id = playlist_info.get("snapshot_id")
            rule_id = rule["id"]

            if not source_platform or not source_platform_id:
                logger.warning("Rule %s: missing playlist platform_id — skip", rule_id)
                continue

            source_conn = conns.get(source_platform)
            if not source_conn:
                logger.warning("Rule %s: source platform %s not connected", rule_id, source_platform)
                continue

            # Fetch source tracks once
            try:
                source_tracks = await _get_platform_tracks(
                    source_platform, source_platform_id, source_conn, crypto_key
                )
            except Exception as exc:
                logger.error("Rule %s: failed to fetch source tracks: %s", rule_id, exc)
                continue

            for target_platform in (rule.get("target_platforms") or []):
                target_conn = conns.get(target_platform)
                if not target_conn:
                    logger.warning("Rule %s: target %s not connected — skip", rule_id, target_platform)
                    continue

                # 2026-07-28 (plan 07): yalnız Spotify hedefi desteklenir.
                if target_platform != "spotify":
                    logger.warning("Rule %s: desteklenmeyen hedef %s — skip", rule_id, target_platform)
                    continue

                # Create sync_runs record
                run_resp = db.table("sync_runs").insert({
                    "rule_id": rule_id,
                    "status": "running",
                }).execute()
                run_id = (run_resp.data or [{}])[0].get("id")

                result = SyncResult()
                final_status = "completed"

                try:
                    # Fetch fresh target snapshot (yt-critical §5)
                    target_platform_id = source_platform_id  # same playlist, different platform
                    target_tracks = await _get_platform_tracks(
                        target_platform, target_platform_id, target_conn, crypto_key
                    )

                    conflict_policy = rule.get("conflict_policy", "source_wins")
                    diff = compute_playlist_diff(
                        source=source_tracks,
                        target=target_tracks,
                        conflict_policy=conflict_policy,
                        target_platform=target_platform,
                    )

                    token = _decrypt(target_conn.get("access_token", ""), crypto_key)
                    if not token:
                        raise ValueError("spotify access_token çözülemedi (şifreleme/anahtar hatası)")
                    result = await apply_spotify_diff(
                        diff, target_platform_id, token, snapshot_id
                    )

                    if result.errors > 0:
                        final_status = "partial"

                except ValueError as ve:
                    logger.error("Rule %s %s→%s config error: %s", rule_id, source_platform, target_platform, ve)
                    result.errors += 1
                    final_status = "failed"
                except Exception as exc:
                    logger.error("Rule %s %s→%s unexpected error: %s", rule_id, source_platform, target_platform, exc)
                    result.errors += 1
                    final_status = "partial"

                # Update sync_runs
                if run_id:
                    db.table("sync_runs").update({
                        "status": final_status,
                        "added": result.added,
                        "removed": result.removed,
                        "skipped_removals": result.skipped_removals,
                        "errors": result.errors,
                    }).eq("id", run_id).execute()

                # S3: hedef sonucu job sayacına yansıt
                if final_status == "completed":
                    targets_ok += 1
                else:
                    targets_failed += 1

            # Update last_synced_at on the rule
            db.table("sync_rules").update({
                "last_synced_at": datetime.now(timezone.utc).isoformat(),
            }).eq("id", rule_id).execute()

    # S3 (history runner deseni): tüm hedefler patladıysa 'error', kısmı 'partial'.
    if targets_failed > 0 and targets_ok == 0:
        outcome = "error"
    elif targets_failed > 0:
        outcome = "partial"
    else:
        outcome = "success"

    logger.info("Nightly sync complete: ok=%d failed=%d", targets_ok, targets_failed)
    return {"outcome": outcome, "targets_ok": targets_ok, "targets_failed": targets_failed}


def _decrypt(ciphertext: str, key: str) -> str:
    """Token'ı çözer; çözemezse BOŞ döner — ciphertext'i ASLA düz metin gibi geçmez.

    2026-07-20: Bu sarmalayıcı `except: return ciphertext` yapıyordu ve
    `decrypt_token`'ın bilinçli RAISE davranışını (bkz. token_cipher.py
    docstring, Fable 5 #1) sessizce geri alıyordu — çözülemeyen blob
    `Bearer <blob>` olarak upstream'e gidiyor, 401 sessizce yutuluyordu.
    Kapatılmış bir bug bu sarmalayıcı yüzünden canlıydı.

    Artık: hata loglanır ve BOŞ string döner. Çağıran taraf boş token'ı
    zaten "bağlantı yok" olarak ele alıyor → sessiz veri kaybı yerine
    görünür atlama.
    """
    if not ciphertext or not key:
        return ciphertext or ""
    try:
        from app.services.token_cipher import decrypt_token
        return decrypt_token(ciphertext, key)
    except Exception:  # noqa: BLE001
        logger.warning(
            "Token çözme başarısız — bağlantı atlanıyor (ciphertext düz metin "
            "olarak GÖNDERİLMEDİ)",
            exc_info=True,
        )
        return ""
