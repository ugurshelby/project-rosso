"""Playlist A→B senkron cron — günde 1 (02:00), sync_rules işler.
Railway: python -m app.cron.nightly_sync_cron."""
from __future__ import annotations

import asyncio
import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.nightly_sync")


def main() -> int:
    from app.db import get_client
    from app.jobs.nightly_sync import run_nightly_sync
    from app.services import run_log

    client = get_client()
    try:
        result = asyncio.run(run_nightly_sync())
        logger.info('{"run":"nightly_sync","status":"%s"}', result.get("outcome", "unknown"))
        run_log.record_run(client, "nightly_sync", outcome=result.get("outcome", "unknown"), stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Nightly sync cron başarısız")
        run_log.record_run(client, "nightly_sync", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
