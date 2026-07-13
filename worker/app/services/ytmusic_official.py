"""YouTube Data API v3 (resmi) tabanlı playlist yazma servisi.

`ytmusicapi`'nin OAuth ile yaptığı yazma çağrıları (create_playlist,
add_playlist_items) resmi olmayan bir iç API (music.youtube.com/youtubei/v1/...)
kullanıyor ve bu artık Google tarafında kırık (canlı keşif, 2026-07-04 — GitHub
sigma67/ytmusicapi #676/#682/#921, kütüphane topluluğunda da çözülmemiş).

Bu modül aynı işlevleri resmi `googleapis.com/youtube/v3/*` uçlarıyla sağlar.
search.list günlük 100 çağrı/proje sınırına tabi (bkz. yt_search_quota.py) —
her arama öncesi kota kontrol edilir, aşılmışsa YtQuotaExceededError fırlatılır.

Karar özeti: docs/superpowers/plans/2026-07-04-yt-music-official-api-soru-seti.md
"""
from __future__ import annotations

import logging
import re
import time
from typing import Any

import requests

from app.services.yt_search_quota import increment_and_check, is_quota_exceeded

logger = logging.getLogger("rosso.worker.ytmusic_official")

_API_BASE = "https://www.googleapis.com/youtube/v3"
_SANITIZE_RE = re.compile(r"[<>]")

# Google'ın kendi tarafındaki GEÇİCİ hatalar (kota/veri sorunu DEĞİL — "tekrar
# dene" anlamına gelir). Canlı kanıt (2026-07-13, Efendim'in taşıma testi):
# HTTP 409, reason=SERVICE_UNAVAILABLE, status=ABORTED, "The operation was
# aborted." — kod bunu bilmediği bir hata sanıp tüm taşımayı durdurmuştu.
_TRANSIENT_REASONS = {"SERVICE_UNAVAILABLE", "backendError", "internalError"}
_RETRY_DELAYS_S = (1.0, 2.0)  # 2 deneme daha (toplam 3), üstel değil sabit —
# YouTube'un geçici tıkanıklığı genelde saniyeler içinde geçer.


class YtQuotaExceededError(Exception):
    """Günlük search.list kota sınırı (100/gün, proje geneli) aşıldı."""


class YtMaxPlaylistsError(Exception):
    """Kanalın açabileceği maksimum playlist sayısına ulaşıldı."""


class YtPlaylistFullError(Exception):
    """Hedef playlist YouTube'un izin verdiği maksimum video sayısına ulaştı."""


def _sanitize(text: str) -> str:
    """Playlist başlığı/açıklamasından < > karakterlerini temizler.

    Resmi playlists kaynağı için belgelenmemiş ama channelSections gibi diğer
    kaynaklarda kesin yasak — güvenli varsayım (NotebookLM karar özeti).
    """
    return _SANITIZE_RE.sub("", text)


def _error_reason(resp: requests.Response) -> str | None:
    try:
        errors = resp.json().get("error", {}).get("errors", [])
        return errors[0].get("reason") if errors else None
    except Exception:  # noqa: BLE001
        return None


def _error_status(resp: requests.Response) -> str | None:
    """Üst seviye error.status (ör. 'ABORTED') — errors[].reason'dan AYRI alan."""
    try:
        return resp.json().get("error", {}).get("status")
    except Exception:  # noqa: BLE001
        return None


def _log_failure(op: str, resp: requests.Response, reason: str | None, status: str | None) -> None:
    """Hata detayını KALICI logla — daha önce bu hiç yapılmıyordu, RuntimeError
    mesajına gömülüp uvicorn'un susturulmuş (--log-level warning --no-access-log)
    stdout'unda kayboluyordu. Bir sonraki 500'de artık kör kalmayız."""
    logger.error(
        "yt_official_failure",
        extra={
            "op": op,
            "http_status": resp.status_code,
            "reason": reason,
            "error_status": status,
            "body": resp.text[:500],
        },
    )


