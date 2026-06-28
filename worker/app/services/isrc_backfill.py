"""ISRC backfill servisi — tracks tablosundaki ISRC'siz kayıtları Spotify API ile doldurur.

Pipeline (cursor'lı — spec §3):
  checkpoint oku → cursor'dan sonraki N track
    tracks WHERE isrc IS NULL AND spotify_id IS NOT NULL
                 AND isrc_lookup_failed_at IS NULL
                 AND (created_at, id) > cursor
           ORDER BY created_at, id LIMIT N
    → GET /v1/tracks/{id}  (tekil, throttle'lı)
    → tracks.isrc + metadata güncelle (upsert_track)
    → bulunamayan track → isrc_lookup_failed_at işaretle (bir daha denenmez)
    → checkpoint ilerlet (kota tükenirse son başarılıda durur)

Genre enrichment ARTIK burada zincirlenmez (spec §5): ISRC turu yeni ISRC üretip
cursor sona ulaştığında çağıran (main.py) ayrı bir 'enrich_genres' mesajı atar.
Böylece Spotify kotası bitse bile genre bağımsız çalışır.

Development Mode kısıtı: /tracks?ids= 403 → tekil /tracks/{id} kullanılır.
Kota tükenirse (quota_hit) o ana kadar işlenenler checkpoint'e kaydedilir, kalan
bir sonraki metadata_loop çevriminde cursor'dan devam eder.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger("rosso.worker.isrc_backfill")

_LOG_EVERY = 100         # kaç track'te bir ilerleme logu at


def _fetch_pending(
    client: Any,
    cursor_at: str | None,
    cursor_id: str | None,
    batch_limit: int,
) -> list[dict[str, Any]]:
    """Cursor'dan sonraki, ISRC eksik ve daha önce kalıcı başarısız işaretlenmemiş
    track'leri (created_at, id) sıralı getir.

    Kompozit cursor (created_at, id) > (cursor_at, cursor_id):
      created_at > cursor_at  VEYA  (created_at = cursor_at AND id > cursor_id)
    PostgREST'te bu .or_() ile ifade edilir.
    """
    q = (
        client.table("tracks")
        .select("id, spotify_id, created_at")
        .is_("isrc", "null")
        .not_.is_("spotify_id", "null")
        .is_("isrc_lookup_failed_at", "null")
    )
    if cursor_at is not None:
        # created_at.gt.X  OR  (created_at.eq.X AND id.gt.Y)
        if cursor_id is not None:
            q = q.or_(
                f"created_at.gt.{cursor_at},"
                f"and(created_at.eq.{cursor_at},id.gt.{cursor_id})"
            )
        else:
            q = q.gt("created_at", cursor_at)

    res = (
        q.order("created_at", desc=False)
        .order("id", desc=False)
        .limit(batch_limit)
        .execute()
    )
    return res.data or []


def _mark_lookup_failed(client: Any, track_ids: list[str]) -> None:
    """Spotify'da bulunamayan track'leri isrc_lookup_failed_at ile işaretle —
    bir daha denenmesinler (cursor + bu kolon = 'hiç baştan başlama')."""
    if not track_ids:
        return
    try:
        client.table("tracks").update(
            {"isrc_lookup_failed_at": datetime.now(timezone.utc).isoformat()}
        ).in_("id", track_ids).execute()
    except Exception:  # noqa: BLE001
        logger.warning("isrc_lookup_failed_at işaretlenemedi (%d track)", len(track_ids))


def run_isrc_backfill(
    client: Any,
    http: Any,
    spotify_client_id: str,
    spotify_client_secret: str,
    lastfm_api_key: str | None = None,
    batch_limit: int = 500,
    job_id: str | None = None,
    user_id: str | None = None,
) -> dict[str, Any]:
    """ISRC eksik track'leri cursor'dan devam ederek Spotify'dan tamamla.

    Dönüş:
      {
        "processed": int, "updated": int, "failed": int,
        "quota_exhausted": bool,
        "should_trigger_genre": bool,   # yeni ISRC üretildi → genre mesajı atılmalı
      }

    Genre enrichment artık burada zincirlenmez; çağıran 'should_trigger_genre'
    True ise ayrı bir 'enrich_genres' mesajı atar (spec §5).
    """
    from app.services.spotify_batch import get_tracks_by_ids
    from app.services.spotify_lookup import upsert_track
    from app.services.checkpoint import read_checkpoint, write_checkpoint
    from app.services.pipeline import step_start, step_complete

    empty = {
        "processed": 0, "updated": 0, "failed": 0,
        "quota_exhausted": False, "should_trigger_genre": False,
    }

    # user_id yoksa cursor tutamayız — bu fonksiyon kullanıcı bazında çalışır.
    if not user_id:
        logger.warning("ISRC backfill: user_id yok — cursor'sız çalıştırma desteklenmiyor, atlanıyor")
        return dict(empty)

    cp = read_checkpoint(client, user_id, "isrc")

    try:
        pending = _fetch_pending(client, cp.cursor_at, cp.cursor_id, batch_limit)
    except Exception:
        logger.exception("ISRC backfill: track listesi alınamadı")
        return dict(empty)

    if not pending:
        logger.info(
            "ISRC backfill: cursor'dan sonra işlenecek track yok (user=%s) — tamamlandı",
            user_id,
        )
        # Cursor sona ulaştı; bu turda yeni ISRC üretilmedi ama akış tamamlandı.
        return dict(empty)

    logger.info("ISRC backfill başlıyor: %d track (user=%s)", len(pending), user_id)
    _t_isrc = step_start(client, job_id, user_id, "isrc_backfill") if job_id else None

    spotify_ids = [t["spotify_id"] for t in pending]
    # spotify_id → track satırı eşlemesi (404 işaretleme + cursor için)
    by_spotify = {t["spotify_id"]: t for t in pending}

    processed = updated = failed = 0
    quota_exhausted = False

    # Spotify'dan metadata çek (tekil /tracks/{id}, throttle'lı, açık quota_hit)
    try:
        fetched, quota_hit = get_tracks_by_ids(
            spotify_ids, spotify_client_id, spotify_client_secret, http,
        )
    except Exception:
        logger.exception("ISRC backfill: Spotify lookup tamamen başarısız")
        return {**empty, "failed": len(pending)}

    if quota_hit:
        quota_exhausted = True
        logger.warning(
            "ISRC backfill: Spotify kotası tükendi — %d/%d track alındı",
            len(fetched), len(spotify_ids),
        )

    # Başarılı çekilen track'leri upsert et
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

    # ── 404/bulunamayan işaretleme + cursor hesaplama ──────────────────────────
    # Kota tükenmediyse: çekilemeyen track'ler gerçekten Spotify'da yok → kalıcı işaretle.
    # Kota tükendiyse: çekilemeyen track'ler sadece kotadan atlandı → İŞARETLEME, cursor
    #   yalnızca son BAŞARILI track'e kadar ilerler ki kalanlar tekrar denensin.
    fetched_ids = set(fetched.keys())

    # cursor: işlenen pending track'lerin en sonuncusu (created_at, id sıralı geldiği için)
    # Kota varsa son başarılı; kota yoksa tüm batch işlenmiş sayılır.
    new_cursor_at = cp.cursor_at
    new_cursor_id = cp.cursor_id

    if quota_exhausted:
        # Yalnızca başarıyla çekilenleri "işlenmiş" say. Cursor son başarılıya kadar.
        # pending sıralı; başarılı olanların en sonuncusunu bul.
        last_done = None
        for t in pending:
            if t["spotify_id"] in fetched_ids:
                last_done = t
        if last_done is not None:
            new_cursor_at = last_done["created_at"]
            new_cursor_id = last_done["id"]
        # Kota durumunda hiçbir track 'failed' işaretlenmez (sadece atlandı).
    else:
        # Tüm batch işlendi. Çekilemeyenler kalıcı başarısız → işaretle.
        not_found_ids = [
            t["id"] for t in pending if t["spotify_id"] not in fetched_ids
        ]
        _mark_lookup_failed(client, not_found_ids)
        failed += len(not_found_ids)
        # Cursor batch'in son track'ine ilerler (hepsi ele alındı).
        last = pending[-1]
        new_cursor_at = last["created_at"]
        new_cursor_id = last["id"]

    # Checkpoint yaz (processed_count birikimli)
    write_checkpoint(
        client, user_id, "isrc",
        cursor_at=new_cursor_at,
        cursor_id=new_cursor_id,
        processed_count=cp.processed_count + processed,
        total_count=cp.total_count,
    )

    logger.info(
        "ISRC backfill tamamlandı: %d işlendi, %d güncellendi, %d başarısız, kota=%s (user=%s)",
        processed, updated, failed, quota_exhausted, user_id,
    )

    if _t_isrc:
        step_complete(client, job_id, user_id, "isrc_backfill", _t_isrc,  # type: ignore[arg-type]
                      {"processed": processed, "updated": updated, "failed": failed})

    # Genre tetikleme sinyali: yeni ISRC üretildiyse çağıran ayrı mesaj atsın (spec §5).
    # Zincirleme KALDIRILDI — burada run_genre_enrichment_batch çağrılmaz.
    return {
        "processed": processed,
        "updated": updated,
        "failed": failed,
        "quota_exhausted": quota_exhausted,
        "should_trigger_genre": updated > 0,
    }
