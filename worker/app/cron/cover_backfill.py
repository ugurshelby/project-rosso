"""Kapak dolgusu cron entry — image_url'i boş track'lere Spotify kapağı.
Railway: python -m app.cron.cover_backfill.

⚠ Bu cron gerçek Spotify istekleri atar (§1.6). Railway'de servisi Efendim'in
onayı/gözetimiyle kurulur — küçük batch + zaman bütçesi ile turlar hâlinde
ilerler, tek gecede binlerce istek atmaz.
"""
from __future__ import annotations

import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.cover_backfill")


def main() -> int:
    import httpx

    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.cover_backfill_runner import run_cover_backfill
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    try:
        with httpx.Client(timeout=15) as http:
            result = run_cover_backfill(
                client, settings, http, batch_limit=100, time_budget_s=200.0
            )
        logger.info(
            '{"run":"cover_backfill","status":"%s","processed":%d,"updated":%d,"skipped":%d,"quota_hit":%s}',
            result["outcome"], result.get("processed", 0), result.get("updated", 0),
            result.get("skipped", 0), result.get("quota_hit", False),
        )
        run_log.record_run(client, "cover_backfill", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Kapak dolgusu başarısız")
        run_log.record_run(client, "cover_backfill", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
