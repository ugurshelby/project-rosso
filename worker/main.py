"""Rosso worker — FastAPI uygulaması + arka plan iş döngüsü.

Sorumluluklar:
  - GET /health → Railway health check (detaylı durum bilgisi).
  - GET /health/ready → Supabase bağlantısını test eder (derin kontrol).
  - Arka plan loop → pgmq'dan export işlerini alıp işler.
  - Metadata enrichment loop → düşük öncelikli arka plan görevi.

Worker down olursa çekirdek sistem (auth, recap, görüntüleme) etkilenmez;
`export_jobs` `queued` kalır, worker ayağa kalkınca kaldığı yerden işler.
"""
from __future__ import annotations

import asyncio
import contextlib
import logging
import logging.config
import os
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Header
from fastapi.responses import JSONResponse

# ─── Structured logging ──────────────────────────────────────────────────────
# Railway'de stdout=INFO, stderr=ERROR ayrımı için JSON-satır formatı.
# Her satır tek JSON: {"time": ..., "level": ..., "logger": ..., "msg": ...}

class _JSONFormatter(logging.Formatter):
    """Tek satır JSON log formatter (Railway severity ayrımı için)."""
    def format(self, record: logging.LogRecord) -> str:
        import json, traceback as tb
        payload: dict[str, Any] = {
            "time": self.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
        }
        if record.exc_info:
            payload["exc"] = tb.format_exception(*record.exc_info)[-1].strip()
        return json.dumps(payload, ensure_ascii=False)


def _setup_logging() -> None:
    fmt = _JSONFormatter()
    # stdout → INFO ve altı
    stdout_h = logging.StreamHandler()
    stdout_h.setLevel(logging.DEBUG)
    stdout_h.setFormatter(fmt)
    # stderr → WARNING ve üzeri (Railway'de bunlar 'error' severity'de görünür)
    import sys
    stderr_h = logging.StreamHandler(sys.stderr)
    stderr_h.setLevel(logging.WARNING)
    stderr_h.setFormatter(fmt)

    root = logging.getLogger()
    root.setLevel(logging.INFO)
    root.handlers.clear()
    root.addHandler(stdout_h)
    root.addHandler(stderr_h)

    # Gürültülü kütüphaneleri sustur
    for noisy in ("httpx", "httpcore", "uvicorn.access"):
        logging.getLogger(noisy).setLevel(logging.WARNING)


_setup_logging()
logger = logging.getLogger("rosso.worker")

# ─── Sabitler ────────────────────────────────────────────────────────────────

POLL_INTERVAL_SECONDS = int(os.environ.get("POLL_INTERVAL", "5"))
METADATA_POLL_INTERVAL_SECONDS = int(os.environ.get("METADATA_POLL_INTERVAL", "30"))
WORKER_ENABLED = os.environ.get("RUN_WORKER", "1") != "0"

# Global durum — /health endpoint'i için
_worker_state: dict[str, Any] = {
    "started_at": None,
    "last_poll_at": None,
    "jobs_processed": 0,
    "jobs_failed": 0,
    "loop_healthy": True,
    "pipeline": None,  # {"job_id", "step", "status", "updated_at"}
}

# Spotify kota tükenince bir sonraki ISRC backfill denemesine kadar beklenecek zaman.
# Bu değer set edilmişse _auto_trigger_pending_backfill startup'ta kuyruğa mesaj atmaz;
# zaten pgmq'da gecikmeli mesaj var demektir.
_spotify_quota_retry_at: float = 0.0


def _set_pipeline_state(job_id: str | None, step: str, status: str) -> None:
    """Process_export ve metadata_loop'tan çağrılır — /health'te görünür."""
    import datetime
    _worker_state["pipeline"] = {
        "job_id": job_id,
        "step": step,
        "status": status,
        "updated_at": datetime.datetime.utcnow().isoformat() + "Z",
    }


# ─── Startup RPC health check ─────────────────────────────────────────────────

