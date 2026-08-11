"""mood_weekly_sync_runner — senkron açık kullanıcıların Spotify playlist'i
taze pakete göre güncelleniyor mu, hata izolasyonu çalışıyor mu.

⚠ EN KRİTİK: track_id → spotify_id çevrimi SIRAYI korumalı (payload zaten
skora göre sıralı geliyor, `IN` sorgusu sırayı garanti etmez).
"""
from unittest.mock import patch

from app.pipeline import mood_weekly_sync_runner as runner


class _FakeTable:
    def __init__(self, rows):
        self._rows = rows
        self._filters = {}

    def select(self, *_a, **_k):
        return self

    def eq(self, col, val):
        self._filters[col] = val
        return self

    def in_(self, col, vals):
        self._filters[f"{col}__in"] = set(vals)
        return self

    def maybe_single(self):
        return self

    def execute(self):
        class _R:
            data = self._rows if not isinstance(self._rows, list) else self._rows
        r = _R()
        r.data = self._rows
        return r


class _FakeClient:
    """candidates: get_mood_weekly_sync_candidates() satırları.
    pkg_payload: {(user_id, mood_key): [track dict, ...]}.
    track_spotify_ids: {track_id: spotify_id}.
    """

    def __init__(self, candidates, pkg_payload=None, track_spotify_ids=None):
        self._candidates = candidates
        self._pkg_payload = pkg_payload or {}
        self._track_spotify_ids = track_spotify_ids or {}
        self.put_calls: list[dict] = []

    def rpc(self, fn, _params):
        assert fn == "get_mood_weekly_sync_candidates"
        client = self

        class _E:
            def execute(self):
                class _R:
                    data = client._candidates
                return _R()
        return _E()

    def table(self, name):
        if name == "mood_pkg":
            return _MoodPkgTable(self)
        if name == "tracks":
            return _TracksTable(self)
        raise AssertionError(f"beklenmeyen tablo: {name}")


class _MoodPkgTable:
    def __init__(self, client):
        self._client = client
        self._uid = None
        self._mood = None

    def select(self, *_a, **_k):
        return self

    def eq(self, col, val):
        if col == "user_id":
            self._uid = val
        elif col == "mood_key":
            self._mood = val
        return self

    def maybe_single(self):
        return self

    def execute(self):
        payload = self._client._pkg_payload.get((self._uid, self._mood), [])
        class _R:
            data = {"payload": payload}
        return _R()


class _TracksTable:
    def __init__(self, client):
        self._client = client
        self._ids = []

    def select(self, *_a, **_k):
        return self

    def in_(self, _col, vals):
        self._ids = list(vals)
        return self

    def execute(self):
        rows = [
            {"id": tid, "spotify_id": self._client._track_spotify_ids[tid]}
            for tid in self._ids
            if tid in self._client._track_spotify_ids
        ]
        class _R:
            data = rows
        return _R()


class _FakeHttp:
    def __init__(self, status_code=200):
        self._status = status_code
        self.calls: list[dict] = []

    def put(self, url, json=None, headers=None):
        self.calls.append({"url": url, "json": json, "headers": headers})

        class _R:
            status_code = self._status
        r = _R()
        r.status_code = self._status
        return r


def _patched_token(token="tok-123"):
    return patch(
        "app.pipeline.mood_weekly_sync_runner.get_valid_spotify_token",
        return_value=token,
    )


def test_aday_yoksa_empty():
    client = _FakeClient(candidates=[])
    result = runner.run_mood_weekly_sync(client, "key", _FakeHttp())
    assert result["outcome"] == "empty"
    assert result["synced"] == 0


