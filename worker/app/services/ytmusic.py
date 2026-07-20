"""YT Music servisi — ytmusicapi wrapper (Python worker'da çalışır).

⚠️  ytmusicapi Deno/Node'da çalışmaz — sadece bu Python worker'da koşar.
    TS tarafındaki client.ts, bu worker'a HTTP atar.

Auth: OAuth (Client ID + Secret) — Browser Auth değil.
Throttle: istekler arası sleep + HTTP 429 exponential backoff.
Track seçimi: ISRC yok → title+artist → videoType önceliği (ATV > OMV > OFFICIAL_SOURCE_MUSIC > UGC).
"""
from __future__ import annotations

import logging
from typing import Any

from ytmusicapi import YTMusic  # type: ignore[import-untyped]
from ytmusicapi.auth.oauth.credentials import OAuthCredentials  # type: ignore[import-untyped]

from app.config import get_settings

from .yt_throttle import throttle_sleep, backoff_sleep

logger = logging.getLogger("rosso.ytmusic")

# YT Music OAuth scope — src/app/api/yt-music/connect/route.ts ile aynı (YOUTUBE_SCOPES)
_YOUTUBE_SCOPE = "https://www.googleapis.com/auth/youtube.readonly"

# videoType öncelik sırası (yüksek = iyi)
_VIDEO_TYPE_RANK: dict[str, int] = {
    "ATV": 4,
    "OMV": 3,
    "OFFICIAL_SOURCE_MUSIC": 2,
    "UGC": 1,
}
_MAX_RETRIES = 3
_DURATION_TOLERANCE_MS = 10_000  # ±10 saniye


def _get_ytmusic(oauth_token_dict: dict[str, Any]) -> Any:
    """ytmusicapi YTMusic örneği oluşturur (OAuth custom client).

    ytmusicapi 1.12 canlı keşfi (2026-07-03): auth dict'i sadece
    access_token/refresh_token içerdiğinde "oauth_credentials not
    provided" ile patlıyor — client_id/secret ayrıca oauth_credentials
    olarak geçilmeli, auth dict'i de scope/token_type/expires_in
    alanlarını (RefreshingToken'ın zorunlu tuttuğu) içermeli. expires_in
    eksikse ytmusicapi süresi dolmuş sayıp her çağrıda refresh dener —
    bu da otomatik yenilemeyi (Python worker tarafında ayrı kod yazmadan)
    ücretsiz sağlar.
    """
    settings = get_settings()
    auth = {
        "scope": oauth_token_dict.get("scope", _YOUTUBE_SCOPE),
        "token_type": oauth_token_dict.get("token_type", "Bearer"),
        "access_token": oauth_token_dict.get("access_token", ""),
        "refresh_token": oauth_token_dict.get("refresh_token", ""),
        "expires_in": oauth_token_dict.get("expires_in", 0),
    }
    try:
        credentials = OAuthCredentials(
            client_id=settings.youtube_client_id,
            client_secret=settings.youtube_client_secret,
        )
        return YTMusic(auth=auth, oauth_credentials=credentials)
    except Exception as exc:
        logger.error("ytmusicapi başlatılamadı: %s", exc)
        raise


def _yt_call(fn: Any, *args: Any, **kwargs: Any) -> Any:
    """429 backoff ile YT Music çağrısı yapar."""
    attempt = 0
    while attempt < _MAX_RETRIES:
        try:
            throttle_sleep()
            return fn(*args, **kwargs)
        except Exception as exc:
            msg = str(exc).lower()
            if "429" in msg or "too many" in msg:
                attempt += 1
                if attempt >= _MAX_RETRIES:
                    raise
                backoff_sleep(attempt)
            else:
                try:
                    from app.services.logger import log_event
                    log_event(
                        operation="ytmusic_api_call",
                        platform="yt_music",
                        severity="error",
                        error_code="YTMUSIC_API_CALL_FAILED",
                        error_message=str(exc)[:2000],
                    )
                except Exception:  # noqa: BLE001
                    pass
                raise
    return None  # unreachable


