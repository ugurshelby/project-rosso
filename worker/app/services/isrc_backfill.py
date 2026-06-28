"""ISRC backfill servisi — tracks tablosundaki ISRC'siz kayıtları Spotify API ile doldurur.

Pipeline:
  tracks WHERE isrc IS NULL AND spotify_id IS NOT NULL
    → GET /v1/tracks/{id}  (tekil, throttle'lı, 10 req/s)
    → tracks.isrc + metadata güncelle
    → Deezer genre enrichment tetikle (run_genre_enrichment_batch)

Development Mode kısıtı: /tracks?ids= 403 → tekil /tracks/{id} kullanılır.
Kota tükenirse (SpotifyQuotaExhausted) o ana kadar işlenenler kaydedilir, kalan
bir sonraki metadata_loop çevriminde işlenir.
"""
from __future__ import annotations

import logging
import time
from typing import Any

logger = logging.getLogger("rosso.worker.isrc_backfill")

_BATCH_SIZE = 100          # DB'den kaç track'i bir seferde çek
_LOG_EVERY   = 100         # kaç track'te bir ilerleme logu at


def run_isrc_backfill(
    client: Any,
    http: Any,
    spotify_client_id: str,
    spotify_client_secret: str,
    lastfm_api_key: str | None = None,
    batch_limit: int = 500,
    job_id: str | None = None,
    user_id: str | None = None,
) -> dict[str, int]:
    """ISRC eksik track'leri Spotify'dan tamamla, ardından genre enrichment başlat.

    Dönüş: {"processed": int, "updated": int, "failed": int, "quota_exhausted": bool}
    """
    from app.services.spotify_batch import get_tracks_by_ids
    from app.services.spotify_lookup import upsert_track
    from app.services.deezer_enrichment import run_genre_enrichment_batch
    from app.services.pipeline import step_start, step_complete, step_fail

    # ISRC'siz ama spotify_id'si olan track'leri çek
    try:
        res = (
            client.table("tracks")
            .select("id, spotify_id")
            .is_("isrc", "null")
            .not_.is_("spotify_id", "null")
            .limit(batch_limit)
            .execute()
        )
        pending = res.data or []
    except Exception:
        logger.exception("ISRC backfill: track listesi alınamadı")
        return {"processed": 0, "updated": 0, "failed": 0, "quota_exhausted": False}

    if not pending:
        logger.info("ISRC backfill: işlenecek track yok (hepsi dolu veya spotify_id eksik)")
        return {"processed": 0, "updated": 0, "failed": 0, "quota_exhausted": False}

    logger.info("ISRC backfill başlıyor: %d track", len(pending))
    _t_isrc = step_start(client, job_id, user_id, "isrc_backfill") if job_id and user_id else None

    spotify_ids = [t["spotify_id"] for t in pending]
    processed = updated = failed = 0
    quota_exhausted = False

    # Spotify'dan metadata çek (tekil /tracks/{id}, throttle'lı)
    try:
        fetched, quota_hit = get_tracks_by_ids(
            spotify_ids,
            spotify_client_id,
            spotify_client_secret,
            http,
        )
    except Exception:
        logger.exception("ISRC backfill: Spotify lookup tamamen başarısız")
        return {"processed": 0, "updated": 0, "failed": len(pending), "quota_exhausted": False}

    # Kota tespiti artık tahmin DEĞİL — get_tracks_by_ids açık quota_hit döndürür.
    # 404/silinmiş track (alınamayan ama kota olmayan) quota_exhausted'ı tetiklemez.
    if quota_hit:
        quota_exhausted = True
        logger.warning(
            "ISRC backfill: Spotify kotası tükendi — %d/%d track alındı",
            len(fetched), len(spotify_ids),
        )

    for spotify_id, meta in fetched.items():
        processed += 1
        track_id = upsert_track(meta, client)
        if track_id:
            updated += 1
        else:
            failed += 1

        if processed % _LOG_EVERY == 0:
            logger.info(
                "ISRC backfill ilerleme: %d/%d işlendi, %d güncellendi, %d başarısız",
                processed, len(pending), updated, failed,
            )

    failed += len(spotify_ids) - processed  # kota nedeniyle hiç çekilemeyen track'ler

    logger.info(
        "ISRC backfill tamamlandı: %d işlendi, %d güncellendi, %d başarısız, kota=%s",
        processed, updated, failed, quota_exhausted,
    )

    if _t_isrc:
        step_complete(client, job_id, user_id, "isrc_backfill", _t_isrc,  # type: ignore[arg-type]
                      {"processed": processed, "updated": updated, "failed": failed})

    # ISRC'ler dolunca genre enrichment başlat
    if updated > 0:
        _t_genre = step_start(client, job_id, user_id, "genre_enrichment") if job_id and user_id else None
        try:
            genre_stats = run_genre_enrichment_batch(
                client, http,
                lastfm_api_key=lastfm_api_key,
                batch_limit=updated + 50,
            )
            logger.info("ISRC→genre enrichment sonucu: %s", genre_stats)
            if _t_genre:
                step_complete(client, job_id, user_id, "genre_enrichment", _t_genre,  # type: ignore[arg-type]
                              genre_stats)
                # Tüm pipeline bitti — enrichment_done
                if job_id:
                    client.table("export_jobs").update(
                        {"pipeline_step": "enrichment_done"}
                    ).eq("id", job_id).execute()
        except Exception as _exc:
            logger.warning("ISRC backfill sonrası genre enrichment başarısız (devam ediliyor)")
            if _t_genre:
                step_fail(client, job_id, user_id, "genre_enrichment", _t_genre, str(_exc))  # type: ignore[arg-type]

    return {
        "processed": processed,
        "updated": updated,
        "failed": failed,
        "quota_exhausted": quota_exhausted,
    }
