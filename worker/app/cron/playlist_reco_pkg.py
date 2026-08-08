"""Playlist öneri paketi cron'u (Aşama 3 · paket #7 — SON PAKET).

Railway: python -m app.cron.playlist_reco_pkg  ·  GÜNLÜK

`playlist_reco_pkg` tablosunu doldurur. `/playlists/[id]` öneri bölümünü besler.

⚠ Yedi paket cron'unun sonuncusu — KARIŞTIRMA:
    taste_pkg         → user_taste_pkg:     tür dağılımı + kronotip   (/taste)
    pattern_pkg       → user_pattern_pkg:   saatlik + platform        (/dashboard)
    stats_pkg         → user_stats_pkg:     StatBar + tür haritası
    period_pkg        → user_period_pkg:    Dinlemelerim top listeleri
    mood_pkg          → mood_pkg:           an listeleri, 5 mood      (/mood/[key])
    playlist_reco_pkg → playlist_reco_pkg:  öneriler   (/playlists/[id])
    journey_pkg       → journey_year_pkg:   yıl kartları              (/journey)

⚠ EN PAHALI TEK PAKET: her biri ~6 sn. `last_viewed_at` süzgeci (son 30 gün)
bu yüzden ZORUNLU — 113 playlist × 6 sn = 11 dakika yerine bugün ~6 saniye.
Runner ayrıca `MAX_PACKAGES_PER_RUN = 40` tavanı taşıyor.

Runner tazelik kontrolü yapıyor (20 saat), yani günlük tetiklemek güvenli.
"""
from __future__ import annotations

import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.playlist_reco_pkg")


def main() -> int:
    from app.db import get_client
    from app.pipeline.playlist_reco_pkg_runner import run_playlist_reco_pkg
    from app.services import run_log

    client = get_client()
    try:
        result = run_playlist_reco_pkg(client)
        logger.info(
            '{"run":"playlist_reco_pkg","status":"%s","packages":%d,"skipped":%d,'
            '"empty":%d,"errors":%d,"capped":%d}',
            result["outcome"],
            result.get("packages_written", 0),
            result.get("skipped", 0),
            result.get("empty", 0),
            result.get("errors", 0),
            result.get("capped", 0),
        )
        run_log.record_run(
            client, "playlist_reco_pkg", outcome=result["outcome"], stats=result
        )
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Playlist öneri paket cron'u başarısız")
        run_log.record_run(
            client, "playlist_reco_pkg", outcome="error", error=str(exc)[:500]
        )
        return 1


if __name__ == "__main__":
    sys.exit(main())
