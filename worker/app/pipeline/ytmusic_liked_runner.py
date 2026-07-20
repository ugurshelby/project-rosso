"""YT Music beğenilen video/şarkı sync — resmi API, liked_songs_events'e yazar.

Şema notu (2026-07-03, canlı keşif): plandaki orijinal varsayım
(title/artist_name/external_id alanları) yanlıştı — gerçek liked_songs_events
tablosu (migration 0005) tamamen Spotify'a özel tasarlanmıştı (spotify_uri
NOT NULL). Migration 0022 ile platform-agnostik hale getirildi: spotify_uri
nullable oldu, platform + external_id sütunları eklendi (play_events'in
zaten kullandığı platform-agnostik desenle tutarlı). Mevcut Spotify
parser'ları (account_data_parser.py, technical_log_parser.py) hâlâ
spotify_uri'yi doldurmaya devam eder, davranışları değişmedi.
"""
from __future__ import annotations

import logging
from typing import Any

from app.services.logger import log_event
from app.services.youtube_token import get_valid_youtube_token
from app.services.ytmusic_liked import fetch_liked_videos

logger = logging.getLogger("rosso.worker.ytmusic_liked_runner")


def run_one_ytmusic_liked_sync(client: Any, http: Any, crypto_key: str = "") -> dict[str, Any]:
    """Tüm aktif YT Music bağlantıları için beğenilen video sync."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token")
        .eq("platform", "yt_music")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "events_written": 0}

    events_written = 0
    errors = 0
    # Sebep pipeline_runs.error'a taşınsın diye toplanır (bkz. cron dosyası).
    error_reasons: list[str] = []
    for conn in connections:
        user_id = conn["user_id"]
        token = get_valid_youtube_token(client, user_id, crypto_key, http)
        if not token:
            # B11: token yenilenemedi = gerçek arıza (revoke/refresh hatası), "yeni
            # veri yok" DEĞİL. Sessizce atlayıp success deme — errors say.
            logger.warning("YT Music token alınamadı (liked): user=%s — atlanıyor", user_id)
            log_event(operation="ytmusic_liked", severity="error",
                      user_id=user_id, platform="yt_music", error_code="token_refresh_failed",
                      error_message="YT Music token yenilenemedi — kullanıcı bu turda atlandı")
            error_reasons.append("YT Music token yenilenemedi (yeniden yetkilendirme gerekli)")
            errors += 1
            continue

        try:
            videos = fetch_liked_videos(token, http)
        except Exception as exc:  # noqa: BLE001
            reason = str(exc)[:300]
            logger.warning("YT Music liked videos fetch başarısız: user=%s error=%s", user_id, reason)
            error_reasons.append(reason)
            errors += 1
            continue

        for video in videos:
            try:
                client.table("liked_songs_events").upsert({
                    "user_id": user_id,
                    "platform": "yt_music",
                    "external_id": video["video_id"],
                    "event_type": "liked",
                    "occurred_at": video.get("published_at"),
                }, on_conflict="user_id,platform,external_id,event_type").execute()
                events_written += 1
            except Exception:  # noqa: BLE001
                logger.warning("liked_songs_events yazılamadı: user=%s video=%s", user_id, video.get("video_id"))

    # B11 (ytmusic_history_runner ile aynı desen): gerçek arıza sağlıklı
    # raporlanmasın. Tüm bağlantılar patladıysa 'error', kısmı patladıysa 'partial'.
    # events_written=0 + success artık yalnızca "yeni beğeni yok" demek.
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
        result["error_reason"] = " | ".join(error_reasons[:3])
    return result
