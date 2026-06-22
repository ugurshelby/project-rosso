"""Export işleme job'u — ZIP → play_events.

Saf helper'lar (test-edilebilir) + I/O orkestrasyon. Bellek-dostu:
büyük StreamingHistory JSON'ları ijson ile akış halinde okunur
(YT-critical §3: tek seferde JSON.parse Edge'i patlatır).
"""
from __future__ import annotations

import io
import logging
import zipfile
from typing import Any, Iterable, Iterator

from app.parser.spotify_export import (
    deduplicate,
    is_valid_play,
    normalize_event,
    sort_events_chronologically,
    strip_sensitive,
)

logger = logging.getLogger("rosso.worker.export")

# httpx/httpcore her Supabase isteğinde INFO log basar → terminal spam.
# Sadece WARNING ve üzeri göster.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


# ─────────────────────────── saf helper'lar ───────────────────────────

def classify_zip_entry(name: str) -> str:
    """ZIP içindeki dosyayı tipine göre sınıflandır."""
    base = name.rsplit("/", 1)[-1]

    # Spotify'ın eski ve yeni isimlendirme formatlarını (convention) destekler
    if base.startswith("StreamingHistory_") or base.startswith("Streaming_History_"):
        return "streaming"

    if base.startswith("Playlist") and base.endswith(".json"):
        return "playlist"

    if base == "YourLibrary.json":
        return "library"

    if base == "identity.json":
        return "identity"  # işlenmez, silinir (güvenlik)

    return "ignore"


def chunked(items: Iterable[Any], size: int) -> Iterator[list[Any]]:
    """Listeyi `size` boyutlu parçalara böl."""
    batch: list[Any] = []
    for item in items:
        batch.append(item)
        if len(batch) >= size:
            yield batch
            batch = []
    if batch:
        yield batch


def build_play_event_rows(
    raw_events: Iterable[dict[str, Any]], *, user_id: str
) -> list[dict[str, Any]]:
    """Ham streaming event'leri play_events satırlarına dönüştür.

    Filtre (research): geçersiz play'leri ele, dedup, ip_addr çıkar,
    normalize et, user_id ekle. track_id eşleştirme ayrıca yapılır.
    """
    cleaned = [strip_sensitive(e) for e in raw_events]
    valid = [e for e in cleaned if is_valid_play(e)]
    deduped = deduplicate(valid)
    ordered = sort_events_chronologically(deduped)
    rows = []
    for e in ordered:
        row = normalize_event(e, source="spotify_export")
        row["user_id"] = user_id
        rows.append(row)
    return rows


# ─────────────────────────── I/O orkestrasyon ───────────────────────────

def _iter_streaming_events(zf: zipfile.ZipFile) -> Iterator[dict[str, Any]]:
    """Tüm StreamingHistory_*.json dosyalarındaki event'leri akış halinde ver."""
    import ijson  # geç import — test ortamı ijson gerektirmesin

    for name in zf.namelist():
        if classify_zip_entry(name) != "streaming":
            continue
        with zf.open(name) as fp:
            # StreamingHistory dosyaları tek bir JSON dizisidir
            for event in ijson.items(fp, "item"):
                yield event


