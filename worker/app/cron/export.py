"""Export cron entry — bekleyen 1 ZIP'i işle, çık. Railway: python -m app.cron.export."""
from __future__ import annotations

import logging
import sys

from app.cron._logging import log_run, setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.export")


def recover_stale_jobs(client, *, stale_minutes: int = 15) -> None:
    """Çökerek 'processing'de takılı kalan işleri 'queued'a geri al.

    Bir cron çalışması iş yaparken SIGKILL yerse (ör. eski timeout bug'ı) job
    'processing'de asılı kalır ve bir daha hiç işlenmez (cron yalnızca 'queued'
    seçer). Bu fonksiyon başlangıçta eski 'processing' işleri kuyruğa iade eder.

    stale_minutes: lookup'sız export saniyeler sürdüğü için 15 dk fazlasıyla güvenli.
    """
    from datetime import datetime, timedelta, timezone

    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=stale_minutes)).isoformat()
    try:
        res = client.table("export_jobs").update({"status": "queued"}).eq(
            "status", "processing"
        ).lt("started_at", cutoff).execute()
        # B9: eskiden bu log koşulsuzdu → 15 saatte 182 yanıltıcı "recovery" satırı
        # (hiçbir iş kurtarılmamışken). Gerçek bir kurtarma olduğunda ayırt edemiyorduk.
        # Artık yalnız fiilen satır güncellendiyse konuşuyoruz.
        recovered = len(res.data or [])
        if recovered:
            logger.info(
                '{"run":"export","status":"recovery","recovered":%s,'
                '"msg":"stale processing -> queued"}' % recovered
            )
    except Exception:  # noqa: BLE001
        logger.warning("stale-job recovery başarısız")


def main() -> int:
    from datetime import datetime, timezone

    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.export_runner import run_one_export
    from app.services import run_log

    client = get_client()
    settings = get_settings()

    # Çöken işleri kurtar (queued seçiminden ÖNCE)
    recover_stale_jobs(client)

    res = (
        client.table("export_jobs")
        .select("id, user_id, file_path, status")
        .eq("status", "queued")
        .order("created_at")
        .limit(1)
        .execute()
    )
    jobs = res.data or []
    if not jobs:
        log_run(logger, "export", status="empty", msg="bekleyen is yok")
        run_log.record_run(client, "export", outcome="empty")
        return 0

    job = jobs[0]
    job_id = job["id"]
    client.table("export_jobs").update({
        "status": "processing",
        "started_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()

    try:
        result = run_one_export(client, settings, job)
        if result["outcome"] == "success":
            # Yan-veri ZIP'lerinde (account_data/technical_log) play event yok —
            # total/processed'ı yazılan yan-veri kaydı sayısıyla doldur, yoksa UI
            # başarılı işi "0 olay" diye gösterir (2026-07-19, FAZ EXPORT-V2).
            events = result.get("events", 0)
            matched = result.get("matched_events", events)
            total = events if events > 0 else matched
            _update: dict = {
                "status": "completed",
                # genre_pending yalnız gerçekten yeni track yazıldıysa anlamlı —
                # yan-veri ZIP'i tür işleme kuyruğuna girmez.
                "genre_pending": bool(result.get("tracks", 0)),
                "completed_at": datetime.now(timezone.utc).isoformat(),
                "total_events": total,
                "processed_events": total,
                "matched_events": matched,
                "skipped_events": result.get("skipped_events", 0),
            }
            if result.get("zip_type"):
                _update["export_type"] = result["zip_type"]
            if result.get("period_start"):
                _update["period_start"] = result["period_start"]
                _update["period_end"] = result["period_end"]
            client.table("export_jobs").update(_update).eq("id", job_id).execute()
            logger.info(
                '{"run":"export","status":"done","job":"%s","type":"%s","tracks":%d,"events":%d,'
                '"matched":%d,"skipped":%d,"elapsed_ms":%d}',
                job_id, result.get("zip_type", "?"), result.get("tracks", 0),
                events, matched, result.get("skipped_events", 0),
                result.get("elapsed_ms", 0),
            )
            run_log.record_run(client, "export", job_id=job_id, outcome="success", stats=result)

            # ZIP-sonrası anında tazeleme (Efendim 2026-07-28, Yankı): yeni
            # kullanıcı yüklemesini beklemesin — recap+taste'i HEMEN üret.
            # İzole: hata export'u BOZMAZ (gece cron yedek). §1.7 ince katman.
            try:
                from app.pipeline.post_import_refresh import refresh_after_import

                refresh_after_import(client, job["user_id"])
            except Exception:  # noqa: BLE001
                logger.warning("ZIP-sonrası tazeleme atlandı (export başarılı, cron toparlar)")
        else:
            _fail: dict = {
                "status": "failed",
                "error_message": str(result.get("error", "unknown"))[:500],
            }
            if result.get("zip_type"):
                # unknown_zip gibi durumlarda tespit edilen tip yine kaydedilir —
                # admin/kullanıcı neyin reddedildiğini görebilsin.
                _fail["export_type"] = result["zip_type"]
            client.table("export_jobs").update(_fail).eq("id", job_id).execute()
            run_log.record_run(client, "export", job_id=job_id, outcome="error",
                               error=str(result.get("error")))
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Export başarısız: job=%s", job_id)
        client.table("export_jobs").update({
            "status": "failed", "error_message": str(exc)[:500],
        }).eq("id", job_id).execute()
        run_log.record_run(client, "export", job_id=job_id, outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
