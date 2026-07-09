"""Recap üretim cron — aylık (§9 rollover) + export-sonrası backfill.
Railway: python -m app.cron.recap_refresh.

play_events'i olan her kullanıcı için build_recap RPC'sini çağırır:
live (bu ay + bu yıl) her çalışmada güncellenir; geçmiş dönemler yalnız
yoksa üretilir (idempotent frozen backfill).
"""
from __future__ import annotations

import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.recap_refresh")


def main() -> int:
    from app.db import get_client
    from app.pipeline.recap_runner import run_recap_refresh
    from app.services import run_log

    client = get_client()

    try:
        result = run_recap_refresh(client)
        logger.info(
            '{"run":"recap_refresh","status":"%s","users":%d,"built":%d,"errors":%d}',
            result["outcome"], result.get("users_processed", 0),
            result.get("recaps_built", 0), result.get("errors", 0),
        )
        run_log.record_run(client, "recap_refresh", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Recap refresh cron başarısız")
        run_log.record_run(client, "recap_refresh", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