def select_best_result(
    results: list[dict[str, Any]],
    title: str,
    artist: str,
    duration_ms: int | None = None,
) -> dict[str, Any] | None:
    """videoType önceliğine ve süre toleransına göre en iyi sonucu seçer.

    Öncelik: ATV > OMV > OFFICIAL_SOURCE_MUSIC > UGC.
    Birden fazla aynı tipte varsa süre ±10sn içinde olanı tercih eder.
    """
    if not results:
        return None

    def score(r: dict[str, Any]) -> tuple[int, int]:
        vtype = r.get("videoType", "UGC")
        type_rank = _VIDEO_TYPE_RANK.get(vtype, 0)

        duration_score = 0
        if duration_ms is not None:
            r_duration = r.get("duration_seconds", 0) * 1000
            if abs(r_duration - duration_ms) <= _DURATION_TOLERANCE_MS:
                duration_score = 1

        return (type_rank, duration_score)

    return max(results, key=score)


def get_playlists(oauth_token_dict: dict[str, Any]) -> list[dict[str, Any]]:
    """Kullanıcının YT Music playlist'lerini döner."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        return _yt_call(yt.get_library_playlists, limit=100) or []
    except Exception as exc:
        logger.warning("get_playlists başarısız: %s", exc)
        return []


def get_library_songs(oauth_token_dict: dict[str, Any]) -> list[dict[str, Any]]:
    """Kullanıcının YT Music kütüphanesindeki tüm şarkıları döner."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        return _yt_call(yt.get_library_songs, limit=10000) or []
    except Exception as exc:
        logger.warning("get_library_songs başarısız: %s", exc)
        return []


def get_history(oauth_token_dict: dict[str, Any]) -> list[dict[str, Any]]:
    """Son dinleme geçmişini döner.

    🔴 SESSİZ VERİ KAYBI DÜZELTMESİ (2026-07-20, canlı ölçüm):
       Bu fonksiyon eskiden HER hatayı yutup `return []` yapıyordu. Sonuç:
       YT Music tokeni 7 gündür geçersizdi, ytmusicapi `HTTP 400` fırlatıyordu,
       ama zincir şöyle ilerliyordu:
         get_history → [] döner (hata yutuldu)
         → runner errors=0 sayar (istek "başarılı" görünür)
         → cron outcome="success" yazar
       Panelde 19,6 gün boyunca YEŞİL göründü, gerçekte tek kayıt gelmedi.
       (`play_events` son yt_music kaydı: 2026-06-30.)

       Boş liste "yeni geçmiş yok" demektir — arıza demek DEĞİL. İkisini aynı
       değere indirgemek arızayı görünmez kılar. Artık hata YÜKSELTİLİR;
       çağıran (`ytmusic_history_runner`) zaten try/except ile sarılı ve
       `errors` sayacını artırıp outcome'u "error" yapar.

       project rules §1.65 ile aynı sınıf: "success logu görüp çalışıyor sanmak".
    """
    yt = _get_ytmusic(oauth_token_dict)
    return _yt_call(yt.get_history) or []


def search_song(
    oauth_token_dict: dict[str, Any],
    title: str,
    artist: str,
    duration_ms: int | None = None,
) -> dict[str, Any] | None:
    """YT Music'te şarkı arar; en iyi sonucu (ATV önceliği) döner."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        query = f"{title} {artist}"
        results = _yt_call(yt.search, query, filter="songs", limit=10) or []
        return select_best_result(results, title, artist, duration_ms)
    except Exception as exc:
        logger.warning("search_song başarısız '%s - %s': %s", title, artist, exc)
        return None


def create_playlist(
    oauth_token_dict: dict[str, Any],
    title: str,
    description: str = "",
) -> str | None:
    """YT Music'te PRIVATE playlist oluşturur; playlist ID döner."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        result = _yt_call(
            yt.create_playlist,
            title=title,
            description=description,
            privacy_status="PRIVATE",
        )
        # create_playlist playlistId string döner
        return result if isinstance(result, str) else None
    except Exception as exc:
        logger.warning("create_playlist başarısız '%s': %s", title, exc)
        return None


def add_playlist_items(
    oauth_token_dict: dict[str, Any],
    playlist_id: str,
    video_ids: list[str],
) -> bool:
    """Playlist'e video ekler (duplicates=False). Başarı → True."""
    if not video_ids:
        return True
    try:
        yt = _get_ytmusic(oauth_token_dict)
        _yt_call(
            yt.add_playlist_items,
            playlistId=playlist_id,
            videoIds=video_ids,
            duplicates=False,
        )
        return True
    except Exception as exc:
        logger.warning("add_playlist_items başarısız '%s': %s", playlist_id, exc)
        return False