def test_basarili_senkron_replace_cagrisi_atar():
    client = _FakeClient(
        candidates=[{"user_id": "u1", "mood_key": "gece3", "exported_playlist_id": "pl1"}],
        pkg_payload={("u1", "gece3"): [{"track_id": "t1"}, {"track_id": "t2"}]},
        track_spotify_ids={"t1": "sp1", "t2": "sp2"},
    )
    http = _FakeHttp(status_code=200)
    with _patched_token():
        result = runner.run_mood_weekly_sync(client, "key", http)

    assert result["outcome"] == "success"
    assert result["synced"] == 1
    assert len(http.calls) == 1
    assert http.calls[0]["url"] == "https://api.spotify.com/v1/playlists/pl1/tracks"
    # Sıra korunmalı: payload t1,t2 sırasında geldi, URI listesi de öyle olmalı.
    assert http.calls[0]["json"]["uris"] == ["spotify:track:sp1", "spotify:track:sp2"]


def test_spotify_id_eslesmeyen_track_atlanir_sira_korunur():
    """⚠ track_id → spotify_id çevrimi payload SIRASINI korumalı — `IN`
    sorgusu sıra garantisi vermez, bu yüzden runner sırayı elle yeniden kurar."""
    client = _FakeClient(
        candidates=[{"user_id": "u1", "mood_key": "gece3", "exported_playlist_id": "pl1"}],
        pkg_payload={("u1", "gece3"): [
            {"track_id": "t3"}, {"track_id": "t1"}, {"track_id": "t2"},
        ]},
        track_spotify_ids={"t1": "sp1", "t2": "sp2", "t3": "sp3"},
    )
    http = _FakeHttp(status_code=200)
    with _patched_token():
        result = runner.run_mood_weekly_sync(client, "key", http)

    assert result["synced"] == 1
    assert http.calls[0]["json"]["uris"] == [
        "spotify:track:sp3", "spotify:track:sp1", "spotify:track:sp2",
    ]


def test_token_yoksa_atlanir_hata_degil():
    client = _FakeClient(
        candidates=[{"user_id": "u1", "mood_key": "gece3", "exported_playlist_id": "pl1"}],
        pkg_payload={("u1", "gece3"): [{"track_id": "t1"}]},
        track_spotify_ids={"t1": "sp1"},
    )
    with _patched_token(token=None):
        result = runner.run_mood_weekly_sync(client, "key", _FakeHttp())

    # synced=0, errors=0 → outcome 'empty' (hiçbir şey senkron edilmedi,
    # 'success' yanıltıcı olurdu — diğer paket runner'larıyla aynı sözleşme).
    assert result["outcome"] == "empty"
    assert result["synced"] == 0
    assert result["skipped"] == 1
    assert result["errors"] == 0


def test_spotify_hatasi_izole_diger_kullaniciyi_etkilemez():
    client = _FakeClient(
        candidates=[
            {"user_id": "u1", "mood_key": "gece3", "exported_playlist_id": "pl1"},
            {"user_id": "u2", "mood_key": "odak", "exported_playlist_id": "pl2"},
        ],
        pkg_payload={
            ("u1", "gece3"): [{"track_id": "t1"}],
            ("u2", "odak"): [{"track_id": "t2"}],
        },
        track_spotify_ids={"t1": "sp1", "t2": "sp2"},
    )

    real_put = _FakeHttp.put

    def flaky_put(self, url, json=None, headers=None):
        if "pl1" in url:
            class _R:
                status_code = 500
            r = _R()
            r.status_code = 500
            self.calls.append({"url": url})
            return r
        return real_put(self, url, json=json, headers=headers)

    http = _FakeHttp(status_code=200)
    with patch.object(_FakeHttp, "put", flaky_put), _patched_token():
        result = runner.run_mood_weekly_sync(client, "key", http)

    assert result["outcome"] == "partial"
    assert result["synced"] == 1
    assert result["errors"] == 1


def test_payloadda_track_id_yoksa_atlanir():
    client = _FakeClient(
        candidates=[{"user_id": "u1", "mood_key": "gece3", "exported_playlist_id": "pl1"}],
        pkg_payload={("u1", "gece3"): []},
    )
    with _patched_token():
        result = runner.run_mood_weekly_sync(client, "key", _FakeHttp())

    assert result["outcome"] == "empty"
    assert result["synced"] == 0
    assert result["skipped"] == 1
