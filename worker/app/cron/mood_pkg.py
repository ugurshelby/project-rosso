"""Mood (an) listeleri paketi cron'u (Aşama 3 · paket #6).

Railway: python -m app.cron.mood_pkg  ·  GÜNLÜK

`mood_pkg` tablosunu doldurur: beş sabit an için 50'şer şarkı.
`/mood/[key]` detay sayfasını besler.

⚠ Diğer paket cron'larıyla KARIŞTIRMA — altısı ayrı iş:
    taste_pkg   → user_taste_pkg:   tür dağılımı + kronotip        (/taste)
    pattern_pkg → user_pattern_pkg: saatlik dağılım + platform     (/dashboard)
    stats_pkg   → user_stats_pkg:   StatBar sayımları + tür haritası
    period_pkg  → user_period_pkg:  Dinlemelerim top listeleri     (/dashboard)
    mood_pkg    → mood_pkg:         an listeleri, 5 mood           (/mood/[key])
    journey_pkg → journey_year_pkg: yıl kartları + kapaklar        (/journey)

⚠ Bu cron kullanıcı başına BEŞ paket yazar — Aşama 3'ün en pahalı gece yükü.
Bugün 3 kullanıcı = 15 paket. 10.000 kullanıcıda 50.000 olur; kuyruk/batch
gerekliliği ölçekte burada başlar.

Runner tazelik kontrolü yapıyor (20 saat), yani günlük tetiklemek güvenli:
aynı gün ikinci kez koşarsa hiçbir kullanıcı yeniden hesaplanmaz.
"""
from __future__ import annotations

import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.mood_pkg")


def main() -> int:
    from app.db import get_client
    from app.pipeline.mood_pkg_runner import run_mood_pkg
    from app.services import run_log

    client = get_client()
    try:
        result = run_mood_pkg(client)
        logger.info(
            '{"run":"mood_pkg","status":"%s","users":%d,"moods":%d,"skipped":%d,'
            '"empty":%d,"errors":%d}',
            result["outcome"],
            result.get("users_processed", 0),
            result.get("moods_written", 0),
            result.get("skipped", 0),
            result.get("empty", 0),
            result.get("errors", 0),
        )
        run_log.record_run(client, "mood_pkg", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Mood paket cron'u başarısız")
        run_log.record_run(client, "mood_pkg", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
