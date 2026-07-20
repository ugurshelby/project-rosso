"""ytmusic_history_runner — throttle'lı history sync + play_events yazımı.

played_at netleştirmesi (canlı keşif, 2026-07-03): ytmusicapi'nin
get_history() gerçek bir timestamp değil, kaba bir tarih grubu döner
("played" alanı — YT Music geçmiş ekranındaki "Bugün"/"Dün" gibi bölüm
başlığından geliyor, resmi kaynak kodunda MUSIC_SHELF TITLE_TEXT'ten
türetiliyor). Kesin saat yok. Fable 5'in önerdiği çözüm uygulanıyor:
günlük 12:00 UTC sabit çapa — track başına günde en fazla 1 play_events
satırı (play_events_dedup_idx zaten (user_id, played_at, track_id)
üzerinde UNIQUE, aynı çapaya denk gelen ikinci "dinleme" otomatik
üzerine yazılır, mükerrer satır oluşmaz).
"""
from app.pipeline import ytmusic_history_runner as runner
from app.services.token_cipher import encrypt_token


class _WriteClient:
    def __init__(self, connections, existing_tracks):
        self._connections = connections
        self._existing_tracks = existing_tracks
        self.play_events_written: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def select(self, *a, **k): return self
            def eq(self, *a, **k): return self
            def contains(self, *a, **k): return self
            def not_(self):
                return self
            def is_(self, *a, **k): return self
            def ilike(self, *a, **k): return self
            def limit(self, *a, **k): return self
            def upsert(self, payload, **k):
                self._payload = payload
                return self
            def execute(self):
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "tracks":
                    return type("R", (), {"data": client._existing_tracks})()
                if name == "play_events" and hasattr(self, "_payload"):
                    client.play_events_written.append(self._payload)
                    return type("R", (), {"data": [self._payload]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_history_items_matched_and_written_with_throttle(monkeypatch):
    """Her istekten önce throttle_sleep çağrılır, eşleşen track play_events'e yazılır."""
    throttle_calls = []
    monkeypatch.setattr(runner, "throttle_sleep", lambda: throttle_calls.append(1))
    monkeypatch.setattr(runner, "fetch_history_via_worker", lambda url, tok, h: [
        {"videoId": "v1", "title": "Song", "artists": [{"name": "Artist"}], "played": "Today"},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[{"id": "track-db-1", "title": "Song", "artists": ["Artist"], "duration_ms": None}],
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert len(throttle_calls) >= 1
    assert result["outcome"] == "success"
    assert len(client.play_events_written) == 1
    written = client.play_events_written[0]
    assert written["platform"] == "yt_music"
    assert written["source"] == "api_realtime"
    # played_at günlük 12:00 UTC sabit çapa olmalı — saat bileşeni tam 12:00:00
    assert written["played_at"].endswith("12:00:00+00:00") or written["played_at"].endswith("T12:00:00Z")


def test_no_connections_returns_empty():
    client = _WriteClient(connections=[], existing_tracks=[])
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)
    assert result["outcome"] == "empty"


def test_encrypted_tokens_are_decrypted_before_worker_call(monkeypatch):
    """DB'deki access_token/refresh_token AES-256-GCM ile şifrelidir —
    fetch_history_via_worker'a şifresi çözülmüş halde geçilmeli (canlı testte
    keşfedilen bug: şifreli string worker'ın /yt/history endpoint'ine
    doğrudan gönderiliyordu, ytmusicapi bunu geçersiz token sayıp her zaman
    başarısız oluyordu)."""
    key = "0123456789abcdef0123456789abcdef"
    encrypted_access = encrypt_token("real-access-token", key)
    encrypted_refresh = encrypt_token("real-refresh-token", key)
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", key)
    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)

    seen_tokens = []
    def fake_fetch(url, oauth_token, h):
        seen_tokens.append(oauth_token)
        return []
    monkeypatch.setattr(runner, "fetch_history_via_worker", fake_fetch)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": encrypted_access, "refresh_token": encrypted_refresh}],
        existing_tracks=[],
    )
    runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert seen_tokens[0]["access_token"] == "real-access-token"
    assert seen_tokens[0]["refresh_token"] == "real-refresh-token"


def test_expires_in_computed_from_token_expires(monkeypatch):
    """platform_connections.token_expires (mutlak zaman) worker'a gonderilmeden
    once 'simdiden kac saniye kaldi' (expires_in) hesabina cevrilmeli — ytmusicapi
    bu alan olmadan (0 varsayarak) her cagrida gereksiz refresh dener."""
    from datetime import datetime, timedelta, timezone

    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)
    seen_tokens = []
    def fake_fetch(url, oauth_token, h):
        seen_tokens.append(oauth_token)
        return []
    monkeypatch.setattr(runner, "fetch_history_via_worker", fake_fetch)

    future = (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
    client = _WriteClient(
        connections=[{
            "user_id": "u1", "access_token": "tok", "refresh_token": "ref",
            "token_expires": future,
        }],
        existing_tracks=[],
    )
    runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert seen_tokens[0]["expires_in"] > 0


def test_unmatched_track_is_skipped(monkeypatch):
    """Eşleşmeyen track (repo'da bulunamayan) play_events'e yazılmaz."""
    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)
    monkeypatch.setattr(runner, "fetch_history_via_worker", lambda url, tok, h: [
        {"videoId": "v99", "title": "Unknown", "artists": [{"name": "Nobody"}], "played": "Today"},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[],  # eşleşme yok
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert result["outcome"] == "success"
    assert client.play_events_written == []


# ── 2026-07-20 canlı denetimi: SESSİZ VERİ KAYBI regresyon kilidi ──
#
# Canlı bulgu: YT Music tokeni 7 gündür geçersizdi, ytmusicapi HTTP 400
# fırlatıyordu, ama `ytmusic.get_history()` HER hatayı yutup `return []`
# yapıyordu. Zincir: [] → runner errors=0 → cron outcome="success".
# Panelde 19,6 gün YEŞİL göründü, `play_events`'e tek yt_music kaydı girmedi.
#
# Aşağıdaki iki test o zincirin geri gelmesini engeller.


def test_fetch_hatasi_success_olarak_raporlanmaz(monkeypatch):
    """Fetch patlarsa outcome 'error' olmalı — ASLA 'success'.

    Bu testin koruduğu davranış, canlıda 19,6 gün boyunca bozuktu.
    """
    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)

    def patlayan_fetch(url, tok, h):
        raise RuntimeError("Server returned HTTP 400: Bad Request.")

    monkeypatch.setattr(runner, "fetch_history_via_worker", patlayan_fetch)
    monkeypatch.setattr(runner, "log_event", lambda **k: None)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[],
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert result["outcome"] == "error", "fetch hatası success olarak raporlanamaz"
    assert result["errors"] == 1
    assert client.play_events_written == []


def test_hata_sebebi_panele_tasinir(monkeypatch):
    """Hata sebebi `error_reason` olarak dönmeli — cron bunu
    pipeline_runs.error'a yazar.

    Canlı bulgu: panelde 8 gün "hata" görünüyordu ama SEBEP alanı boştu;
    sebep ancak system_logs'a ayrıca bakınca bulunabiliyordu.
    """
    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)

    def patlayan_fetch(url, tok, h):
        raise RuntimeError("Server returned HTTP 400: Bad Request.")

    monkeypatch.setattr(runner, "fetch_history_via_worker", patlayan_fetch)
    monkeypatch.setattr(runner, "log_event", lambda **k: None)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[],
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert "error_reason" in result, "hata sebebi panele taşınmalı"
    assert "HTTP 400" in result["error_reason"]


def test_bos_gecmis_hala_success(monkeypatch):
    """Gerçekten boş geçmiş (hata YOK) hâlâ 'success' olmalı.

    Ayrım kritik: "yeni geçmiş yok" ≠ "arıza". Yukarıdaki düzeltme bu ikisini
    birbirine karıştırmamalı.
    """
    monkeypatch.setattr(runner, "throttle_sleep", lambda: None)
    monkeypatch.setattr(runner, "fetch_history_via_worker", lambda url, tok, h: [])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[],
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert result["outcome"] == "success"
    assert result["errors"] == 0
    assert "error_reason" not in result
