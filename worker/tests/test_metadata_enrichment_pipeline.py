"""Görev 3.8 — batch enrichment pipeline testleri."""
from __future__ import annotations

from unittest.mock import MagicMock, patch


def _make_resp(status: int, data: list | None = None, headers: dict | None = None) -> MagicMock:
    resp = MagicMock()
    resp.status_code = status
    resp.json.return_value = {"data": data or []}
    resp.headers = headers or {}
    if status >= 400:
        resp.raise_for_status.side_effect = Exception(f"HTTP {status}")
    else:
        resp.raise_for_status.return_value = None
    return resp


def _make_track(isrc: str, genres: list[str]) -> dict:
    return {"id": f"am-{isrc}", "attributes": {"isrc": isrc, "genreNames": genres}}


def test_batch_fetch_tr_storefront_found() -> None:
    """tr storefront'ta bulunan ISRC'ler doğru şekilde map edilir."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_resp(200, data=[
        _make_track("USUM71900001", ["Pop", "Dance"]),
        _make_track("USUM71900002", ["Rock"]),
    ])

    from app.jobs.metadata_enrichment import fetch_batch_apple_metadata
    result = fetch_batch_apple_metadata(
        ["USUM71900001", "USUM71900002"], "tr", "test-token", session=mock_session
    )

    assert "USUM71900001" in result
    assert result["USUM71900001"]["attributes"]["genreNames"] == ["Pop", "Dance"]
    assert "USUM71900002" in result
    # tr sorgusu yapıldı, us fallback yapılmadı (2 bulundu)
    assert mock_session.get.call_count == 1


def test_batch_fetch_us_fallback_for_missing() -> None:
    """tr'de bulunamayan ISRC'ler us storefront'ta equivalencies ile sorgulanır."""
    mock_session = MagicMock()
    # tr sorgusu: sadece 1 sonuç (2. ISRC eksik)
    # us sorgusu: eksik olan bulunuyor
    mock_session.get.side_effect = [
        _make_resp(200, data=[_make_track("USUM71900001", ["Pop"])]),
        _make_resp(200, data=[_make_track("USUM71900002", ["Rock"])]),
    ]

    from app.jobs.metadata_enrichment import fetch_batch_apple_metadata
    result = fetch_batch_apple_metadata(
        ["USUM71900001", "USUM71900002"], "tr", "test-token", session=mock_session
    )

    assert "USUM71900001" in result
    assert "USUM71900002" in result
    assert mock_session.get.call_count == 2  # tr + us fallback


def test_run_metadata_enrichment_updates_genres() -> None:
    """run_metadata_enrichment DB'den NULL genres'li track'leri çekip günceller."""
    # MagicMock otomatik zincir kurar; execute().data sonucunu doğrudan ayarla
    mock_execute_result = MagicMock()
    mock_execute_result.data = [
        {"id": "track-uuid-1", "isrc": "USUM71900001"},
        {"id": "track-uuid-2", "isrc": "USUM71900002"},
    ]
    mock_client = MagicMock()
    # Herhangi bir zincir sonundaki execute() bu sonucu dönsün
    mock_client.table.return_value.select.return_value.not_.is_.return_value \
        .is_.return_value.limit.return_value.execute.return_value = mock_execute_result

    apple_result = {
        "USUM71900001": _make_track("USUM71900001", ["Pop"]),
        "USUM71900002": _make_track("USUM71900002", ["Rock"]),
    }

    with (
        patch("app.db.get_client", return_value=mock_client),
        patch("app.jobs.metadata_enrichment.fetch_batch_apple_metadata", return_value=apple_result),
        patch("time.sleep"),
    ):
        from app.jobs.metadata_enrichment import run_metadata_enrichment
        result = run_metadata_enrichment(developer_token="test-token")

    assert result["found"] == 2
    assert result["updated"] == 2
    assert result["missing"] == 0


def test_run_metadata_enrichment_no_tracks() -> None:
    """Güncellenecek track yoksa early return yapar."""
    mock_client = MagicMock()
    mock_client.table.return_value.select.return_value.not_.return_value.is_.return_value \
        .limit.return_value.execute.return_value.data = []

    with patch("app.db.get_client", return_value=mock_client):
        from app.jobs.metadata_enrichment import run_metadata_enrichment
        result = run_metadata_enrichment(developer_token="test-token")

    assert result == {"found": 0, "updated": 0, "missing": 0}
