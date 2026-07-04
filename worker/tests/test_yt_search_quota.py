"""YT search.list günlük kota sayacı — DB-tabanlı, proje geneli 100/gün sınırı."""
from unittest.mock import MagicMock

from app.services.yt_search_quota import DAILY_LIMIT, increment_and_check, is_quota_exceeded


def test_increment_and_check_returns_used_count():
    client = MagicMock()
    client.rpc.return_value.execute.return_value.data = 5
    used = increment_and_check(client)
    assert used == 5
    client.rpc.assert_called_once_with("yt_search_quota_increment", {})


def test_increment_and_check_defaults_to_daily_limit_plus_one_on_rpc_failure():
    """RPC başarısız olursa güvenli tarafta kal — limit aşılmış varsay (arama yapma)."""
    client = MagicMock()
    client.rpc.side_effect = Exception("db down")
    used = increment_and_check(client)
    assert used > DAILY_LIMIT


def test_is_quota_exceeded_true_when_at_or_above_limit():
    assert is_quota_exceeded(DAILY_LIMIT) is True
    assert is_quota_exceeded(DAILY_LIMIT + 1) is True


def test_is_quota_exceeded_false_when_below_limit():
    assert is_quota_exceeded(DAILY_LIMIT - 1) is False
    assert is_quota_exceeded(0) is False