def remove_playlist_items(
    oauth_token_dict: dict[str, Any], playlist_id: str, video_ids: list[str]
) -> bool:
    """Playlist'ten track'leri çıkarır. ytmusicapi remove_playlist_items video setId gerektirir —
    bu fonksiyon önce playlist track'lerini çekip videoId eşleşen setId'leri bulur."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        playlist = yt.get_playlist(playlist_id, limit=None)
        tracks_to_remove = [
            {"videoId": t["videoId"], "setVideoId": t.get("setVideoId")}
            for t in playlist.get("tracks", [])
            if t.get("videoId") in video_ids
        ]
        if not tracks_to_remove:
            return True
        yt.remove_playlist_items(playlist_id, tracks_to_remove)
        return True
    except Exception:
        return False


def get_all_playlist_tracks(
    oauth_token_dict: dict[str, Any],
    playlist_id: str,
) -> list[dict[str, Any]]:
    """Playlist'teki tüm track'leri döner (limit=None → tam liste)."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        result = _yt_call(yt.get_playlist, playlistId=playlist_id, limit=None)
        if result and "tracks" in result:
            return result["tracks"] or []
        return []
    except Exception as exc:
        logger.warning("get_all_playlist_tracks başarısız '%s': %s", playlist_id, exc)
        return []


def remove_playlist_items(
    oauth_token_dict: dict[str, Any],
    playlist_id: str,
    tracks: list[dict[str, Any]],
) -> bool:
    """Playlist'ten track'leri siler. Başarı → True."""
    if not tracks:
        return True
    try:
        yt = _get_ytmusic(oauth_token_dict)
        _yt_call(yt.remove_playlist_items, playlistId=playlist_id, videos=tracks)
        return True
    except Exception as exc:
        logger.warning("remove_playlist_items başarısız '%s': %s", playlist_id, exc)
        return False


def start_device_auth() -> dict[str, Any]:
    """Device-code OAuth akışını başlatır — kullanıcıya gösterilecek kod+URL döner.

    ytmusicapi yalnızca Device Authorization Grant ile uyumlu (web redirect_uri
    flow'u create_playlist/add_playlist_items gibi yazma çağrılarında 400
    "invalid argument" veriyor — canlı keşif, 2026-07-04). Bu yüzden connect
    akışı device-code'a taşındı.
    """
    settings = get_settings()
    credentials = OAuthCredentials(
        client_id=settings.youtube_client_id,
        client_secret=settings.youtube_client_secret,
    )
    code = credentials.get_code()
    return {
        "device_code": code["device_code"],
        "user_code": code["user_code"],
        "verification_url": code["verification_url"],
        "expires_in": code.get("expires_in", 1800),
        "interval": code.get("interval", 5),
    }


def poll_device_auth(device_code: str) -> dict[str, Any]:
    """Kullanıcı device code'u onayladı mı diye tek seferlik kontrol eder.

    Google, kullanıcı henüz onaylamadıysa "authorization_pending" hatası döner —
    bu normal bir ara durumdur, hata değil. Next.js tarafı bu fonksiyonu
    `interval` saniyede bir çağırarak polling yapar.
    """
    settings = get_settings()
    credentials = OAuthCredentials(
        client_id=settings.youtube_client_id,
        client_secret=settings.youtube_client_secret,
    )
    try:
        token = credentials.token_from_code(device_code)

        # Google, henüz onaylanmamış/süresi dolmuş kodlar için exception değil
        # düz bir {"error": "..."} objesi döner (200/400 ile) — access_token yok.
        if "access_token" not in token:
            err = str(token.get("error", "unknown_error"))
            if err in ("authorization_pending", "slow_down"):
                return {"status": "pending"}
            return {"status": "error", "error": err}

        return {
            "status": "success",
            "access_token": token["access_token"],
            "refresh_token": token.get("refresh_token", ""),
            "expires_in": token.get("expires_in", 3600),
        }
    except Exception as exc:  # noqa: BLE001
        msg = str(exc)
        if "authorization_pending" in msg or "slow_down" in msg:
            return {"status": "pending"}
        return {"status": "error", "error": msg}


def is_available() -> bool:
    """ytmusicapi kurulu mu kontrol eder (worker down → False)."""
    try:
        import ytmusicapi  # noqa: F401  # type: ignore[import-untyped]
        return True
    except ImportError:
        return False
