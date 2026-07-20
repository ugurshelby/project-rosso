"""YT Music beğenilen video sync cron — günde 1, resmi API.
Railway: python -m app.cron.ytmusic_liked."""
from __future__ import annotations

import logging
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.ytmusic_liked")


def main() -> int:
    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.ytmusic_liked_runner import run_one_ytmusic_liked_sync
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    crypto_key = getattr(settings, "token_encryption_key", "") or ""

    try:
        with httpx.Client(timeout=15) as http:
            result = run_one_ytmusic_liked_sync(client, http, crypto_key)
        logger.info(
            '{"run":"ytmusic_liked","status":"%s","events":%d,"errors":%d}',
            result["outcome"], result.get("events_written", 0), result.get("errors", 0),
        )
        # Sebep pipeline_runs.error'a taşınır (2026-07-20 denetimi: 8 gündür
        # "hata" görünüyordu ama sebep alanı boştu, system_logs'a ayrıca
        # bakmadan anlaşılmıyordu).
        run_log.record_run(client, "ytmusic_liked", outcome=result["outcome"],
                           stats=result, error=result.get("error_reason"))
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("YT Music liked sync başarısız")
        run_log.record_run(client, "ytmusic_liked", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
