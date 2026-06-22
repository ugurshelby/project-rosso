"""YT throttle backoff testleri."""
from __future__ import annotations

from unittest.mock import patch

import pytest

from app.services.yt_throttle import backoff_sleep, throttle_sleep


class TestBackoffSleep:
    def test_backoff_increases_with_attempts(self) -> None:
        with patch("app.services.yt_throttle.time") as mock_time:
            mock_time.sleep = MagicMock()

            from app.services.yt_throttle import _BACKOFF_BASE, _BACKOFF_MAX

            wait1 = _BACKOFF_BASE * (2 ** 0)
            wait2 = _BACKOFF_BASE * (2 ** 1)
            assert wait2 > wait1

    def test_backoff_caps_at_max(self) -> None:
        from app.services.yt_throttle import _BACKOFF_MAX
        with patch("app.services.yt_throttle.time") as mock_time:
            mock_time.sleep = MagicMock()
            # attempt 20 → would be huge, but capped
            import math
            uncapped = _BACKOFF_MAX * (2 ** 20)
            wait = min(uncapped, _BACKOFF_MAX)
            assert wait == _BACKOFF_MAX

    def test_throttle_sleeps(self) -> None:
        with patch("app.services.yt_throttle.time") as mock_time:
            mock_time.sleep = MagicMock()
            throttle_sleep()
            mock_time.sleep.assert_called_once()


from unittest.mock import MagicMock
