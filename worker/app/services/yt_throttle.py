"""YT Music istek hız sınırlama (throttle) ve 429 backoff.

NOT: ytmusicapi resmi YouTube Data API v3'ü kullanmaz — kendi HTTP trafiği vardır.
Formül-tabanlı quota hesabı (10.000 unit / 50 unit/yazma) UYGULANAMAZ.
Onun yerine: istekler arası sleep + HTTP 429 exponential backoff.
"""
from __future__ import annotations

import logging
import time

logger = logging.getLogger("rosso.yt_throttle")

# İstekler arası minimum bekleme (saniye)
_MIN_SLEEP = 0.3
# 429'da başlangıç bekleme (saniye)
_BACKOFF_BASE = 2.0
# Maksimum backoff (saniye)
_BACKOFF_MAX = 60.0


def throttle_sleep() -> None:
    """Her YT Music isteğinden önce çağrılır (snowball önleme)."""
    time.sleep(_MIN_SLEEP)


def backoff_sleep(attempt: int) -> float:
    """429 alındığında exponential backoff uygular.

    Args:
        attempt: Kaçıncı ardışık 429 (1'den başlar).

    Returns:
        Beklenen süre (saniye).
    """
    wait = min(_BACKOFF_BASE * (2 ** (attempt - 1)), _BACKOFF_MAX)
    logger.warning("429 alındı (deneme %d) — %ss bekleniyor", attempt, wait)
    time.sleep(wait)
    return wait
