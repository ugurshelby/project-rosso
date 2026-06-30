"""Enrichment cron entry — cooldown bak, 1 genre batch işle, çık.
Railway: python -m app.cron.enrichment."""
from __future__ import annotations

import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.enrichment")


def main() -> int:
    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.genre_runner import run_one_genre_batch
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    try:
        result = run_one_genre_batch(client, settings, batch_limit=150)
        logger.info(
            '{"run":"enrichment","status":"%s","processed":%d,"updated":%d}',
            result["outcome"], result.get("processed", 0), result.get("updated", 0),
        )
        run_log.record_run(client, "enrichment", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Enrichment başarısız")
        run_log.record_run(client, "enrichment", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
