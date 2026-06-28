"""process_export saf yardımcı testleri (I/O'suz çekirdek)."""
from unittest.mock import MagicMock, patch
from datetime import datetime, timezone, timedelta

from app.jobs.process_export import (
    classify_zip_entry,
    chunked,
    build_play_event_rows,
    _check_idempotency,
    _update_heartbeat,
)


# ─── classify_zip_entry: ZIP içindeki dosya tipini belirle ───

def test_classify_streaming_audio():
    assert classify_zip_entry("Spotify Extended Streaming History/StreamingHistory_Audio_0.json") == "streaming"


def test_classify_streaming_video():
    assert classify_zip_entry("StreamingHistory_Video_2023.json") == "streaming"


def test_classify_playlist():
    assert classify_zip_entry("Playlist1.json") == "playlist"


def test_classify_library():
    assert classify_zip_entry("YourLibrary.json") == "library"


def test_classify_identity_is_skipped():
    # identity.json işlenmez (research/güvenlik) — silinmeli, kaydedilmemeli
    assert classify_zip_entry("identity.json") == "identity"


def test_classify_unknown_json_deferred_to_content_scan():
    # Adı tanınmayan .json doğrudan 'ignore' edilmez — 'unknown_json' döner ve
    # içerik taramasına bırakılır (_iter_streaming_events ilk objeye bakar).
    # Bu sayede ZIP/dosya adı farklı olsa bile streaming verisi kaybolmaz.
    assert classify_zip_entry("Userdata.json") == "unknown_json"


def test_classify_non_json_ignored():
    # .json olmayan dosyalar gerçekten yok sayılır.
    assert classify_zip_entry("README.txt") == "ignore"


# ─── chunked: batch'leme ───

def test_chunked_splits():
    out = list(chunked([1, 2, 3, 4, 5], 2))
    assert out == [[1, 2], [3, 4], [5]]


def test_chunked_empty():
    assert list(chunked([], 10)) == []


# ─── build_play_event_rows: ham eventler → DB satırları (user_id eklenir) ───

def test_build_rows_adds_user_id_and_filters_invalid():
    raw = [
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000, "ip_addr": "1.2.3.4"},
        {"ts": "2023-01-01T00:01:00Z", "master_metadata_track_name": "B",
         "spotify_track_uri": "spotify:track:B", "ms_played": 100},  # <5000 → elenir
    ]
    rows = build_play_event_rows(raw, user_id="u1")
    assert len(rows) == 1
    assert rows[0]["user_id"] == "u1"
    assert rows[0]["raw_track_name"] == "A"
    assert "ip_addr" not in rows[0]


def test_build_rows_dedups():
    raw = [
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000},
        {"ts": "2023-01-01T00:00:00Z", "master_metadata_track_name": "A",
         "spotify_track_uri": "spotify:track:A", "ms_played": 6000},
    ]
    rows = build_play_event_rows(raw, user_id="u1")
    assert len(rows) == 1


# ─── G.1 — _check_idempotency ───────────────────────────────────────────────

def _make_client(status: str, updated_at_offset_min: float = 0.0) -> MagicMock:
    """Sahte Supabase client — export_jobs sorgusu için."""
    client = MagicMock()
    updated_at = (
        datetime.now(timezone.utc) - timedelta(minutes=updated_at_offset_min)
    ).isoformat()
    mock_res = MagicMock()
    mock_res.data = [{"status": status, "updated_at": updated_at, "started_at": updated_at}]
    (
        client.table.return_value
        .select.return_value
        .eq.return_value
        .limit.return_value
        .execute.return_value
    ) = mock_res
    return client


def test_idempotency_completed_job_skipped():
    client = _make_client("completed")
    result = _check_idempotency(client, "job-1", stale_timeout_min=15)
    assert result == "skip"


def test_idempotency_failed_job_skipped():
    client = _make_client("failed")
    result = _check_idempotency(client, "job-1", stale_timeout_min=15)
    assert result == "skip"


def test_idempotency_fresh_processing_skipped():
    # 2 dakika önce güncellendi, limit 15 dk → atla
    client = _make_client("processing", updated_at_offset_min=2.0)
    result = _check_idempotency(client, "job-1", stale_timeout_min=15)
    assert result == "skip"


def test_idempotency_stale_processing_proceeds():
    # 20 dakika önce güncellendi, limit 15 dk → devam et (stale)
    client = _make_client("processing", updated_at_offset_min=20.0)
    result = _check_idempotency(client, "job-1", stale_timeout_min=15)
    assert result == "proceed"


def test_idempotency_queued_job_proceeds():
    client = _make_client("queued")
    result = _check_idempotency(client, "job-1", stale_timeout_min=15)
    assert result == "proceed"


def test_idempotency_not_found_skips():
    client = MagicMock()
    mock_res = MagicMock()
    mock_res.data = []
    (
        client.table.return_value
        .select.return_value
        .eq.return_value
        .limit.return_value
        .execute.return_value
    ) = mock_res
    result = _check_idempotency(client, "job-missing", stale_timeout_min=15)
    assert result == "skip"


def test_heartbeat_calls_update():
    client = MagicMock()
    mock_chain = MagicMock()
    client.table.return_value.update.return_value.eq.return_value.execute = mock_chain
    _update_heartbeat(client, "job-1")
    client.table.assert_called_once_with("export_jobs")
