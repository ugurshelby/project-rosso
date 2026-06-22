"""metadata_enrichment Apple 429 backoff testleri."""
from __future__ import annotations

from unittest.mock import MagicMock, patch


def _make_response(
    status_code: int,
    json_data: dict | None = None,
    headers: dict | None = None,
) -> MagicMock:
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = json_data or {}
    resp.headers = headers or {}
    if status_code >= 400:
        resp.raise_for_status.side_effect = Exception(f"HTTP {status_code}")
    else:
        resp.raise_for_status.return_value = None
    return resp


def test_apple_fetch_returns_none_on_max_429_retries() -> None:
    """429 maks. retry sonrası None döner, exception fırlatmaz."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_response(429, headers={})

    with patch("time.sleep"):
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result is None
    assert mock_session.get.call_count == 3


def test_apple_fetch_uses_retry_after_header() -> None:
    """Retry-After header varsa onu kullanır, exponential backoff'u değil."""
    mock_session = MagicMock()
    mock_session.get.side_effect = [
        _make_response(429, headers={"Retry-After": "7"}),
        _make_response(200, json_data={"data": [{"id": "track-123"}]}),
    ]

    sleep_calls: list[float] = []
    with patch("time.sleep", side_effect=lambda s: sleep_calls.append(s)):
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result == {"id": "track-123"}
    assert 7.0 in sleep_calls


def test_apple_fetch_exponential_backoff_without_retry_after() -> None:
    """Retry-After header yoksa 5s → 10s backoff uygulanır (maks. 3 deneme)."""
    mock_session = MagicMock()
    mock_session.get.side_effect = [
        _make_response(429, headers={}),
        _make_response(429, headers={}),
        _make_response(429, headers={}),
    ]

    sleep_calls: list[float] = []
    with patch("time.sleep", side_effect=lambda s: sleep_calls.append(s)):
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result is None
    # 1. retry: 5s, 2. retry: 10s, 3. attempt is max → no sleep
    assert sleep_calls == [5.0, 10.0]


def test_apple_fetch_returns_track_on_success() -> None:
    """Başarılı yanıtta track verisi döner."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_response(
        200,
        json_data={"data": [{"id": "tr-001", "attributes": {"name": "Test Song"}}]},
    )

    from app.jobs.metadata_enrichment import fetch_apple_track_metadata
    result = fetch_apple_track_metadata(
        isrc="USUM71900001",
        storefront="us",
        developer_token="test-token",
        session=mock_session,
    )

    assert result is not None
    assert result["id"] == "tr-001"


def test_apple_fetch_returns_none_on_401() -> None:
    """401 yanıtında hemen None döner, retry yapılmaz."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_response(401, headers={})

    from app.jobs.metadata_enrichment import fetch_apple_track_metadata
    result = fetch_apple_track_metadata(
        isrc="USUM71900001",
        storefront="us",
        developer_token="invalid-token",
        session=mock_session,
    )

    assert result is None
    assert mock_session.get.call_count == 1  # 401: retry yapılmamalı
