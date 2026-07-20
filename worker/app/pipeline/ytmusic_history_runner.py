"""YT Music dinleme geçmişi sync — Aşama 2, ytmusicapi okuma, mutlaka throttle'lı.

NotebookLM uyarısı: sadece okuma düşük risk ama yine de throttle zorunlu —
paralel/agresif istek asla atılmaz.

played_at netleştirmesi (canlı keşif, 2026-07-03 — resmi ytmusicapi kaynak
kodu incelendi): get_history()'nin "played" alanı gerçek bir saat/timestamp
DEĞİL — YT Music geçmiş ekranındaki kaba tarih grubu başlığı ("Today",
"Yesterday" gibi, musicShelfRenderer başlığından geliyor). Kesin saat bilgisi
yok. Fable 5'in önerdiği çözüm: günlük 12:00 UTC sabit çapa kullan (dürüstçe
"gün biliniyor, saat bilinmiyor" kabul edilir) — track başına günde en fazla
1 play_events satırı yazılır (play_events_dedup_idx zaten (user_id,
played_at, track_id) üzerinde UNIQUE, aynı çapaya denk gelen tekrar
"dinleme" otomatik üzerine yazılır, mükerrer satır oluşmaz).
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from app.matching.matcher import match_track
from app.matching.repo import SupabaseTrackRepo
from app.services.logger import log_event
from app.services.token_cipher import decrypt_token
from app.services.yt_throttle import throttle_sleep

logger = logging.getLogger("rosso.worker.ytmusic_history_runner")


def _daily_anchor() -> str:
    """Bugünün tarihini 12:00 UTC'ye sabitler — played_at için dürüst çapa."""
    now = datetime.now(timezone.utc)
    return now.replace(hour=12, minute=0, second=0, microsecond=0).isoformat()


def _expires_in_seconds(token_expires: str | None) -> int:
    """DB'deki mutlak token_expires'ı ytmusicapi'nin beklediği 'kaç saniye
    kaldı' formatına çevirir (RefreshingToken.is_expiring: expires_in < 60)."""
    if not token_expires:
        return 0
    try:
        expires_at = datetime.fromisoformat(token_expires.replace("Z", "+00:00"))
        remaining = (expires_at - datetime.now(timezone.utc)).total_seconds()
        return max(0, int(remaining))
    except ValueError:
        return 0


def fetch_history_via_worker(worker_url: str, oauth_token: dict, http: Any) -> list[dict]:
    """Worker'ın kendi /yt/history endpoint'ine POST atar (mevcut TS↔worker deseni)."""
    from app.services.worker_auth import worker_secret_headers
    resp = http.post(
        f"{worker_url}/yt/history",
        json={"oauth_token": oauth_token},
        headers=worker_secret_headers(),
    )
    resp.raise_for_status()
    return resp.json().get("data", [])


def run_one_ytmusic_history_sync(client: Any, worker_url: str, http: Any, crypto_key: str = "") -> dict[str, Any]:
    """Tüm aktif YT Music bağlantıları için history sync (throttle'lı, okuma-only)."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token, refresh_token, token_expires")
        .eq("platform", "yt_music")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "events_written": 0}

    repo = SupabaseTrackRepo(client)
    events_written = 0
    errors = 0
    # Hata sebebi pipeline_runs'a taşınsın diye toplanır. Eskiden yalnız
    # logger.warning'e gidiyordu; panelde "hata" görünüp SEBEBİ boş kalıyordu
    # (Efendim 8 gün boyunca sebepsiz kırmızı gördü, sebebi ancak system_logs'a
    # ayrıca bakınca bulundu).
    error_reasons: list[str] = []
    played_at = _daily_anchor()

    for conn in connections:
        user_id = conn["user_id"]
        oauth_token = {
            "access_token": decrypt_token(conn.get("access_token", ""), crypto_key),
            "refresh_token": decrypt_token(conn.get("refresh_token", ""), crypto_key),
            "expires_in": _expires_in_seconds(conn.get("token_expires")),
        }

        throttle_sleep()
        try:
            items = fetch_history_via_worker(worker_url, oauth_token, http)
        except Exception as exc:  # noqa: BLE001
            reason = str(exc)[:300]
            logger.warning("YT Music history fetch başarısız: user=%s error=%s", user_id, reason)
            log_event(operation="ytmusic_history", severity="error",
                      user_id=user_id, platform="yt_music",
                      error_code="history_fetch_failed", error_message=reason)
            error_reasons.append(reason)
            errors += 1
            continue

        for item in items:
            title = item.get("title", "")
            artists = [a.get("name", "") for a in item.get("artists", []) if isinstance(a, dict)]
            match = match_track({"title": title, "artists": artists}, repo)
            if not match.track_id:
                continue
            try:
                client.table("play_events").upsert({
                    "user_id": user_id,
                    "track_id": match.track_id,
                    "played_at": played_at,
                    "platform": "yt_music",
                    "source": "api_realtime",
                    "ms_played": 0,
                }, on_conflict="user_id,played_at,track_id").execute()
                events_written += 1
            except Exception:  # noqa: BLE001
                logger.warning("play_event yazılamadı (yt_music): user=%s", user_id)

    # Gerçek arıza sağlıklı raporlanmasın (Fable 5 #4): tüm bağlantılar patladıysa
    # 'error', bir kısmı patladıysa 'partial'. events_written=0 + success artık
    # yalnızca "yeni geçmiş yok" anlamına gelir, "her şey başarısız" değil.
    if errors > 0 and events_written == 0:
        outcome = "error"
    elif errors > 0:
        outcome = "partial"
    else:
        outcome = "success"

    result: dict[str, Any] = {
        "outcome": outcome,
        "events_written": events_written,
        "errors": errors,
    }
    if error_reasons:
        # Cron bunu pipeline_runs.error'a yazar → panelde sebep görünür.
        result["error_reason"] = " | ".join(error_reasons[:3])
    return result