def _check_required_rpcs() -> list[str]:
    """Worker'ın bağlı olduğu RPC'lerin canlıda var olup olmadığını kontrol et.

    Eksik RPC varsa net hata loglar — sessiz PGRST202 döngüsünü önler (FAZ G.5).
    """
    required = [
        "export_queue_read", "export_queue_delete", "export_queue_send",
        "metadata_queue_read", "metadata_queue_delete", "metadata_queue_send",
        "insert_tracks_from_play_events", "match_play_events_to_tracks",
    ]
    missing: list[str] = []
    try:
        from app.db import get_client
        client = get_client()
        res = client.rpc("export_queue_read", {"vt": 1}).execute()
        _ = res.data  # 200 OK geldi mi?
    except Exception as e:
        err = str(e)
        if "PGRST202" in err or "Could not find" in err:
            missing.append("export_queue_read")
        else:
            logger.warning("RPC kontrol sırasında beklenmeyen hata: %s", e)
    return missing


# ─── Worker döngüleri ─────────────────────────────────────────────────────────

RECOVERY_WINDOW_MIN = int(os.environ.get("RECOVERY_DEDUP_WINDOW_MIN", "30"))


def _recovery_recently_queued(recovery_queued_at: str | None, now: Any, window_min: int) -> bool:
    """Bu job için son `window_min` dakikada recovery mesajı atılmış mı (idempotency).

    recovery_queued_at NULL → hiç atılmamış → False (atılabilir).
    Son window içinde atılmış → True (atla, mükerrer mesaj üretme).
    Spec §6: bir restart'ta bir job için en fazla bir enrichment mesajı.
    """
    if not recovery_queued_at:
        return False
    from datetime import datetime
    try:
        queued_at = datetime.fromisoformat(recovery_queued_at.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return False
    age_min = (now - queued_at).total_seconds() / 60
    return age_min < window_min


def _mark_recovery_queued(client: Any, job_id: str) -> None:
    """Job'a recovery_queued_at = now damgası vur — mükerrer recovery'yi önler."""
    from datetime import datetime, timezone
    try:
        client.table("export_jobs").update(
            {"recovery_queued_at": datetime.now(timezone.utc).isoformat()}
        ).eq("id", job_id).execute()
    except Exception:  # noqa: BLE001
        logger.warning("recovery_queued_at damgalanamadı (job=%s)", job_id)


def _recover_stale_jobs() -> int:
    """Startup'ta processing/inserting_tracks/matching_events durumunda kalan job'ları
    tespit et, pipeline adımlarına göre kuyruğa geri al.

    Railway deploy'da worker restart olursa yarım kalan job'lar 'processing' veya
    bir pipeline_step'te kalabilir. Stale timeout geçmişse kuyruğa yeni mesaj bırak.
    Dönüş: kurtarılan job sayısı.
    """
    from datetime import datetime, timezone
    from app.db import get_client
    from app.queue import send_message, send_metadata_message

    STALE_MIN = int(os.environ.get("STALE_JOB_TIMEOUT_MIN", "15"))
    recovered = 0
    try:
        client = get_client()
        # Aktif, enrichment eksik tamamlanmış ve ZIP'i hâlâ saklanan başarısız job'ları yakala.
        # status=failed + file_path dolu → ZIP Storage'da duruyor, yeniden denenebilir.
        res = client.table("export_jobs").select(
            "id, user_id, file_path, status, pipeline_step, updated_at, started_at, "
            "recovery_queued_at"
        ).or_(
            "status.in.(processing,queued),"
            "and(status.eq.completed,pipeline_step.neq.enrichment_done),"
            "and(status.eq.failed,file_path.neq.null)"
        ).execute()

        jobs = res.data or []
        now = datetime.now(timezone.utc)

        for job in jobs:
            status = job.get("status")
            step = job.get("pipeline_step", "queued")

            # ── İdempotency guard (spec §6) ───────────────────────────────────
            # Son RECOVERY_WINDOW_MIN dakikada bu job için recovery yapıldıysa atla.
            # Böylece kısa aralıklı restart'lar aynı job için mükerrer mesaj üretmez.
            if _recovery_recently_queued(
                job.get("recovery_queued_at"), now, RECOVERY_WINDOW_MIN
            ):
                logger.info(
                    "RECOVERY: job %s son %d dk içinde zaten kurtarıldı — atlanıyor",
                    job["id"], RECOVERY_WINDOW_MIN,
                )
                continue

            # failed + file_path dolu → Storage'da ZIP gerçekten var mı kontrol et, sonra kuyruğa al
            if status == "failed":
                file_path = job.get("file_path")
                user_id = job.get("user_id")
                job_id = job["id"]
                if file_path and user_id:
                    # Storage'da ZIP var mı? list() ile head benzeri kontrol (download etme)
                    try:
                        from app.config import get_settings as _get_settings
                        _settings = _get_settings()
                        _bucket = _settings.export_bucket
                        # list() path prefix ile — dosya varsa liste dolu, yoksa boş
                        _folder, _, _fname = file_path.rpartition("/")
                        _listed = client.storage.from_(_bucket).list(
                            _folder or "",
                            {"search": _fname, "limit": 1},
                        )
                        _zip_exists = bool(_listed)
                    except Exception:  # noqa: BLE001
                        _zip_exists = False
                        logger.warning("RECOVERY: ZIP varlık kontrolü başarısız (job=%s) — atlanıyor", job_id)

                    if not _zip_exists:
                        # ZIP yok → job işlenemez. Trigger Storage'a gitmesin diye
                        # önce file_path NULL'a çek, sonra sil.
                        try:
                            client.table("export_jobs").update(
                                {"file_path": None}
                            ).eq("id", job_id).execute()
                            client.table("export_jobs").delete().eq("id", job_id).execute()
                            logger.warning(
                                "RECOVERY: failed job ZIP yok, export_jobs'tan silindi: %s", job_id
                            )
                        except Exception:  # noqa: BLE001
                            logger.warning("RECOVERY: job silinemedi (job=%s)", job_id)
                        continue

                    # ZIP var — job'u 'queued'a çek ve kuyruğa al
                    client.table("export_jobs").update({
                        "status": "queued",
                        "pipeline_step": "queued",
                        "error_message": None,
                    }).eq("id", job_id).execute()
                    send_message({"jobId": job_id, "userId": user_id, "path": file_path})
                    _mark_recovery_queued(client, job_id)
                    logger.warning(
                        "RECOVERY: failed job ZIP mevcut, yeniden kuyruğa alındı: %s", job_id
                    )
                    recovered += 1
                continue

            # completed ama enrichment eksik → stale timeout bekleme, hemen tetikle
            if status == "completed" and step != "enrichment_done":
                user_id = job.get("user_id")
                job_id = job["id"]
                if user_id:
                    _quota_delay = max(0, int(_spotify_quota_retry_at - time.time()))
                    send_metadata_message(
                        {
                            "action": "isrc_backfill",
                            "trigger": "recovery_enrichment_missing",
                            "job_id": job_id,
                            "user_id": user_id,
                        },
                        delay_seconds=_quota_delay,
                    )
                    client.table("export_jobs").update(
                        {"pipeline_step": "isrc_backfill"}
                    ).eq("id", job_id).execute()
                    _mark_recovery_queued(client, job_id)
                    if _quota_delay > 0:
                        logger.warning(
                            "RECOVERY: completed job enrichment eksik, isrc_backfill "
                            "%ds sonraya planlandı (kota bekleniyor): %s",
                            _quota_delay, job_id,
                        )
                    else:
                        logger.warning(
                            "RECOVERY: completed job enrichment eksik, isrc_backfill kuyruğa alındı "
                            "(pipeline_step=%s): %s",
                            step, job_id,
                        )
                    recovered += 1
                continue

            updated_raw = job.get("updated_at") or job.get("started_at")
            if not updated_raw:
                continue
            updated_at = datetime.fromisoformat(updated_raw.replace("Z", "+00:00"))
            age_min = (now - updated_at).total_seconds() / 60

            if age_min < STALE_MIN:
                continue  # hâlâ taze — başka bir worker işliyor olabilir

            step = job.get("pipeline_step", "queued")
            job_id = job["id"]
            user_id = job.get("user_id")

            if step in ("queued", "parsing"):
                # ZIP parse yarım kalmış → export kuyruğuna geri al
                file_path = job.get("file_path")
                if file_path and user_id:
                    send_message({"jobId": job_id, "userId": user_id, "path": file_path})
                    _mark_recovery_queued(client, job_id)
                    logger.warning(
                        "RECOVERY: export job kuyruğa geri alındı (step=%s age=%.1fdak): %s",
                        step, age_min, job_id,
                    )
                    recovered += 1

            elif step in ("inserting_tracks", "matching_events"):
                # play_events yazıldı ama tracks/matching yarım kaldı → metadata kuyruğuna
                # isrc_backfill başlatmak yerine önce tracks+matching tamamlanmalı.
                # Bu durumu "completed" e çekerek isrc_backfill'i tetikle.
                if user_id:
                    try:
                        client.rpc("insert_tracks_from_play_events", {"p_user_id": user_id}).execute()
                        client.rpc("match_play_events_to_tracks", {"p_user_id": user_id}).execute()
                        client.table("export_jobs").update({
                            "status": "completed",
                            "pipeline_step": "isrc_backfill",
                        }).eq("id", job_id).execute()
                        _quota_delay = max(0, int(_spotify_quota_retry_at - time.time()))
                        send_metadata_message(
                            {
                                "action": "isrc_backfill",
                                "trigger": "recovery",
                                "job_id": job_id,
                                "user_id": user_id,
                            },
                            delay_seconds=_quota_delay,
                        )
                        _mark_recovery_queued(client, job_id)
                        logger.warning(
                            "RECOVERY: tracks+matching tamamlandı, isrc_backfill %s kuyruğa alındı (step=%s): %s",
                            f"{_quota_delay}s sonraya planlandı" if _quota_delay > 0 else "hemen",
                            step, job_id,
                        )
                        recovered += 1
                    except Exception:
                        logger.exception("RECOVERY: tracks+matching tamamlanamadı: %s", job_id)

            elif step == "isrc_backfill":
                # ISRC backfill yarım kaldı → metadata kuyruğuna yeniden al
                if user_id:
                    _quota_delay = max(0, int(_spotify_quota_retry_at - time.time()))
                    send_metadata_message(
                        {
                            "action": "isrc_backfill",
                            "trigger": "recovery",
                            "job_id": job_id,
                            "user_id": user_id,
                        },
                        delay_seconds=_quota_delay,
                    )
                    _mark_recovery_queued(client, job_id)
                    if _quota_delay > 0:
                        logger.warning(
                            "RECOVERY: isrc_backfill %ds sonraya planlandı (kota bekleniyor): %s",
                            _quota_delay, job_id,
                        )
                    else:
                        logger.warning(
                            "RECOVERY: isrc_backfill yeniden kuyruğa alındı: %s", job_id
                        )
                    recovered += 1

    except Exception:
        logger.exception("RECOVERY: stale job taraması başarısız")

    if recovered:
        logger.info("RECOVERY: %d stale job kurtarıldı", recovered)
    else:
        logger.info("RECOVERY: stale job yok")
    return recovered


def _auto_trigger_pending_backfill() -> None:
    """Worker boot'ta: isrc IS NULL olan track varsa ve Spotify kotası dolmamışsa
    otomatik olarak bir backfill mesajı kuyruğa al.

    Bu fonksiyon _recover_stale_jobs()'u tamamlar — export_job kaydından bağımsız
    olarak DB durumuna bakarak eksik ISRC'leri yakalayan güvenlik ağıdır.

    Kota tükenince pgmq'da gecikmeli mesaj zaten bırakılmıştır; _spotify_quota_retry_at
    bayrağı set edilmişse (aynı process içinde) tekrar mesaj atılmaz.
    """
    # Kota bekleme süresi dolmadıysa startup'ta yeniden mesaj atma — pgmq'da zaten var.
    if time.time() < _spotify_quota_retry_at:
        remaining = int(_spotify_quota_retry_at - time.time())
        logger.info(
            "STARTUP BACKFILL: Spotify kotası bekleme süresi dolmadı "
            "(kalan ~%d saniye / ~%d saat) — startup tetikleme atlandı",
            remaining, remaining // 3600,
        )
        return

    try:
        from app.db import get_client
        from app.queue import send_metadata_message

        client = get_client()

        # isrc NULL olan track sayısını say
        res = client.table("tracks").select("id", count="exact").is_("isrc", "null").neq("spotify_id", None).execute()
        pending_count = res.count or 0

        if pending_count == 0:
            logger.info("STARTUP BACKFILL: Tüm track'ler zaten enriched — isrc_backfill gerekmez")
            return

        logger.warning(
            "STARTUP BACKFILL: %d track ISRC eksik — isrc_backfill kuyruğa alınıyor",
            pending_count,
        )
        send_metadata_message({
            "action": "isrc_backfill",
            "trigger": "startup_auto_detect",
            "pending_count": pending_count,
        })
        logger.info("STARTUP BACKFILL: isrc_backfill mesajı gönderildi")
    except Exception:
        logger.exception("STARTUP BACKFILL: otomatik tetikleme başarısız — sonraki restart'ta yeniden denenecek")


def _probe_spotify_quota() -> None:
    """Startup'ta Spotify API'ye tek bir token isteği gönder; 429 gelirse
    _spotify_quota_retry_at bayrağını set et — recovery gecikmeli çalışır.

    Bu, process restart sonrası bellek bayrağının sıfırlanma sorununu çözer:
    worker yeniden başlayınca kota durumunu DB'ye sormak yerine doğrudan API'den öğrenir.
    """
    global _spotify_quota_retry_at
    try:
        from app.config import get_settings
        from app.services.spotify_lookup import _get_access_token, _MAX_RETRY_AFTER
        import httpx

        settings = get_settings()
        if not settings.spotify_client_id or not settings.spotify_client_secret:
            logger.info("QUOTA PROBE: Spotify credentials yok — atlıyor")
            return

        with httpx.Client(timeout=10.0) as http:
            token = _get_access_token(
                settings.spotify_client_id,
                settings.spotify_client_secret,
                http,
            )
            if token:
                # Token başarıyla alındı → kota açık
                logger.info("QUOTA PROBE: Spotify token alındı — kota açık")
                _spotify_quota_retry_at = 0.0
            else:
                # Token alınamadı (429 içi SpotifyQuotaExhausted yakalandı) → kota dolu
                _retry_delay = max(3600, min(86400, int(_MAX_RETRY_AFTER * 10)))
                _spotify_quota_retry_at = time.time() + _retry_delay
                logger.warning(
                    "QUOTA PROBE: Spotify token alınamadı — kota dolu varsayıldı, "
                    "%ds (%dh) boyunca isrc_backfill erteleniyor",
                    _retry_delay, _retry_delay // 3600,
                )
    except Exception:
        logger.warning("QUOTA PROBE: Spotify kota kontrolü başarısız — kota açık varsayılıyor")


async def _worker_loop() -> None:
    """pgmq'yı poll eder; iş varsa işler, yoksa kısa uyur."""
    logger.info("Export worker döngüsü başlatılıyor (poll=%ss)", POLL_INTERVAL_SECONDS)

    # Startup'ta yarım kalan job'ları kurtar (probe öncesi — health check'i bloke etmez)
    recovered = await asyncio.to_thread(_recover_stale_jobs)
    if recovered:
        logger.info("Startup recovery: %d job kurtarıldı", recovered)

    # Startup ISRC backfill kontrolü:
    # Eğer DB'de isrc IS NULL olan track varsa ama metadata kuyruğu boşsa,
    # önceki bir worker run'ında kuyruğa alınamadan sona eren bir pipeline var demektir.
    # _recover_stale_jobs() completed+enrichment_done olmayan job'ları zaten yakalıyor;
    # ama hiç export_job kaydı yokken track eklenmiş edge case'i için ek güvenlik ağı.
    await asyncio.to_thread(_auto_trigger_pending_backfill)

    # Startup RPC kontrolü (FAZ G.5)
    missing = await asyncio.to_thread(_check_required_rpcs)
    if missing:
        logger.error(
            "STARTUP HATA: Gerekli RPC'ler canlı DB'de bulunamadı: %s — "
            "Migration uygulandı mı? Worker işleme başlayamaz.",
            missing,
        )
        _worker_state["loop_healthy"] = False
        return

    try:
        from app.queue import read_message, delete_message
        from app.jobs.process_export import process_export
        logger.info("Export worker kütüphaneleri yüklendi")
    except Exception as e:
        logger.error("Export worker başlatılamadı, kritik import hatası: %s", e)
        _worker_state["loop_healthy"] = False
        return

    _worker_state["started_at"] = time.time()

    while True:
        try:
            _worker_state["last_poll_at"] = time.time()
            msg = await asyncio.to_thread(read_message)
            if msg is None:
                await asyncio.sleep(POLL_INTERVAL_SECONDS)
                continue

            job_id = msg["message"].get("jobId", "?")
            logger.info("Export işi alındı: msg_id=%s job_id=%s", msg["msg_id"], job_id)
            _set_pipeline_state(job_id, "parsing", "running")
            t0 = time.time()
            await asyncio.to_thread(process_export, msg["message"])
            await asyncio.to_thread(delete_message, msg["msg_id"])
            elapsed = round(time.time() - t0, 1)
            _worker_state["jobs_processed"] += 1
            _set_pipeline_state(job_id, "completed", "done")
            logger.info(
                "Export işi tamamlandı: msg_id=%s job_id=%s elapsed=%ss",
                msg["msg_id"], job_id, elapsed,
            )
        except Exception:
            _worker_state["jobs_failed"] += 1
            logger.exception("Export işlenirken hata; döngü devam ediyor")
            await asyncio.sleep(POLL_INTERVAL_SECONDS)


async def _metadata_loop() -> None:
    """Metadata enrichment kuyruğunu poll eder (düşük öncelik)."""
    # _spotify_quota_retry_at hem okunur (satır içi kota kontrolü) hem yazılır
    # (kota tükenince). Python global deklarasyonu ilk kullanımdan önce gelmeli.
    global _spotify_quota_retry_at
    logger.info("Metadata worker döngüsü başlatılıyor (poll=%ss)", METADATA_POLL_INTERVAL_SECONDS)

    try:
        from app.queue import read_metadata_message, delete_metadata_message
        logger.info("Metadata worker kütüphaneleri yüklendi")
    except Exception as e:
        logger.error("Metadata worker başlatılamadı: %s", e)
        return

    # Spotify kota durumunu başlangıçta öğren — döngüye girmeden önce
    await asyncio.to_thread(_probe_spotify_quota)

    while True:
        try:
            msg = await asyncio.to_thread(read_metadata_message)
            if msg is None:
                await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)
                continue

            action = msg["message"].get("action", "enrich_genres")
            logger.info("Metadata enrichment işi başlıyor: msg_id=%s action=%s", msg["msg_id"], action)
            try:
                from app.config import get_settings
                import httpx
                from app.db import get_client

                settings = get_settings()

                if action == "isrc_backfill" and time.time() < _spotify_quota_retry_at:
                    # Kota henüz dolmamış — mesajı tüket, gecikmeli yenisini bırak ve atla.
                    remaining = int(_spotify_quota_retry_at - time.time())
                    logger.warning(
                        "isrc_backfill atlandı — Spotify kotası bekleniyor (~%ds / ~%dh). "
                        "msg_id=%s gecikmeli yeniden kuyruğa alınıyor.",
                        remaining, remaining // 3600, msg["msg_id"],
                    )
                    try:
                        from app.queue import send_metadata_message
                        send_metadata_message(
                            {"action": "isrc_backfill", "trigger": "quota_skip_requeue",
                             **{k: v for k, v in msg["message"].items() if k != "trigger"}},
                            delay_seconds=remaining + 60,
                        )
                    except Exception:
                        logger.warning("Kota skip: yeniden kuyruğa alınamadı")
                    # finally bloğu mesajı siler — döngü devam eder
                elif action == "isrc_backfill":
                    # ISRC backfill: Spotify API → ISRC + metadata → Deezer genre zinciri
                    from app.services.isrc_backfill import run_isrc_backfill

                    _msg_job_id  = msg["message"].get("job_id")
                    _msg_user_id = msg["message"].get("user_id")
                    _set_pipeline_state(_msg_job_id, "isrc_backfill", "running")

                    def _run_backfill() -> dict[str, int]:
                        client = get_client()
                        with httpx.Client(
                            limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
                            timeout=httpx.Timeout(15.0),
                        ) as http:
                            return run_isrc_backfill(
                                client, http,
                                spotify_client_id=settings.spotify_client_id or "",
                                spotify_client_secret=settings.spotify_client_secret or "",
                                lastfm_api_key=settings.lastfm_api_key,
                                batch_limit=2000,
                                job_id=_msg_job_id,
                                user_id=_msg_user_id,
                            )

                    result = await asyncio.to_thread(_run_backfill)
                    logger.info("ISRC backfill sonucu: %s", result)
                    _set_pipeline_state(_msg_job_id, "isrc_backfill", "done")

                    # Kota tükenirse kalan track'ler için gecikmeli yeni mesaj bırak.
                    # Spotify Retry-After ~23000-24000s (≈6.6 saat) döndürüyor; bu değeri
                    # _MAX_RETRY_AFTER cap'inden okuyarak bir sonraki denemeyi planlıyoruz.
                    # Minimum bekleme 1 saat — absürt küçük cap ayarlanmış olsa bile körü
                    # körüne döngüyü önler.
                    if result.get("quota_exhausted"):
                        try:
                            from app.queue import send_metadata_message
                            from app.services.spotify_lookup import _MAX_RETRY_AFTER

                            # Retry-After cap'in 10 katı kadar bekle (cap saniyeydi, kota
                            # zaten aşıldığı için gerçek bekleme bu değerin çok üzerinde).
                            # Minimum 3600s (1 saat), maksimum 86400s (24 saat).
                            _retry_delay = max(3600, min(86400, int(_MAX_RETRY_AFTER * 10)))
                            send_metadata_message(
                                {
                                    "action": "isrc_backfill",
                                    "trigger": "quota_retry",
                                },
                                delay_seconds=_retry_delay,
                            )
                            # Bellek bayrağı — aynı process restart olmadan tekrar tetiklemeyi önler
                            # (global deklarasyonu fonksiyon başında — Python kuralı)
                            _spotify_quota_retry_at = time.time() + _retry_delay
                            logger.warning(
                                "Kota tükendi — ISRC backfill %d saniye (%d saat) sonraya planlandı",
                                _retry_delay, _retry_delay // 3600,
                            )
                        except Exception:
                            logger.warning("ISRC backfill yeniden kuyruğa alınamadı")

                    # Genre enrichment ARTIK ayrı bir mesajla tetiklenir (spec §5).
                    # ISRC turu yeni ISRC ürettiyse genre'yı bağımsız kuyruğa al —
                    # Spotify kotası bitse bile genre (Deezer/MB/LastFM) çalışmaya devam eder.
                    if result.get("should_trigger_genre"):
                        try:
                            from app.queue import send_metadata_message
                            send_metadata_message({
                                "action": "enrich_genres",
                                "trigger": "isrc_complete",
                                "job_id": _msg_job_id,
                                "user_id": _msg_user_id,
                            })
                            logger.info(
                                "Genre enrichment kuyruğa alındı (isrc sonrası, job=%s)", _msg_job_id
                            )
                        except Exception:
                            logger.warning(
                                "Genre enrichment kuyruğa alınamadı (job=%s) — recovery yakalar",
                                _msg_job_id,
                            )

                else:
                    # enrich_genres: Deezer→MusicBrainz→Last.fm, ISRC'li tracks için.
                    # genres IS NULL ile doğal idempotent — işlenen track filtreden düşer,
                    # bu yüzden ISRC'deki gibi cursor gerekmez (spec §5 nüansı, YAGNI).
                    from app.services.deezer_enrichment import run_genre_enrichment_batch

                    _g_job_id  = msg["message"].get("job_id")
                    _g_user_id = msg["message"].get("user_id")
                    _set_pipeline_state(_g_job_id, "genre_enrichment", "running")

                    def _run_deezer() -> dict[str, int]:
                        client = get_client()
                        with httpx.Client(
                            limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
                            timeout=httpx.Timeout(10.0),
                        ) as http:
                            return run_genre_enrichment_batch(
                                client, http,
                                lastfm_api_key=settings.lastfm_api_key,
                                batch_limit=1000,
                            )

                    result = await asyncio.to_thread(_run_deezer)
                    logger.info("Deezer genre enrichment sonucu: %s", result)
                    _set_pipeline_state(_g_job_id, "genre_enrichment", "done")

                    # Genre turu bitti — bu export job'unun tüm pipeline'ı tamamlandı.
                    # pipeline_step=enrichment_done ile recovery bir daha bu job'a dokunmaz.
                    if _g_job_id:
                        try:
                            get_client().table("export_jobs").update(
                                {"pipeline_step": "enrichment_done"}
                            ).eq("id", _g_job_id).execute()
                            logger.info("Pipeline tamamlandı — enrichment_done (job=%s)", _g_job_id)
                        except Exception:
                            logger.warning("enrichment_done işaretlenemedi (job=%s)", _g_job_id)
            except Exception:
                logger.exception("Metadata enrichment hatası; döngü devam ediyor")
            finally:
                await asyncio.to_thread(delete_metadata_message, msg["msg_id"])
        except Exception:
            logger.exception("Metadata işi hatası; döngü devam ediyor")
            await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)


