"""Sanatçı bazlı genre DNA profili — 4 kaynaktan ağırlıklı, 30 gün TTL cache.

Track enrichment'ta iki iş için kullanılır:
  1. Track'in boş slot'larını doldurmak (track'te olmayan sanatçı türü).
  2. Track tamamen boşsa artist profilinden 3 tür koymak (genre_source='artist_profile').

Kaynaklar (güvenilirlik sırası — bkz. genre_normalize.SOURCE_WEIGHTS):
  - lastfm_artist     : artist.getTopTags
  - musicbrainz_artist: MB artist genres/tags
  - db_tracks         : bu sanatçının DB'deki track'lerinden tür frekansı
  - deezer_artist     : Deezer fallback — İSİM DOĞRULAMALI (difflib > 0.85)

Cache: artists tablosu, refreshed_at 30 günden eskiyse yeniden inşa. 4 kaynak
da boşsa genre_lookup_failed_at yazılır (kalıcı, retry yok).
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from typing import Any

from app.services.deezer_genre import get_deezer_artist_genres_scored
from app.services.genre_normalize import merge_scores, normalize_genres, select_slots
from app.services.lastfm_genre import get_lastfm_artist_tags_scored
from app.services.musicbrainz_genre import get_musicbrainz_artist_genres

logger = logging.getLogger("rosso.worker.artist_profile")

_TTL_DAYS = 30
_ARTIST_SLOTS = 5
_NAME_MATCH_THRESHOLD = 0.85


def normalize_artist_name(name: str) -> str:
    """Sanatçı adı eşleştirme anahtarı: trim + lowercase."""
    return (name or "").strip().lower()


def is_artist_match(query: str, found: str | None, threshold: float = _NAME_MATCH_THRESHOLD) -> bool:
    """Deezer'ın döndürdüğü sanatçı, aradığımız sanatçı mı? (difflib benzerlik).

    Drake → 'Drake Milligan' veya SALİ → 'Saliva' gibi yanlış eşleşmeleri eler.
    """
    if not found:
        return False
    ratio = SequenceMatcher(None, (query or "").lower(), found.lower()).ratio()
    return ratio >= threshold


def get_db_artist_genres(artist: str, client: Any) -> list[tuple[str, int]]:
    """Bu sanatçının DB'deki track'lerinden tür frekansı (name, count).

    tracks.genres array'lerini toplar, en sık geçen türleri count'uyla döner.
    Kendi verimiz — orta güvenilirlik (db_tracks weight).
    """
    if not artist:
        return []
    try:
        res = (
            client.table("tracks")
            .select("genres")
            .contains("artists", [artist])
            .not_.is_("genres", "null")
            .limit(200)
            .execute()
        )
    except Exception:  # noqa: BLE001
        logger.warning("DB artist genre sorgusu başarısız: %s", artist)
        return []

    freq: dict[str, int] = {}
    for row in res.data or []:
        for g in row.get("genres") or []:
            freq[g] = freq.get(g, 0) + 1
    # Frekansı count olarak kullan (0-100 clamp; normalize count/100 yapar)
    return [(name, min(count, 100)) for name, count in freq.items()]


def _build_profile(
    artist: str, client: Any, http: Any, lastfm_key: str, query_name: str | None = None
) -> dict:
    """4 kaynaktan ham tür topla, isim doğrula, ağırlıklı skorla → genre_data dict.

    query_name (çapa) verilirse Last.fm/MB/Deezer artist sorguları onunla yapılır
    (isim çakışması koruması). db_tracks her zaman gerçek `artist` (DB adı) ile.
    """
    q = query_name or artist
    scored_lists = []

    # 1. Last.fm artist (çapa adıyla)
    lastfm = normalize_genres(
        get_lastfm_artist_tags_scored(q, lastfm_key, http), "lastfm_artist"
    )
    scored_lists.append(lastfm)

    # 2. MusicBrainz artist (çapa adıyla)
    mb = normalize_genres(get_musicbrainz_artist_genres(q, http), "musicbrainz_artist")
    scored_lists.append(mb)

    # 3. DB tracks (DB adıyla — kendi verimiz)
    db = normalize_genres(get_db_artist_genres(artist, client), "db_tracks")
    scored_lists.append(db)

    # 4. Deezer artist fallback — İSİM DOĞRULAMALI (çapa adıyla ara ve doğrula)
    deezer_raw, found_name = get_deezer_artist_genres_scored(q, http)
    if deezer_raw and is_artist_match(q, found_name):
        scored_lists.append(normalize_genres(deezer_raw, "deezer_artist"))
    elif deezer_raw:
        logger.info("Deezer artist elendi (isim eşleşmedi): %s → %s", q, found_name)

    merged = merge_scores(scored_lists)
    return select_slots(merged, max_slots=_ARTIST_SLOTS)


def get_or_build_artist_profile(
    artist: str, client: Any, http: Any, lastfm_key: str, query_name: str | None = None
) -> dict:
    """Sanatçı DNA profilini cache'ten al ya da inşa et.

    Döner: genre_data dict (slots/weights/raw_scores/sources). Bulunamazsa
    slots=[] ve DB'de genre_lookup_failed_at işaretlenir.
    """
    key = normalize_artist_name(artist)
    if not key:
        return {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}

    # ── Cache kontrol ──────────────────────────────────────────────────
    cached = None
    try:
        res = (
            client.table("artists")
            .select("name_normalized, genre_data, genres, refreshed_at, genre_lookup_failed_at")
            .eq("name_normalized", key)
            .limit(1)
            .execute()
        )
        if res.data:
            cached = res.data[0]
    except Exception:  # noqa: BLE001
        logger.warning("Artist cache okuma başarısız: %s", artist)

    now = datetime.now(timezone.utc)
    is_fresh = False
    if cached and cached.get("refreshed_at"):
        try:
            refreshed = datetime.fromisoformat(cached["refreshed_at"])
            if refreshed.tzinfo is None:
                refreshed = refreshed.replace(tzinfo=timezone.utc)
            is_fresh = (now - refreshed) < timedelta(days=_TTL_DAYS)
        except (ValueError, TypeError):
            is_fresh = False

    if cached and is_fresh:
        gd = cached.get("genre_data") or {}
        return {
            "slots": gd.get("slots", []),
            "weights": gd.get("weights", []),
            "raw_scores": gd.get("raw_scores", {}),
            "sources": gd.get("sources", {}),
        }

    # ── İnşa et (yeni veya bayat) ──────────────────────────────────────
    profile = _build_profile(artist, client, http, lastfm_key, query_name=query_name)
    has_result = bool(profile["slots"])

    row = {
        "name": artist,
        "name_normalized": key,
        "genre_data": profile if has_result else None,
        "genres": profile["slots"] if has_result else None,
        "genre_source": "multi_source" if has_result else "lookup_failed",
        "genre_lookup_failed_at": None if has_result else now.isoformat(),
        "refreshed_at": now.isoformat(),
    }

    try:
        if cached:
            client.table("artists").update(row).eq("name_normalized", key).execute()
        else:
            client.table("artists").insert(row).execute()
    except Exception:  # noqa: BLE001
        logger.warning("Artist profil yazma başarısız: %s", artist)

    return profile