def search_video_official(
    client: Any,
    access_token: str,
    title: str,
    artist: str,
) -> dict[str, Any] | None:
    """Şarkı için en iyi YouTube video eşleşmesini arar (search.list, 1 kota birimi).

    Kota aşılmışsa arama yapılmadan YtQuotaExceededError fırlatılır.
    """
    used = increment_and_check(client)
    if is_quota_exceeded(used):
        raise YtQuotaExceededError(f"Günlük YouTube arama kotası doldu ({used}/100)")

    resp = requests.get(
        f"{_API_BASE}/search",
        params={
            "part": "snippet",
            "q": f"{title} {artist}",
            "type": "video",
            "videoCategoryId": "10",
            "maxResults": 5,
        },
        headers={"Authorization": f"Bearer {access_token}"},
    )
    if not resp.ok:
        return None

    items = resp.json().get("items", [])
    if not items:
        return None

    best = items[0]
    return {
        "video_id": best["id"]["videoId"],
        "title": best["snippet"]["title"],
        "channel_title": best["snippet"]["channelTitle"],
    }


def create_playlist_official(access_token: str, title: str, description: str = "") -> str:
    """Resmi playlists.insert ile PRIVATE playlist oluşturur (50 kota birimi)."""
    resp = requests.post(
        f"{_API_BASE}/playlists",
        params={"part": "snippet,status"},
        headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
        json={
            "snippet": {"title": _sanitize(title), "description": _sanitize(description)},
            "status": {"privacyStatus": "private"},
        },
    )
    if not resp.ok:
        reason = _error_reason(resp)
        if reason == "maxPlaylistExceeded":
            raise YtMaxPlaylistsError("Kanalın maksimum playlist sayısına ulaşıldı")
        _log_failure("create_playlist", resp, reason, _error_status(resp))
        raise RuntimeError(f"Playlist oluşturma başarısız: HTTP {resp.status_code} — {resp.text[:300]}")

    return resp.json()["id"]


def add_playlist_item_official(access_token: str, playlist_id: str, video_id: str) -> str:
    """Playliste tek bir video ekler (playlistItems.insert, 50 kota birimi).

    position GÖNDERİLMEZ — manuel sıralama olmayan listede manualSortRequired
    hatası verir; track'ler sıralı çağrılarla Spotify sırasını doğal korur.

    Döner: "added" | "duplicate_skipped" | "not_found"
    Fırlatır: YtPlaylistFullError (playlist dolu — işlemi durdur)

    GEÇİCİ Google hataları (SERVICE_UNAVAILABLE/ABORTED vb.) kısa bir bekleme
    ile yeniden denenir — canlı kanıt (2026-07-13): tek denemede pes edip tüm
    taşımayı (kalan 19 şarkı) sessizce terk etmişti, oysa bu "tekrar dene"
    anlamına gelen geçici bir Google-taraflı tıkanıklıktı, kalıcı hata değildi.
    """
    last_resp: requests.Response | None = None
    for attempt, delay in enumerate((0.0, *_RETRY_DELAYS_S), start=1):
        if delay:
            time.sleep(delay)

        resp = requests.post(
            f"{_API_BASE}/playlistItems",
            params={"part": "snippet"},
            headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
            json={
                "snippet": {
                    "playlistId": playlist_id,
                    "resourceId": {"kind": "youtube#video", "videoId": video_id},
                }
            },
        )
        if resp.ok:
            return "added"

        reason = _error_reason(resp)
        status = _error_status(resp)
        if reason == "videoAlreadyInPlaylist":
            return "duplicate_skipped"
        if reason == "videoNotFound":
            return "not_found"
        if reason == "playlistContainsMaximumNumberOfVideos":
            raise YtPlaylistFullError("Playlist maksimum video sayısına ulaştı")

        last_resp = resp
        is_transient = reason in _TRANSIENT_REASONS or status in _TRANSIENT_REASONS
        if is_transient and attempt <= len(_RETRY_DELAYS_S):
            logger.warning(
                "yt_official_retry",
                extra={"op": "add_playlist_item", "attempt": attempt, "reason": reason, "error_status": status},
            )
            continue
        break

    assert last_resp is not None
    _log_failure("add_playlist_item", last_resp, _error_reason(last_resp), _error_status(last_resp))
    raise RuntimeError(f"Playlist'e ekleme başarısız: HTTP {last_resp.status_code} — {last_resp.text[:300]}")
