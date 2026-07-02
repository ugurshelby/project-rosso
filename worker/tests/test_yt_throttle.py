"""YtThrottle sınıfı — async throttle + 429 backoff testleri."""
import asyncio
import time

import pytest

from app.services.yt_throttle import YtThrottle


@pytest.mark.asyncio
async def test_wait_sleeps_min_interval(monkeypatch):
    """wait() en az _MIN_SLEEP kadar bekler."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_MIN_SLEEP", 0.05)

    throttle = YtThrottle()
    t0 = time.monotonic()
    await throttle.wait()
    elapsed = time.monotonic() - t0
    assert elapsed >= 0.05


@pytest.mark.asyncio
async def test_on_429_increments_attempt_and_backs_off(monkeypatch):
    """on_429() ardışık çağrılarda artan backoff uygular (attempt sayacı dahili)."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0.01)
    monkeypatch.setattr(mod, "_BACKOFF_MAX", 1.0)

    throttle = YtThrottle()
    t0 = time.monotonic()
    wait1 = await throttle.on_429()
    wait2 = await throttle.on_429()
    elapsed = time.monotonic() - t0

    assert wait2 > wait1  # exponential — ikinci deneme daha uzun bekler
    assert elapsed >= wait1 + wait2 - 0.01  # gerçekten uyudu (küçük tolerans)


@pytest.mark.asyncio
async def test_on_429_resets_after_success(monkeypatch):
    """reset() çağrılırsa attempt sayacı sıfırlanır, sonraki on_429 yine küçük başlar."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0.01)
    monkeypatch.setattr(mod, "_BACKOFF_MAX", 1.0)

    throttle = YtThrottle()
    await throttle.on_429()
    await throttle.on_429()
    throttle.reset()
    wait_after_reset = await throttle.on_429()

    # reset sonrası ilk on_429, ikinci art arda çağrıdan (attempt=2) daha kısa olmalı
    assert wait_after_reset < 0.01 * (2 ** 1)
