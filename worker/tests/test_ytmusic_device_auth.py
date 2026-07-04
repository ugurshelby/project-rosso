"""YT Music device-code OAuth akışı — start/poll servis fonksiyonları."""
from unittest.mock import MagicMock, patch

import pytest


def test_start_device_auth_returns_code_details():
    """start_device_auth, credentials.get_code() sonucunu döner."""
    from app.services.ytmusic import start_device_auth

    fake_code = {
        "device_code": "dev-123",
        "user_code": "ABCD-EFGH",
        "verification_url": "https://www.google.com/device",
        "expires_in": 1800,
        "interval": 5,
    }
    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.get_code.return_value = fake_code
        result = start_device_auth()

    assert result["device_code"] == "dev-123"
    assert result["user_code"] == "ABCD-EFGH"
    assert result["verification_url"] == "https://www.google.com/device"
    assert result["interval"] == 5


def test_poll_device_auth_returns_tokens_on_success():
    """poll_device_auth, kullanıcı onayladıysa access/refresh token döner."""
    from app.services.ytmusic import poll_device_auth

    fake_token = {
        "access_token": "acc-1",
        "refresh_token": "ref-1",
        "expires_in": 3600,
        "scope": "https://www.googleapis.com/auth/youtube",
        "token_type": "Bearer",
    }
    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.token_from_code.return_value = fake_token
        result = poll_device_auth("dev-123")

    assert result["status"] == "success"
    assert result["access_token"] == "acc-1"
    assert result["refresh_token"] == "ref-1"


def test_poll_device_auth_returns_pending_when_not_yet_authorized():
    """Kullanıcı henüz onaylamadıysa 'pending' status döner, exception patlamaz."""
    from app.services.ytmusic import poll_device_auth

    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.token_from_code.side_effect = Exception(
            "authorization_pending"
        )
        result = poll_device_auth("dev-123")

    assert result["status"] == "pending"


def test_poll_device_auth_returns_error_on_other_failures():
    """Beklenmedik bir hata durumunda 'error' status döner (sessiz yutmaz)."""
    from app.services.ytmusic import poll_device_auth

    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.token_from_code.side_effect = Exception("expired_token")
        result = poll_device_auth("dev-123")

    assert result["status"] == "error"
    assert "expired_token" in result["error"]


def test_poll_device_auth_returns_pending_when_google_returns_error_dict():
    """Google exception fırlatmaz, {"error": "authorization_pending"} dict döner
    (canlı keşif, 2026-07-04) — bu 'access_token' KeyError'ı değil 'pending' sayılmalı."""
    from app.services.ytmusic import poll_device_auth

    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.token_from_code.return_value = {
            "error": "authorization_pending",
        }
        result = poll_device_auth("dev-123")

    assert result["status"] == "pending"


def test_poll_device_auth_returns_error_when_google_returns_other_error_dict():
    """Google dict ile 'access_denied' gibi kalıcı bir hata dönerse 'error' status'e düşer."""
    from app.services.ytmusic import poll_device_auth

    with patch("app.services.ytmusic.OAuthCredentials") as MockCreds:
        MockCreds.return_value.token_from_code.return_value = {
            "error": "access_denied",
        }
        result = poll_device_auth("dev-123")

    assert result["status"] == "error"
    assert result["error"] == "access_denied"
