"""Recovery idempotency (recovery_queued_at) yardımcı testleri — spec §6."""
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock

from main import _recovery_recently_queued, _mark_recovery_queued


_NOW = datetime(2026, 6, 29, 12, 0, 0, tzinfo=timezone.utc)


def test_never_queued_returns_false():
    # recovery_queued_at NULL → hiç atılmamış → kurtarılabilir
    assert _recovery_recently_queued(None, _NOW, 30) is False


def test_recently_queued_returns_true():
    # 10 dk önce atılmış, pencere 30 dk → atla
    recent = (_NOW - timedelta(minutes=10)).isoformat()
    assert _recovery_recently_queued(recent, _NOW, 30) is True


def test_old_queue_returns_false():
    # 45 dk önce atılmış, pencere 30 dk → tekrar kurtarılabilir
    old = (_NOW - timedelta(minutes=45)).isoformat()
    assert _recovery_recently_queued(old, _NOW, 30) is False


def test_exactly_at_window_boundary_returns_false():
    # Tam 30 dk (sınır dahil değil) → kurtarılabilir
    boundary = (_NOW - timedelta(minutes=30)).isoformat()
    assert _recovery_recently_queued(boundary, _NOW, 30) is False


def test_z_suffix_timestamp_parsed():
    # 'Z' son ekli ISO timestamp da çözülmeli
    recent = (_NOW - timedelta(minutes=5)).isoformat().replace("+00:00", "Z")
    assert _recovery_recently_queued(recent, _NOW, 30) is True


def test_malformed_timestamp_returns_false():
    # Bozuk timestamp → güvenli taraf: kurtarmaya izin ver (False)
    assert _recovery_recently_queued("not-a-date", _NOW, 30) is False


def test_mark_recovery_queued_updates_column():
    client = MagicMock()
    _mark_recovery_queued(client, "job-1")
    update = client.table.return_value.update
    update.assert_called_once()
    payload = update.call_args.args[0]
    assert "recovery_queued_at" in payload
    # eq ile doğru job hedeflendi
    client.table.return_value.update.return_value.eq.assert_called_once_with("id", "job-1")


def test_mark_recovery_queued_db_error_does_not_raise():
    client = MagicMock()
    client.table.return_value.update.return_value.eq.return_value.execute.side_effect = RuntimeError("boom")
    # Çökmez — recovery akışını bloke etmemeli
    _mark_recovery_queued(client, "job-1")
