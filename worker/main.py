"""Rosso worker — FastAPI uygulaması + arka plan iş döngüsü.

Sorumluluklar:
  - GET /health → ayakta mı kontrolü (Railway/Render health check).
  - Arka plan loop → pgmq'dan export işlerini alıp işler.
  - (Faz 5) ytmusicapi servis endpoint'leri buraya eklenecek.

Worker down olursa çekirdek sistem (auth, recap, görüntüleme) etkilenmez;
`export_jobs` `queued` kalır, worker ayağa kalkınca kaldığı yerden işler.
"""
from __future__ import annotations

import asyncio
import contextlib
import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("rosso.worker")

POLL_INTERVAL_SECONDS = 5
METADATA_POLL_INTERVAL_SECONDS = 30  # Arka plan — düşük öncelik
# Arka plan döngüsü yalnızca açıkça etkinleştirilince koşar (test/CI'da kapalı).
WORKER_ENABLED = os.environ.get("RUN_WORKER", "1") != "0"


async def _worker_loop() -> None:
    """pgmq'yı poll eder; iş varsa işler, yoksa kısa uyur."""
    # Geç import: DB/config olmadan da /health ayakta kalsın.
    from app.queue import read_message, delete_message
    from app.jobs.process_export import process_export

    logger.info("Worker döngüsü başladı (poll %ss)", POLL_INTERVAL_SECONDS)
    while True:
        try:
            msg = await asyncio.to_thread(read_message)
            if msg is None:
                await asyncio.sleep(POLL_INTERVAL_SECONDS)
                continue
            logger.info("İş alındı: msg_id=%s", msg["msg_id"])
            await asyncio.to_thread(process_export, msg["message"])
            await asyncio.to_thread(delete_message, msg["msg_id"])
            logger.info("İş tamamlandı: msg_id=%s", msg["msg_id"])
        except Exception:  # noqa: BLE001 — loop hiçbir işte ölmemeli
            logger.exception("İş işlenirken hata; döngü devam ediyor")
            await asyncio.sleep(POLL_INTERVAL_SECONDS)


async def _metadata_loop() -> None:
    """Metadata enrichment kuyruğunu poll eder (düşük öncelik, 30s aralık).

    Export loop'dan izole — metadata job'ları export'u asla bloke etmez.
    """
    from app.queue import read_metadata_message, delete_metadata_message

    logger.info("Metadata enrichment döngüsü başladı (poll %ss)", METADATA_POLL_INTERVAL_SECONDS)
    while True:
        try:
            msg = await asyncio.to_thread(read_metadata_message)
            if msg is None:
                await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)
                continue
            logger.warning(
                "Metadata işi alındı ama işleyici henüz yok (Faz 4.5); "
                "mesaj kuyrukta bırakıldı: msg_id=%s",
                msg["msg_id"],
            )
            # Faz 4.5'te process_metadata_enrichment buraya eklenir ve
            # başarı sonrası delete_metadata_message çağrılır.
            # Şimdilik visibility timeout dolunca mesaj yeniden görünür.
            await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)
        except Exception:  # noqa: BLE001
            logger.exception("Metadata işi hatası; döngü devam ediyor")
            await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(fastapi_app: FastAPI) -> AsyncIterator[None]:
    # Başlangıç: worker döngülerini (etkinse) başlat
    tasks: list[asyncio.Task[None]] = []
    if WORKER_ENABLED:
        tasks.append(asyncio.create_task(_worker_loop()))
        tasks.append(asyncio.create_task(_metadata_loop()))
    else:
        logger.info("RUN_WORKER=0 — arka plan döngüleri kapalı (test modu)")
    try:
        yield
    finally:
        # Kapanış: tüm döngüleri temiz durdur
        for task in tasks:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task


app = FastAPI(title="Rosso Worker", version="0.1.0", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "rosso-worker"}


# YT Music endpoint'leri (Faz 5)
from app.routers.ytmusic_router import router as yt_router  # noqa: E402
app.include_router(yt_router)
