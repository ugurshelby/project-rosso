"""Resmi YouTube Data API v3 — 'Beğenilen Videolar' (LL playlist), MÜZİKLE SINIRLI.

NotebookLM doğrulaması: YouTube ve YT Music aynı veritabanını paylaşır,
kalp ikonuyla beğenilen şarkı burada da görünür. Sıfır ban riski,
playlistItems.list çağrı başına 1 kota birimi.

⚠ ANCAK (canlı ölçüm, 2026-07-12): `LL` playlist'i **tüm YouTube'u** kapsar,
YT Music'e özel DEĞİLDİR. Efendim'in hesabında beğenilen 1.695 videonun yalnızca
**%8,4'ü müzikti** (143 adet). Kalanı F1 videoları, araba incelemeleri, vlog'lar,
"Maskeleme bandı nedir?" gibi içeriklerdi — ve hepsi `liked_songs_events`'e
**şarkı diye** yazılıp zevk profilini besliyordu.

Bu yüzden `videos.list` ile her videonun `categoryId`'si çekilir ve **yalnızca
`10` (Music)** kabul edilir. Maliyet ucuz: 50 video / 1 kota birimi.

Yan fayda: `videos.list` **silinmiş/erişilemez** videoları hiç döndürmez —
onlar da kendiliğinden elenir (ölçümde 198 adetti).
"""
from __future__ import annotations

import logging
import threading
import time
from typing import Any

logger = logging.getLogger("rosso.worker.ytmusic_liked")

# ── Hız geçidi (project rules §1.6, 2026-07-20 denetimi) ───────────────────────
# Bu modülde iki gecikmesiz döngü vardı: `videos.list` batch döngüsü (50'lik
# gruplar) ve `playlistItems` sayfalaması (`while True:`). 1.695 beğenilen
# videosu olan bir hesapta bu, arka arkaya ~50 istek demek. YouTube kota
# bazlı ceza verir; ardışık patlama gereksiz risk.
_PACE_GAP_S = 0.25
_pace_lock = threading.Lock()
_last_request_at = 0.0


def _paced_get(http: Any, url: str, **kwargs: Any) -> Any:
    """Bu modüldeki TÜM YouTube çağrılarının tek geçidi — küresel 250ms aralık."""
    global _last_request_at
    with _pace_lock:
        wait = _last_request_at + _PACE_GAP_S - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        _last_request_at = time.monotonic()
    return http.get(url, **kwargs)


_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels"
_PLAYLIST_ITEMS_URL = "https://www.googleapis.com/youtube/v3/playlistItems"
_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"

MUSIC_CATEGORY_ID = "10"
_VIDEOS_BATCH = 50  # videos.list tek çağrıda en fazla 50 id kabul eder


def filter_music_video_ids(video_ids: list[str], access_token: str, http: Any) -> set[str]:
    """Verilen video id'lerinden YALNIZCA müzik kategorisinde olanları döner.

    Silinmiş/özel/erişilemez videolar `videos.list` yanıtında hiç yer almaz →
    otomatik elenirler.

    Bir batch hata verirse o batch ATLANIR (kayıt eklenmez). Sebep: hatayı
    "hepsi müzik" saymak, temizlemeye çalıştığımız kirliliği geri getirir.
    Eksik veri, yanlış veriden iyidir — sonraki tur tekrar dener.
    """
    headers = {"Authorization": f"Bearer {access_token}"}
    music_ids: set[str] = set()

    for i in range(0, len(video_ids), _VIDEOS_BATCH):
        batch = video_ids[i : i + _VIDEOS_BATCH]
        try:
            resp = _paced_get(
                http,
                _VIDEOS_URL,
                headers=headers,
                params={"part": "snippet", "id": ",".join(batch)},
            )
            resp.raise_for_status()
            items = resp.json().get("items", [])
        except Exception as exc:  # noqa: BLE001
            logger.warning(
                "videos.list başarısız (batch atlanıyor): %s", str(exc)[:200]
            )
            continue

        for item in items:
            if item.get("snippet", {}).get("categoryId") == MUSIC_CATEGORY_ID:
                music_ids.add(item["id"])

    return music_ids


def fetch_liked_videos(access_token: str, http: Any) -> list[dict]:
    """Kullanıcının beğendiği **müzik** videolarını döner (pagination dahil).

    Müzik olmayan ve silinmiş videolar elenir — bkz. modül başlığı.
    """
    headers = {"Authorization": f"Bearer {access_token}"}

    resp = _paced_get(
        http,
        _CHANNELS_URL,
        headers=headers,
        params={"part": "contentDetails", "mine": "true"},
    )
    resp.raise_for_status()
    channels = resp.json().get("items", [])
    if not channels:
        return []

    likes_playlist_id = (
        channels[0].get("contentDetails", {}).get("relatedPlaylists", {}).get("likes")
    )
    if not likes_playlist_id:
        return []

    results: list[dict] = []
    page_token = None
    while True:
        params = {"part": "snippet", "playlistId": likes_playlist_id, "maxResults": 50}
        if page_token:
            params["pageToken"] = page_token

        resp = _paced_get(http, _PLAYLIST_ITEMS_URL, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()

        for item in data.get("items", []):
            snippet = item.get("snippet", {})
            results.append({
                "video_id": snippet.get("resourceId", {}).get("videoId", ""),
                "title": snippet.get("title", ""),
                "channel_title": snippet.get("videoOwnerChannelTitle", ""),
                "published_at": snippet.get("publishedAt"),
            })

        page_token = data.get("nextPageToken")
        if not page_token:
            break

    if not results:
        return []

    music_ids = filter_music_video_ids(
        [r["video_id"] for r in results if r["video_id"]], access_token, http
    )
    music_only = [r for r in results if r["video_id"] in music_ids]

    logger.info(
        '{"step":"liked_music_filter","total":%d,"music":%d,"elenen":%d}',
        len(results), len(music_only), len(results) - len(music_only),
    )
    return music_only
