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
