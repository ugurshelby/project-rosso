"""ISRC backfill cursor/checkpoint mantığı testleri (I/O'suz).

Kritik davranışlar (spec §3, §4, §5):
  - cursor'dan sonraki track'ler çekilir, sıralı
  - kota YOKken bulunamayan track → isrc_lookup_failed_at işaretlenir, cursor ilerler
  - kota VARken bulunamayan track → işaretlenMEZ, cursor son başarılıda durur
  - yeni ISRC üretilince should_trigger_genre=True (genre zinciri kaldırıldı)
  - user_id yoksa atlanır
"""
from unittest.mock import MagicMock, patch

import app.services.isrc_backfill as ib
from app.services.checkpoint import Checkpoint


def _track(tid, sid, created):
    return {"id": tid, "spotify_id": sid, "created_at": created}


def _meta(sid, isrc="USRC1700001"):
    return {"spotify_id": sid, "isrc": isrc, "title": "T", "artists": ["A"]}


def _run(pending, fetched, quota_hit, checkpoint=None):
    """run_isrc_backfill'i tüm bağımlılıkları mock'layarak çalıştır.

    Dönüş: (result, mocks) — mocks içinde write_checkpoint ve mark_failed çağrıları.
    """
    client = MagicMock()
    cp = checkpoint or Checkpoint("user-1", "isrc")

    write_cp = MagicMock(return_value=True)
    mark_failed = MagicMock()
    upserted = {m["spotify_id"]: f"track-{m['spotify_id']}" for m in fetched.values()}

    with patch.object(ib, "_fetch_pending", return_value=pending), \
         patch.object(ib, "_mark_lookup_failed", mark_failed), \
         patch("app.services.checkpoint.read_checkpoint", return_value=cp), \
         patch("app.services.checkpoint.write_checkpoint", write_cp), \
         patch("app.services.spotify_batch.get_tracks_by_ids",
               return_value=(fetched, quota_hit)), \
         patch("app.services.spotify_lookup.upsert_track",
               side_effect=lambda meta, c: upserted.get(meta["spotify_id"])), \
         patch("app.services.pipeline.step_start", return_value=None), \
         patch("app.services.pipeline.step_complete"):
        result = ib.run_isrc_backfill(
            client, MagicMock(),
            spotify_client_id="cid", spotify_client_secret="csec",
            batch_limit=500, job_id="job-1", user_id="user-1",
        )
    return result, {"write_cp": write_cp, "mark_failed": mark_failed}


def test_no_user_id_skips():
    client = MagicMock()
    result = ib.run_isrc_backfill(
        client, MagicMock(), spotify_client_id="c", spotify_client_secret="s",
        user_id=None,
    )
    assert result["processed"] == 0
    assert result["should_trigger_genre"] is False


def test_empty_pending_returns_empty():
    result, _ = _run(pending=[], fetched={}, quota_hit=False)
    assert result["processed"] == 0
    assert result["should_trigger_genre"] is False


def test_all_found_marks_none_and_advances_cursor():
    pending = [
        _track("t1", "s1", "2026-06-01T00:00:00+00:00"),
        _track("t2", "s2", "2026-06-02T00:00:00+00:00"),
    ]
    fetched = {"s1": _meta("s1"), "s2": _meta("s2")}
    result, mocks = _run(pending, fetched, quota_hit=False)

    assert result["updated"] == 2
    assert result["should_trigger_genre"] is True
    # hiçbir track 'bulunamadı' değil → mark_failed boş listeyle çağrılır
    mocks["mark_failed"].assert_called_once()
    assert mocks["mark_failed"].call_args.args[1] == []
    # cursor son track'e (t2) ilerler
    kw = mocks["write_cp"].call_args.kwargs
    assert kw["cursor_id"] == "t2"
    assert kw["cursor_at"] == "2026-06-02T00:00:00+00:00"


def test_not_found_without_quota_marks_failed():
    # s2 Spotify'da yok (fetched'te dönmedi), kota tükenmedi → kalıcı işaretle
    pending = [
        _track("t1", "s1", "2026-06-01T00:00:00+00:00"),
        _track("t2", "s2", "2026-06-02T00:00:00+00:00"),
    ]
    fetched = {"s1": _meta("s1")}
    result, mocks = _run(pending, fetched, quota_hit=False)

    assert result["updated"] == 1
    # t2 bulunamadı → mark_failed ['t2'] ile çağrılır
    marked = mocks["mark_failed"].call_args.args[1]
    assert marked == ["t2"]
    assert result["failed"] == 1
    # cursor yine de batch sonuna (t2) ilerler — t2 ele alındı (kalıcı failed)
    kw = mocks["write_cp"].call_args.kwargs
    assert kw["cursor_id"] == "t2"


def test_quota_hit_does_not_mark_failed_and_stops_at_last_success():
    # s1 başarılı, s2 kota nedeniyle alınamadı → s2 İŞARETLENMEZ, cursor t1'de durur
    pending = [
        _track("t1", "s1", "2026-06-01T00:00:00+00:00"),
        _track("t2", "s2", "2026-06-02T00:00:00+00:00"),
    ]
    fetched = {"s1": _meta("s1")}
    result, mocks = _run(pending, fetched, quota_hit=True)

    assert result["quota_exhausted"] is True
    # KRİTİK: kota durumunda mark_failed çağrılmaz (s2 sadece atlandı, yok değil)
    mocks["mark_failed"].assert_not_called()
    # cursor son BAŞARILI track'te (t1) durur ki s2 tekrar denensin
    kw = mocks["write_cp"].call_args.kwargs
    assert kw["cursor_id"] == "t1"
    assert kw["cursor_at"] == "2026-06-01T00:00:00+00:00"


def test_cursor_carried_from_existing_checkpoint():
    # Mevcut checkpoint varsa _fetch_pending cursor ile çağrılır
    pending = [_track("t3", "s3", "2026-06-03T00:00:00+00:00")]
    fetched = {"s3": _meta("s3")}
    existing = Checkpoint(
        "user-1", "isrc",
        cursor_at="2026-06-02T00:00:00+00:00", cursor_id="t2",
        processed_count=2, total_count=10,
    )
    with patch.object(ib, "_fetch_pending", return_value=pending) as fp, \
         patch.object(ib, "_mark_lookup_failed"), \
         patch("app.services.checkpoint.read_checkpoint", return_value=existing), \
         patch("app.services.checkpoint.write_checkpoint", return_value=True) as wc, \
         patch("app.services.spotify_batch.get_tracks_by_ids", return_value=(fetched, False)), \
         patch("app.services.spotify_lookup.upsert_track", return_value="track-s3"), \
         patch("app.services.pipeline.step_start", return_value=None), \
         patch("app.services.pipeline.step_complete"):
        ib.run_isrc_backfill(
            MagicMock(), MagicMock(),
            spotify_client_id="c", spotify_client_secret="s",
            job_id="j", user_id="user-1",
        )
    # _fetch_pending mevcut cursor ile çağrıldı
    assert fp.call_args.args[1] == "2026-06-02T00:00:00+00:00"
    assert fp.call_args.args[2] == "t2"
    # processed_count birikimli (2 + 1)
    assert wc.call_args.kwargs["processed_count"] == 3