# ─── FastAPI lifespan ─────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(fastapi_app: FastAPI) -> AsyncIterator[None]:
    tasks: list[asyncio.Task[None]] = []
    if WORKER_ENABLED:
        tasks.append(asyncio.create_task(_worker_loop()))
        tasks.append(asyncio.create_task(_metadata_loop()))
        logger.info("Worker döngüleri başlatıldı (export + metadata)")
    else:
        logger.info("RUN_WORKER=0 — arka plan döngüleri kapalı (test modu)")
    try:
        yield
    finally:
        for task in tasks:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
        logger.info("Worker döngüleri durduruldu")


app = FastAPI(title="Rosso Worker", version="0.2.0", lifespan=lifespan)


# ─── Health endpoints ─────────────────────────────────────────────────────────

@app.get("/health")
def health() -> dict[str, Any]:
    """Shallow health check — Railway restart policy için (hızlı, DB'ye gitmiyor)."""
    uptime = None
    if _worker_state["started_at"]:
        uptime = round(time.time() - _worker_state["started_at"])
    last_poll_ago = None
    if _worker_state["last_poll_at"]:
        last_poll_ago = round(time.time() - _worker_state["last_poll_at"])

    # Pipeline durumu: son job'un pipeline_step ve status bilgisi (DB'ye gitmez, bellek)
    pipeline_info = _worker_state.get("pipeline")  # set by _update_pipeline_state() below

    return {
        "status": "ok" if _worker_state["loop_healthy"] else "degraded",
        "service": "rosso-worker",
        "worker_enabled": WORKER_ENABLED,
        "loop_healthy": _worker_state["loop_healthy"],
        "uptime_seconds": uptime,
        "last_poll_seconds_ago": last_poll_ago,
        "jobs_processed": _worker_state["jobs_processed"],
        "jobs_failed": _worker_state["jobs_failed"],
        "pipeline": pipeline_info,
    }


