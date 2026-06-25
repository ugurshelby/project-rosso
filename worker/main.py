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

from fastapi import FastAPI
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

async def _worker_loop() -> None:
    """pgmq'yı poll eder; iş varsa işler, yoksa kısa uyur."""
    logger.info("Export worker döngüsü başlatılıyor (poll=%ss)", POLL_INTERVAL_SECONDS)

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
            t0 = time.time()
            await asyncio.to_thread(process_export, msg["message"])
            await asyncio.to_thread(delete_message, msg["msg_id"])
            elapsed = round(time.time() - t0, 1)
            _worker_state["jobs_processed"] += 1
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
    logger.info("Metadata worker döngüsü başlatılıyor (poll=%ss)", METADATA_POLL_INTERVAL_SECONDS)

    try:
        from app.queue import read_metadata_message, delete_metadata_message
        logger.info("Metadata worker kütüphaneleri yüklendi")
    except Exception as e:
        logger.error("Metadata worker başlatılamadı: %s", e)
        return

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

                if action == "isrc_backfill":
                    # ISRC backfill: Spotify API → ISRC + metadata → Deezer genre zinciri
                    from app.services.isrc_backfill import run_isrc_backfill

                    _msg_job_id  = msg["message"].get("job_id")
                    _msg_user_id = msg["message"].get("user_id")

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
                                batch_limit=500,
                                job_id=_msg_job_id,
                                user_id=_msg_user_id,
                            )

                    result = await asyncio.to_thread(_run_backfill)
                    logger.info("ISRC backfill sonucu: %s", result)

                    # Kota tükenirse kalan track'ler için yeni mesaj bırak
                    if result.get("quota_exhausted"):
                        try:
                            from app.queue import send_metadata_message
                            send_metadata_message({
                                "action": "isrc_backfill",
                                "trigger": "quota_retry",
                            })
                            logger.info("Kota tükendi — ISRC backfill yeniden kuyruğa alındı")
                        except Exception:
                            logger.warning("ISRC backfill yeniden kuyruğa alınamadı")

                else:
                    # enrich_genres: Deezer→MusicBrainz→Last.fm, ISRC'li tracks için
                    from app.services.deezer_enrichment import run_genre_enrichment_batch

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

    return {
        "status": "ok" if _worker_state["loop_healthy"] else "degraded",
        "service": "rosso-worker",
        "worker_enabled": WORKER_ENABLED,
        "loop_healthy": _worker_state["loop_healthy"],
        "uptime_seconds": uptime,
        "last_poll_seconds_ago": last_poll_ago,
        "jobs_processed": _worker_state["jobs_processed"],
        "jobs_failed": _worker_state["jobs_failed"],
    }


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