def _get_latest_played_at(client: Any, user_id: str) -> str | None:
    """Bu kullanıcı için DB'deki en son played_at timestamp'ini döndür.

    Smart deduplication: bu tarihten eski event'ler işlenmez → tekrar yükleme hızlanır.
    """
    try:
        res = (
            client.table("play_events")
            .select("played_at")
            .eq("user_id", user_id)
            .order("played_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        return rows[0]["played_at"] if rows else None
    except Exception:  # noqa: BLE001
        logger.warning("En son played_at alınamadı; tüm event'ler işlenecek")
        return None


def _parse_ts(ts: str) -> "Any":
    """ISO 8601 timestamp → datetime (tz-aware). Handles both Z and +00:00 suffixes."""
    from datetime import datetime
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def process_export(message: dict[str, Any]) -> None:
    """pgmq mesajını işle: ZIP indir → parse → match → batch insert.

    message: {"jobId": str, "userId": str, "path": str}
    """
    from datetime import datetime, timezone

    from app.config import get_settings
    from app.db import get_client
    from app.matching.matcher import match_track
    from app.matching.repo import SupabaseTrackRepo

    settings = get_settings()
    client = get_client()
    job_id = message["jobId"]
    user_id = message["userId"]
    path = message["path"]

    logger.info("Export işleniyor: job=%s", job_id)
    client.table("export_jobs").update(
        {"status": "processing", "started_at": datetime.now(timezone.utc).isoformat()}
    ).eq("id", job_id).execute()

    try:
        # ZIP'i Storage'dan indir
        blob = client.storage.from_(settings.export_bucket).download(path)
        zf = zipfile.ZipFile(io.BytesIO(blob))

        # Smart deduplication: bu kullanıcı daha önce yükledi ise eski event'leri atla
        latest_played_at = _get_latest_played_at(client, user_id)
        if latest_played_at:
            logger.info("Smart dedup aktif: %s öncesi event'ler atlanacak", latest_played_at)

        repo = SupabaseTrackRepo(client)

        # ── Track count kontrolü — boş tabloda matching'i atla ──────────
        try:
            count_res = client.table("tracks").select("id", count="exact").limit(1).execute()
            track_count = count_res.count or 0
        except Exception:  # noqa: BLE001
            track_count = 0
            logger.warning("tracks tablosu count alınamadı; matching atlanacak")

        skip_matching = track_count == 0
        if skip_matching:
            logger.warning(
                "tracks tablosu boş, matching atlanıyor — "
                "tüm eventler track_id=None olarak kaydedilecek"
            )
        # ─────────────────────────────────────────────────────────────────

        all_rows = build_play_event_rows(
            _iter_streaming_events(zf), user_id=user_id
        )
        total_in_zip = len(all_rows)

        # Eski event'leri filtrele (smart deduplication)
        if latest_played_at:
            rows = [
                r for r in all_rows
                if r.get("played_at") and _parse_ts(r["played_at"]) > _parse_ts(latest_played_at)
            ]
            skipped_old = total_in_zip - len(rows)
            logger.info(
                "Smart dedup: ZIP'te %d event, %d yeni, %d eski atlandı (latest_played_at=%s)",
                total_in_zip, len(rows), skipped_old, latest_played_at,
            )
        else:
            rows = all_rows
            skipped_old = 0

        total = len(rows)
        processed = matched = skipped = errors = 0

        # ZIP'te hiç yeni event yoksa: dedup tamamlandı olarak işaretle ve çık
        if total == 0:
            _cleanup_storage(client, settings.export_bucket, path)
            client.table("export_jobs").update({
                "status": "completed",
                "total_events": total_in_zip,
                "processed_events": 0,
                "skipped_events": skipped_old,
                "completed_at": datetime.now(timezone.utc).isoformat(),
                "error_message": f"Tüm {total_in_zip} event zaten mevcut (smart dedup — yeni event yok).",
            }).eq("id", job_id).execute()
            logger.info(
                "Export tamamlandı (dedup): job=%s — ZIP'teki %d event zaten kayıtlı, yeni event yok.",
                job_id, total_in_zip,
            )
            return

        for batch in chunked(rows, settings.batch_size):
            # track_id eşleştir — tracks tablosu doluysa, boşsa atla
            for row in batch:
                if skip_matching:
                    row["track_id"] = None
                else:
                    result = match_track(
                        {
                            "spotify_track_uri": row.get("spotify_track_uri"),
                            "raw_track_name": row.get("raw_track_name"),
                            "raw_artist_name": row.get("raw_artist_name"),
                        },
                        repo,
                    )
                    row["track_id"] = result.track_id
                    if result.track_id:
                        matched += 1
                if row.get("skipped"):
                    skipped += 1

            try:
                client.table("play_events").insert(batch).execute()
            except Exception:  # noqa: BLE001 — bir batch hatası tüm işi çökertmez
                errors += len(batch)
                logger.exception("Batch insert hatası (job=%s); devam", job_id)

            processed += len(batch)
            client.table("export_jobs").update(
                {
                    "total_events": total_in_zip,
                    "processed_events": processed,
                    "matched_events": matched,
                    "skipped_events": skipped + skipped_old,
                    "error_count": errors,
                }
            ).eq("id", job_id).execute()

            if processed % 5000 == 0 or processed == total:
                logger.info(
                    "%d/%d işlendi (eşleşti: %d, hata: %d)",
                    processed, total, matched, errors,
                )

        # İşlenen ZIP'i Storage'dan sil (ham kişisel veri tutulmaz)
        _cleanup_storage(client, settings.export_bucket, path)

        client.table("export_jobs").update(
            {
                "status": "completed",
                "completed_at": datetime.now(timezone.utc).isoformat(),
                "total_events": total_in_zip,
                "skipped_events": skipped + skipped_old,
            }
        ).eq("id", job_id).execute()
        logger.info(
            "Export tamamlandı: job=%s — ZIP'te %d event, %d yeni işlendi, %d eski atlandı",
            job_id, total_in_zip, processed, skipped_old,
        )

        # Export tamamlandı → metadata enrichment kuyruğuna tetikleme mesajı bırak
        try:
            from app.queue import send_metadata_message
            send_metadata_message({"trigger": "export_complete", "job_id": job_id})
            logger.info("Metadata enrichment kuyruğa alındı (job=%s)", job_id)
        except Exception:  # noqa: BLE001
            logger.warning("Metadata enrichment kuyruğa alınamadı (devam ediliyor)")

    except Exception as exc:  # noqa: BLE001
        logger.exception("Export başarısız: job=%s", job_id)

        try:
            from app.services.logger import log_event
            log_event(
                operation="process_export",
                severity="critical",
                user_id=user_id,
                error_code="EXPORT_PROCESS_FAILED",
                error_message=str(exc)[:2000],
                related_id=job_id,
            )
        except Exception:  # noqa: BLE001
            pass  # logger failure must not mask original exception

        client.table("export_jobs").update(
            {"status": "failed", "error_message": str(exc)[:500]}
        ).eq("id", job_id).execute()
        raise


def _cleanup_storage(client: Any, bucket: str, path: str) -> None:
    """İşlenen ZIP'i Storage'dan sil (ham kişisel veri tutulmaz)."""
    try:
        client.storage.from_(bucket).remove([path])
    except Exception:  # noqa: BLE001
        logger.warning("Storage temizliği başarısız: %s", path)