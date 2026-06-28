"""enrichment_checkpoints helper testleri (I/O'suz, MagicMock client)."""
from unittest.mock import MagicMock

import pytest

from app.services.checkpoint import (
    Checkpoint,
    read_checkpoint,
    write_checkpoint,
    reset_checkpoint,
)


def _client_with_select(rows):
    """select(...).eq(...).limit(...).execute() zinciri rows döndürsün (global, tek eq)."""
    client = MagicMock()
    chain = client.table.return_value.select.return_value.eq.return_value.limit.return_value
    chain.execute.return_value = MagicMock(data=rows)
    return client


def test_read_checkpoint_missing_returns_fresh():
    client = _client_with_select([])
    cp = read_checkpoint(client, "isrc")
    assert cp.is_fresh
    assert cp.cursor_at is None
    assert cp.processed_count == 0


def test_read_checkpoint_existing_returns_cursor():
    client = _client_with_select([{
        "last_processed_at": "2026-06-01T00:00:00+00:00",
        "last_processed_id": "track-abc",
        "processed_count": 42,
        "total_count": 100,
    }])
    cp = read_checkpoint(client, "isrc")
    assert not cp.is_fresh
    assert cp.cursor_at == "2026-06-01T00:00:00+00:00"
    assert cp.cursor_id == "track-abc"
    assert cp.processed_count == 42
    assert cp.total_count == 100


def test_read_checkpoint_db_error_returns_fresh():
    client = MagicMock()
    client.table.side_effect = RuntimeError("db down")
    cp = read_checkpoint(client, "isrc")
    assert cp.is_fresh  # hata = baştan başla, çökme yok


def test_read_checkpoint_invalid_type_raises():
    client = MagicMock()
    with pytest.raises(ValueError):
        read_checkpoint(client, "bogus")


def test_write_checkpoint_upserts_with_conflict_key():
    client = MagicMock()
    ok = write_checkpoint(
        client, "isrc",
        cursor_at="2026-06-02T00:00:00+00:00",
        cursor_id="track-xyz",
        processed_count=10,
        total_count=50,
    )
    assert ok is True
    upsert = client.table.return_value.upsert
    upsert.assert_called_once()
    payload = upsert.call_args.args[0]
    assert "user_id" not in payload  # GLOBAL — user_id yok
    assert payload["checkpoint_type"] == "isrc"
    assert payload["last_processed_id"] == "track-xyz"
    assert payload["processed_count"] == 10
    # PK (checkpoint_type) çakışmasında güncelleme yapılmalı
    assert upsert.call_args.kwargs.get("on_conflict") == "checkpoint_type"


def test_write_checkpoint_db_error_returns_false():
    client = MagicMock()
    client.table.return_value.upsert.return_value.execute.side_effect = RuntimeError("boom")
    ok = write_checkpoint(
        client, "isrc",
        cursor_at=None, cursor_id=None, processed_count=0, total_count=0,
    )
    assert ok is False  # akış durmaz


def test_write_checkpoint_invalid_type_raises():
    client = MagicMock()
    with pytest.raises(ValueError):
        write_checkpoint(
            client, "bogus",
            cursor_at=None, cursor_id=None, processed_count=0, total_count=0,
        )


def test_reset_checkpoint_deletes_row():
    client = MagicMock()
    ok = reset_checkpoint(client, "genre")
    assert ok is True
    client.table.return_value.delete.assert_called_once()


def test_checkpoint_is_fresh_property():
    assert Checkpoint("isrc").is_fresh
    assert not Checkpoint("isrc", cursor_at="2026-01-01T00:00:00+00:00").is_fresh