@app.get("/health/pipeline")
def health_pipeline(x_internal_token: str | None = Header(default=None)) -> JSONResponse:
    """Pipeline durumu — DB'den son 5 job'u gerçek zamanlı döner.

    Internal-only endpoint: INTERNAL_API_TOKEN env değişkeniyle korunur.
    Header: X-Internal-Token: <token>
    """
    _expected = os.environ.get("INTERNAL_API_TOKEN", "")
    if not _expected or x_internal_token != _expected:
        return JSONResponse({"error": "Unauthorized"}, status_code=401)
    try:
        from app.db import get_client
        client = get_client()
        res = client.table("export_jobs").select(
            "id, status, pipeline_step, total_events, processed_events, matched_events, "
            "created_at, started_at, completed_at"
        ).order("created_at", desc=True).limit(5).execute()

        jobs = res.data or []

        # Her job için son pipeline_event'i de ekle
        enriched = []
        for job in jobs:
            try:
                pe_res = client.table("pipeline_events").select(
                    "step, status, duration_ms, counts, error, created_at"
                ).eq("job_id", job["id"]).order("created_at", desc=True).limit(10).execute()
                job["pipeline_events"] = pe_res.data or []
            except Exception:
                job["pipeline_events"] = []
            enriched.append(job)

        return JSONResponse({
            "status": "ok",
            "jobs": enriched,
        })
    except Exception as e:
        logger.error("Pipeline health check başarısız: %s", e)
        return JSONResponse({"status": "error", "error": str(e)}, status_code=503)


@app.get("/health/ready")
def health_ready() -> JSONResponse:
    """Deep health check — Supabase bağlantısını test eder.

    Railway'de bu endpoint'e health check bağlama: daha yavaş ama gerçek.
    """
    try:
        from app.db import get_client
        client = get_client()
        client.table("export_jobs").select("id").limit(1).execute()
        return JSONResponse({"status": "ready", "db": "ok"})
    except Exception as e:
        logger.error("Deep health check başarısız: %s", e)
        return JSONResponse({"status": "not_ready", "db": str(e)}, status_code=503)


# ─── YT Music router ──────────────────────────────────────────────────────────

try:
    from app.routers.ytmusic_router import router as yt_router
    app.include_router(yt_router)
except Exception as e:
    logger.error("YT Router yüklenirken hata: %s", e)


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False, log_level="info")
