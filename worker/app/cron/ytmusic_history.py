"""YT Music history sync cron — günde 1, ytmusicapi (throttle'lı, okuma-only).
Railway: python -m app.cron.ytmusic_history."""
from __future__ import annotations

import logging
import os
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.ytmusic_history")

WORKER_URL = os.environ.get("WORKER_URL", "http://localhost:8000")


def main() -> int:
    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.ytmusic_history_runner import run_one_ytmusic_history_sync
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    crypto_key = getattr(settings, "token_encryption_key", "") or ""

    try:
        with httpx.Client(timeout=60) as http:
            result = run_one_ytmusic_history_sync(client, WORKER_URL, http, crypto_key)
        logger.info(
            '{"run":"ytmusic_history","status":"%s","events":%d,"errors":%d}',
            result["outcome"], result.get("events_written", 0), result.get("errors", 0),
        )
        # Sebep pipeline_runs.error'a taşınır — panelde "hata" görünüp sebebi
        # boş kalmasın (2026-07-20 denetimi: 8 gün sebepsiz kırmızı).
        run_log.record_run(client, "ytmusic_history", outcome=result["outcome"],
                           stats=result, error=result.get("error_reason"))
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("YT Music history sync başarısız")
        run_log.record_run(client, "ytmusic_history", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
