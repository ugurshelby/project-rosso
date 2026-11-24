from datetime import datetime, timezone

from app.cron import nightly


def test_monday_nightly_keeps_maintenance_steps_without_spotify_playlist_writer(monkeypatch):
    class Monday:
        @staticmethod
        def now(tz):
            assert tz is timezone.utc
            return datetime(2026, 11, 23, tzinfo=tz)

    calls = []
    monkeypatch.setattr(nightly, "datetime", Monday)
    monkeypatch.setattr(nightly, "run_step", lambda label, fn: calls.append((label, fn)))

    assert nightly.main() == 0
    assert [label for label, _ in calls] == [
        "taste_refresh", "journey_pkg", "taste_pkg", "pattern_pkg", "stats_pkg",
        "period_pkg", "mood_pkg", "recap_refresh", "log_cleanup",
    ]
    assert all(callable(fn) for _, fn in calls)
