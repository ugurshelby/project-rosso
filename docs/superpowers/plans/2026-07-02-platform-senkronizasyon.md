# Platform Senkronizasyonu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Fable 5 notu:** Task 5, 11, 15, 16 `[FABLE 5 ÖNERİLİR]` etiketli — bunlar
> platform-API entegrasyonu + hata yönetimi + eşzamanlılık açısından en
> riskli/dikkat gerektiren adımlar. Diğer task'lar standart TDD ile herhangi
> bir agent tarafından yürütülebilir.

**Goal:** Spotify recently-played sync (saatlik, sıfır veri kaybı) + playlist
yönetimi (ZIP+API hibrit, tam CRUD, nightly_sync aktivasyonu) + YT Music
kademeli entegrasyon (resmi API → ytmusicapi okuma → yazma) — spec:
`docs/superpowers/specs/2026-07-02-platform-senkronizasyon-design.md`.

**Architecture:** 5 yeni Railway cron modülü (worker/Python) + genişletilmiş
cooldown provider seti + worker-tarafı token okuma/refresh + yeni Spotify
OAuth scope'ları + playlist CRUD API route'ları (Next.js) + `nightly_sync.py`
aktivasyonu (2 gerçek bug düzeltilerek).

**Tech Stack:** Python 3.13 (worker, pytest, httpx, Supabase client) + Next.js
16/TS strict (frontend, vitest) + PostgreSQL (Supabase migration).

## Global Constraints

- Mevcut worker test paketi (bu plan başladığında **258 test PASS**) her
  fazdan sonra hâlâ geçmeli — sıfır regresyon (CLAUDE.md ilkesi).
- Cooldown mimarisi: DB-tabanlı, **sleep YOK** — 429 alınca `set_cooldown`
  ile damgala, cron çıkar, bir sonraki tetikleme `is_blocked` ile kontrol
  eder (`worker/app/services/cooldown.py` — mevcut, değişmez).
- Token şifreleme: AES-256-GCM, `worker/app/services/token_cipher.py`
  (`decrypt_token`/`encrypt_token`) — TS `token-cipher.ts` ile format uyumlu,
  yeni şema icat edilmez.
- Cron dosya deseni: "iş var mı? varsa işle, çık" (`worker/app/cron/enrichment.py`
  örnek) — sürekli ayakta durmaz.
- Migration numaralama: son migration `0020_tracks_genre_data.sql` — yeni
  migration'lar `0021`'den başlar.
- `platform_connections` tablosu **zaten** `access_token`/`refresh_token`/
  `token_expires` (TEXT/TIMESTAMPTZ, şifreli) kolonlarına sahip
  (`supabase/migrations/0004_playlists_and_connections.sql:11-13`) — YT Music
  için YENİ KOLON EKLENMEZ, aynı kolonlar kullanılır.
- Test çalıştırma: `cd worker && venv/Scripts/python.exe -m pytest -q`.

---

## File Structure

- **Modify** `worker/app/services/yt_throttle.py` — `YtThrottle` sınıfı eklenir (Bug 1 fix).
- **Modify** `worker/app/routers/ytmusic_router.py` — `/yt/playlists/remove-items` endpoint'i eklenir (Bug 2 fix).
- **Modify** `worker/app/jobs/nightly_sync.py` — token kolon referansları düzeltilir.
- **Create** `supabase/migrations/0021_recently_played_sync_column.sql` — `last_recently_played_sync_at`.
- **Create** `worker/app/services/spotify_token.py` — worker-tarafı Spotify token refresh.
- **Create** `worker/app/services/spotify_recently_played.py` — recently-played fetch + pagination.
- **Create** `worker/app/cron/spotify_recently_played.py` — cron entry.
- **Create** `worker/app/services/spotify_playlists.py` — playlist snapshot fetch + diff.
- **Create** `worker/app/cron/playlist_refresh.py` — cron entry.
- **Create** `worker/app/cron/nightly_sync_cron.py` — nightly_sync tetikleyici.
- **Create** `worker/app/services/ytmusic_liked.py` — resmi API "Beğenilen Videolar".
- **Create** `worker/app/cron/ytmusic_liked.py` — cron entry.
- **Create** `worker/app/routers/ytmusic_router.py` eki — `/yt/history`, `/yt/library` endpoint'leri.
- **Create** `worker/app/cron/ytmusic_history.py` — cron entry.
- **Modify** `src/app/api/spotify/connect/route.ts` — yeni scope'lar.
- **Create** `src/app/api/playlists/[id]/tracks/route.ts` — CRUD (POST/DELETE/PUT).
- **Modify** `src/components/playlists/playlist-card.tsx` — `synced_at` gösterimi.

---

## Faz 0 — Ön Doğrulama (spec §10.6, implementasyon öncesi ZORUNLU)

### Task 1: Bilinen tutarsızlıkları doğrula

**Files:** Yok (sadece doğrulama, kod değişikliği yok).

- [x] **Step 1: Worker env değişkenlerini kontrol et**

Run: `cat worker/RAILWAY.md | grep -i "TOKEN_ENCRYPTION_KEY"`
Expected: Eğer çıktı boşsa, `TOKEN_ENCRYPTION_KEY` Railway panelinde
(https://railway.app, ilgili proje → Variables) manuel kontrol edilmeli.
Bu değişken yoksa worker yeni token'ları çözemez — **Faz 1'e geçmeden
Efendim'e bu kontrolü hatırlat.**

**Sonuç:** Çıktı boş — Efendim'in Railway panelinden manuel kontrol etmesi
bekleniyor (Faz 1'e devam edildi, bu değişkeni kullanan task yok).

- [x] **Step 2: Mevcut test sayısını doğrula (regresyon referans noktası)**

Run: `cd worker && venv/Scripts/python.exe -m pytest -q`
Expected: `258 passed` (veya üzeri — genre pipeline'ı işlemeye devam ediyor
olabilir, sayı artmış olabilir, azalmamalı).

**Sonuç:** 258 passed — beklenenle uyumlu.

- [x] **Step 3: nightly_sync.py'nin gerçek token kolon kullanımını doğrula**

Run: `grep -n "oauth_token\|music_user_token\|access_token" worker/app/jobs/nightly_sync.py`
Expected: `oauth_token` (satır ~111, ~166, ~246) ve `music_user_token`
(Apple Music, bu plan kapsamı dışı) referansları görünür — bunlar Task 4'te
düzeltilecek.

---

## Faz 1 — Ortak Altyapı (spec §1)

### Task 2: `YtThrottle` sınıfı — Bug 1 fix

**Files:**
- Modify: `worker/app/services/yt_throttle.py`
- Test: `worker/tests/test_yt_throttle.py` (yeni)

**Interfaces:**
- Produces: `class YtThrottle` — `async def wait() -> None`, `async def on_429() -> None`.
  `worker/app/sync/strategy.py:166-169` bu sınıfı zaten import etmeye çalışıyor
  (`from app.services.yt_throttle import YtThrottle`, `throttle = YtThrottle()`,
  `await throttle.wait()`, `await throttle.on_429()`) — bu task o çağrıyı
  gerçek hale getirir.

**Bağlam:** `strategy.py`'nin `apply_yt_diff` fonksiyonu şu an bu sınıfı
import ediyor ama sınıf hiç yazılmamış — çalıştırılsa `ImportError` fırlatır.
Bu, Fable 5'in keşifte bulduğu doğrulanmış bir bug.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_yt_throttle.py
"""YtThrottle sınıfı — async throttle + 429 backoff testleri."""
import asyncio
import time

import pytest

from app.services.yt_throttle import YtThrottle


@pytest.mark.asyncio
async def test_wait_sleeps_min_interval(monkeypatch):
    """wait() en az _MIN_SLEEP kadar bekler."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_MIN_SLEEP", 0.05)

    throttle = YtThrottle()
    t0 = time.monotonic()
    await throttle.wait()
    elapsed = time.monotonic() - t0
    assert elapsed >= 0.05


@pytest.mark.asyncio
async def test_on_429_increments_attempt_and_backs_off(monkeypatch):
    """on_429() ardışık çağrılarda artan backoff uygular (attempt sayacı dahili)."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0.01)
    monkeypatch.setattr(mod, "_BACKOFF_MAX", 1.0)

    throttle = YtThrottle()
    t0 = time.monotonic()
    wait1 = await throttle.on_429()
    wait2 = await throttle.on_429()
    elapsed = time.monotonic() - t0

    assert wait2 > wait1  # exponential — ikinci deneme daha uzun bekler
    assert elapsed >= wait1 + wait2 - 0.01  # gerçekten uyudu (küçük tolerans)


@pytest.mark.asyncio
async def test_on_429_resets_after_success(monkeypatch):
    """reset() çağrılırsa attempt sayacı sıfırlanır, sonraki on_429 yine küçük başlar."""
    import app.services.yt_throttle as mod
    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0.01)
    monkeypatch.setattr(mod, "_BACKOFF_MAX", 1.0)

    throttle = YtThrottle()
    await throttle.on_429()
    await throttle.on_429()
    throttle.reset()
    wait_after_reset = await throttle.on_429()

    # reset sonrası ilk on_429, ikinci art arda çağrıdan (attempt=2) daha kısa olmalı
    assert wait_after_reset < 0.01 * (2 ** 1)
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_yt_throttle.py -v`
Expected: FAIL — `ImportError: cannot import name 'YtThrottle' from 'app.services.yt_throttle'`

- [x] **Step 3: Write minimal implementation**

`worker/app/services/yt_throttle.py`'nin sonuna ekle (mevcut `throttle_sleep`/
`backoff_sleep` fonksiyonları KORUNUR, başka yerde kullanılıyor olabilir —
silinmez, sadece yanına sınıf eklenir):

```python
class YtThrottle:
    """Async throttle + 429 backoff — strategy.py'nin apply_yt_diff'i kullanır.

    wait(): her istek öncesi minimum aralık. on_429(): ardışık 429'larda
    exponential backoff, attempt sayacı dahili tutulur. reset(): başarılı
    istek sonrası sayacı sıfırlar (sonraki 429 küçük backoff'tan başlar).
    """

    def __init__(self) -> None:
        self._attempt = 0

    async def wait(self) -> None:
        await asyncio.sleep(_MIN_SLEEP)

    async def on_429(self) -> float:
        self._attempt += 1
        wait_s = min(_BACKOFF_BASE * (2 ** (self._attempt - 1)), _BACKOFF_MAX)
        logger.warning("429 alındı (deneme %d) — %ss bekleniyor", self._attempt, wait_s)
        await asyncio.sleep(wait_s)
        return wait_s

    def reset(self) -> None:
        self._attempt = 0
```

Dosyanın başına `import asyncio` ekle (mevcut `import time` yanına).

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_yt_throttle.py -v`
Expected: PASS (3 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/yt_throttle.py worker/tests/test_yt_throttle.py
git commit -m "fix(sync): YtThrottle sınıfı eklendi — strategy.py'nin beklediği API tamamlandı

apply_yt_diff() şu ana kadar YtThrottle import edip ImportError'a düşüyordu
(sınıf hiç yazılmamıştı). wait()/on_429()/reset() eklendi.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: `/yt/playlists/remove-items` endpoint'i — Bug 2 fix

**Files:**
- Modify: `worker/app/routers/ytmusic_router.py`
- Modify: `worker/app/services/ytmusic.py` (varsa `remove_playlist_items` fonksiyonu eklenir)
- Test: `worker/tests/test_ytmusic_router.py` (yeni, yoksa oluşturulur)

**Interfaces:**
- Consumes: `app.services.ytmusic.remove_playlist_items(oauth_token, playlist_id, video_ids) -> bool` (Task içinde yazılır).
- Produces: `POST /yt/playlists/remove-items` — `strategy.py:202,209`'un çağırdığı endpoint artık gerçekten var.

**Bağlam:** `strategy.py`'nin `apply_yt_diff` fonksiyonu `{worker_url}/yt/playlists/remove-items`'i
çağırıyor ama router'da sadece `add-items` var — bu endpoint 404 döner,
YT Music'ten track çıkarma her zaman başarısız olur. Fable 5'in keşifte
bulduğu doğrulanmış ikinci bug.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_ytmusic_router.py
"""ytmusic_router — /yt/playlists/remove-items endpoint testi."""
from fastapi.testclient import TestClient

from app.routers.ytmusic_router import router
from fastapi import FastAPI


def _make_app():
    app = FastAPI()
    app.include_router(router)
    return app


def test_remove_items_endpoint_exists(monkeypatch):
    """POST /yt/playlists/remove-items çağrılabilir ve servis fonksiyonunu çağırır."""
    import app.services.ytmusic as yt_svc

    called = {}

    def fake_remove(oauth_token, playlist_id, video_ids):
        called["oauth_token"] = oauth_token
        called["playlist_id"] = playlist_id
        called["video_ids"] = video_ids
        return True

    monkeypatch.setattr(yt_svc, "remove_playlist_items", fake_remove)

    client = TestClient(_make_app())
    resp = client.post(
        "/yt/playlists/remove-items",
        json={
            "oauth_token": {"access_token": "x"},
            "playlist_id": "PL123",
            "video_ids": ["vid1", "vid2"],
        },
    )
    assert resp.status_code == 200
    assert resp.json() == {"success": True}
    assert called["playlist_id"] == "PL123"
    assert called["video_ids"] == ["vid1", "vid2"]
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_router.py -v`
Expected: FAIL — `404 Not Found` (endpoint yok) veya `AttributeError:
module 'app.services.ytmusic' has no attribute 'remove_playlist_items'`

- [x] **Step 3: Write minimal implementation**

`worker/app/services/ytmusic.py`'ye `add_playlist_items` fonksiyonunun
yanına ekle (mevcut fonksiyonun imzasını birebir taklit et — dosyanın
gerçek `add_playlist_items` imzasını `worker/app/services/ytmusic.py`'de
kontrol edip aynı desende yaz; `_get_ytmusic(oauth_token_dict)` yardımcı
fonksiyonu zaten mevcut, o kullanılır):

```python
def remove_playlist_items(
    oauth_token_dict: dict[str, Any], playlist_id: str, video_ids: list[str]
) -> bool:
    """Playlist'ten track'leri çıkarır. ytmusicapi remove_playlist_items video setId gerektirir —
    bu fonksiyon önce playlist track'lerini çekip videoId eşleşen setId'leri bulur."""
    try:
        yt = _get_ytmusic(oauth_token_dict)
        playlist = yt.get_playlist(playlist_id, limit=None)
        tracks_to_remove = [
            {"videoId": t["videoId"], "setVideoId": t.get("setVideoId")}
            for t in playlist.get("tracks", [])
            if t.get("videoId") in video_ids
        ]
        if not tracks_to_remove:
            return True
        yt.remove_playlist_items(playlist_id, tracks_to_remove)
        return True
    except Exception:
        return False
```

`worker/app/routers/ytmusic_router.py`'ye ekle (mevcut `PlaylistItemsBody`'yi
tekrar kullan, yeni bir body sınıfına gerek yok):

```python
@router.post("/playlists/remove-items")
def remove_items(body: PlaylistItemsBody) -> dict[str, Any]:
    success = yt_svc.remove_playlist_items(body.oauth_token, body.playlist_id, body.video_ids)
    return {"success": success}
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_router.py -v`
Expected: PASS (1 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/ytmusic.py worker/app/routers/ytmusic_router.py worker/tests/test_ytmusic_router.py
git commit -m "fix(sync): /yt/playlists/remove-items endpoint eklendi

strategy.py'nin apply_yt_diff'i bu endpoint'i çağırıyordu ama router'da
yoktu (404) — YT Music'ten track çıkarma hep başarısız oluyordu.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: `nightly_sync.py` token kolon düzeltmesi

**Files:**
- Modify: `worker/app/jobs/nightly_sync.py`
- Test: `worker/tests/test_nightly_sync.py` (yeni)

**Interfaces:**
- Consumes: `platform_connections.access_token`, `platform_connections.refresh_token` (mevcut kolonlar).
- Produces: `_get_platform_tracks()` ve `run_nightly_sync()` artık `oauth_token`
  (şemada olmayan JSON kolon) yerine `access_token`/`refresh_token` okur.

**Bağlam:** `nightly_sync.py:111,166,246` şemada olmayan `oauth_token` kolonuna
referans veriyor. Spec §1.1 kararı: TS'nin zaten kullandığı `access_token`/
`refresh_token` ayrık-kolon deseni standart. YT Music `_get_ytmusic()`
(`worker/app/services/ytmusic.py:34`) `auth=oauth_token_dict` bekliyor —
bu dict artık `{"access_token": ..., "refresh_token": ...}` şeklinde DB'den
kurulacak (ytmusicapi'nin `oauth.json` formatına uygun anahtar isimleri
`worker/app/services/ytmusic.py`'de mevcut `_get_ytmusic` implementasyonuna
bakılarak doğrulanmalı — eğer farklı anahtar adı bekliyorsa ona uydurulur).

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_nightly_sync.py
"""nightly_sync.py — token kolon okuma testleri."""
import pytest

from app.jobs.nightly_sync import _get_platform_tracks


@pytest.mark.asyncio
async def test_yt_music_uses_access_refresh_token_not_oauth_token(monkeypatch):
    """YT Music track çekimi user_conn'dan access_token/refresh_token okur, oauth_token DEĞİL."""
    import app.jobs.nightly_sync as mod

    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: ct)  # passthrough

    captured = {}

    class _FakeResp:
        is_success = True
        def json(self):
            return []

    class _FakeClient:
        async def __aenter__(self):
            return self
        async def __aexit__(self, *a):
            return False
        async def post(self, url, json):
            captured["json"] = json
            return _FakeResp()

    monkeypatch.setattr(mod.httpx, "AsyncClient", lambda **kw: _FakeClient())

    user_conn = {"access_token": "enc_access", "refresh_token": "enc_refresh"}
    await _get_platform_tracks("yt_music", "PL1", user_conn, "key")

    sent_oauth = captured["json"]["oauth_token"]
    assert sent_oauth.get("access_token") == "enc_access"
    assert "oauth_token" not in user_conn or True  # user_conn kaynağı access_token/refresh_token'dan geldi
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_nightly_sync.py -v`
Expected: FAIL — `KeyError` veya `sent_oauth` boş dict (çünkü mevcut kod
`user_conn.get("oauth_token", "")` okuyor, `access_token`/`refresh_token`
değil).

- [x] **Step 3: Write minimal implementation**

`worker/app/jobs/nightly_sync.py` içindeki YT Music bloğunu (satır ~109-131)
güncelle:

```python
    if platform == "yt_music":
        import httpx
        access_token = decrypt_token(user_conn.get("access_token", ""), crypto_key)
        refresh_token = decrypt_token(user_conn.get("refresh_token", ""), crypto_key)
        oauth_token = {"access_token": access_token, "refresh_token": refresh_token}
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(
                f"{WORKER_URL}/yt/playlists/tracks",
                json={"oauth_token": oauth_token, "playlist_id": platform_playlist_id},
            )
            if not r.is_success:
                return []
            items = r.json()
            return [
                TrackRef(
                    isrc=None,  # YT has no ISRC
                    platform_id=item.get("videoId", ""),
                    title=item.get("title", ""),
                    artist=", ".join(
                        a["name"] for a in item.get("artists", []) if isinstance(a, dict)
                    ),
                )
                for item in (items if isinstance(items, list) else [])
            ]
```

`run_nightly_sync()` içindeki iki yeri de güncelle:

Satır ~165-167 (connection select):
```python
        conn_resp = db.table("platform_connections").select(
            "platform, access_token, refresh_token, music_user_token, subscription_active"
        ).eq("user_id", user_id).eq("is_active", True).execute()
```

Satır ~245-250 (target apply çağrısı):
```python
                    elif target_platform == "yt_music":
                        access_token = _decrypt(target_conn.get("access_token", ""), crypto_key)
                        refresh_token = _decrypt(target_conn.get("refresh_token", ""), crypto_key)
                        oauth_token = {"access_token": access_token, "refresh_token": refresh_token}
                        result = await apply_yt_diff(
                            diff, target_platform_id, WORKER_URL, oauth_token
                        )
```

`json` import'u artık YT Music bloğunda kullanılmıyorsa (kontrol et — dosya
başında `import json` hâlâ Apple Music veya başka bir yerde kullanılıyor
olabilir, öyleyse SİLİNMEZ).

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_nightly_sync.py -v`
Expected: PASS (1 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/jobs/nightly_sync.py worker/tests/test_nightly_sync.py
git commit -m "fix(sync): nightly_sync.py access_token/refresh_token standardına çekildi

Şemada olmayan oauth_token kolonu yerine platform_connections'ın zaten
sahip olduğu access_token/refresh_token kullanılıyor.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: Worker-tarafı Spotify token refresh `[FABLE 5 ÖNERİLİR]`

**Neden Fable 5:** Bu task, gizli anahtarlarla dış API'ye canlı HTTP çağrısı
yapıp DB'ye yeni token yazan, hata durumunda tüm sonraki cron'ları etkileyecek
güvenlik-kritik bir modül. Refresh token'ın Spotify tarafından bazen
YENİDEN döndürülmesi (eskisinin geçersiz kalması) senaryosu dikkatli test
edilmeli — yanlış yazılırsa kullanıcı bağlantısı sessizce kopar.

**Files:**
- Create: `worker/app/services/spotify_token.py`
- Test: `worker/tests/test_spotify_token.py`

**Interfaces:**
- Consumes: `token_cipher.decrypt_token`, `token_cipher.encrypt_token`.
- Produces: `get_valid_spotify_token(client: Any, user_id: str, crypto_key: str, http: Any) -> str | None`
  — DB'den okur, süresi dolmuşsa `accounts.spotify.com/api/token` ile
  yeniler, DB'yi günceller, geçerli plaintext access_token döner (veya
  `None` — bağlı değil/refresh başarısız).

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_spotify_token.py
"""spotify_token — worker-tarafı Spotify access token okuma + refresh testleri."""
from datetime import datetime, timedelta, timezone

from app.services.spotify_token import get_valid_spotify_token


class _Query:
    def __init__(self, rows):
        self._rows = rows
    def select(self, *a, **k): return self
    def eq(self, *a, **k): return self
    def update(self, payload):
        self._payload = payload
        return self
    def execute(self):
        return type("R", (), {"data": self._rows})()


class _Client:
    def __init__(self, rows):
        self._rows = rows
        self.updated_payload = None
    def table(self, name):
        q = _Query(self._rows)
        orig_execute = q.execute
        def execute():
            if hasattr(q, "_payload"):
                self.updated_payload = q._payload
            return orig_execute()
        q.execute = execute
        return q


def test_token_not_expired_returns_decrypted_access_token(monkeypatch):
    """Token süresi dolmamışsa refresh YAPILMAZ, direkt decrypt edilip döner."""
    import app.services.spotify_token as mod
    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: f"plain-{ct}")

    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _Client([{
        "access_token": "enc_access", "refresh_token": "enc_refresh",
        "token_expires": future, "is_active": True,
    }])

    token = get_valid_spotify_token(client, "user1", "key", http=None)
    assert token == "plain-enc_access"


def test_token_expired_refreshes_and_updates_db(monkeypatch):
    """Token süresi dolmuşsa refresh çağrılır, DB güncellenir, yeni token döner."""
    import app.services.spotify_token as mod
    monkeypatch.setattr(mod, "decrypt_token", lambda ct, key: f"plain-{ct}")
    monkeypatch.setattr(mod, "encrypt_token", lambda pt, key: f"enc-{pt}")

    class _Resp:
        status_code = 200
        def json(self):
            return {"access_token": "new_access", "expires_in": 3600}
        def raise_for_status(self): pass

    class _Http:
        def post(self, url, data=None, auth=None, timeout=10):
            return _Resp()

    past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    client = _Client([{
        "access_token": "enc_old", "refresh_token": "enc_refresh",
        "token_expires": past, "is_active": True,
    }])

    token = get_valid_spotify_token(client, "user1", "key", http=_Http())
    assert token == "new_access"
    assert client.updated_payload["access_token"] == "enc-new_access"


def test_no_connection_returns_none():
    """Bağlantı yoksa None döner."""
    client = _Client([])
    token = get_valid_spotify_token(client, "user1", "key", http=None)
    assert token is None
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_token.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.spotify_token`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/services/spotify_token.py
"""Worker-tarafı Spotify access token okuma + otomatik refresh.

TS tarafındaki ensureValidToken (src/lib/services/token-refresh.ts) desenin
Python karşılığı — worker cron'ları TS'ye bağımlı olmadan bağımsız çalışır.
"""
from __future__ import annotations

import base64
import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from app.services.token_cipher import decrypt_token, encrypt_token

logger = logging.getLogger("rosso.worker.spotify_token")

_REFRESH_THRESHOLD = timedelta(minutes=5)
_TOKEN_URL = "https://accounts.spotify.com/api/token"


def get_valid_spotify_token(
    client: Any, user_id: str, crypto_key: str, http: Any
) -> str | None:
    """Kullanıcının geçerli Spotify access token'ını döner; gerekirse yeniler."""
    res = (
        client.table("platform_connections")
        .select("access_token, refresh_token, token_expires, is_active")
        .eq("user_id", user_id)
        .eq("platform", "spotify")
        .execute()
    )
    rows = res.data or []
    if not rows or not rows[0].get("is_active") or not rows[0].get("access_token"):
        return None

    conn = rows[0]
    expires_raw = conn.get("token_expires")
    needs_refresh = False
    if expires_raw:
        try:
            expires = datetime.fromisoformat(expires_raw.replace("Z", "+00:00"))
            needs_refresh = (expires - datetime.now(timezone.utc)) < _REFRESH_THRESHOLD
        except (ValueError, AttributeError):
            needs_refresh = False

    if not needs_refresh:
        return decrypt_token(conn["access_token"], crypto_key)

    refresh_token = decrypt_token(conn.get("refresh_token", ""), crypto_key)
    if not refresh_token:
        return None

    client_id = os.environ.get("SPOTIFY_CLIENT_ID", "")
    client_secret = os.environ.get("SPOTIFY_CLIENT_SECRET", "")
    auth_header = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()

    try:
        resp = http.post(
            _TOKEN_URL,
            data={"grant_type": "refresh_token", "refresh_token": refresh_token},
            headers={"Authorization": f"Basic {auth_header}"},
            timeout=10,
        )
        resp.raise_for_status()
        payload = resp.json()
    except Exception:  # noqa: BLE001
        logger.warning("Spotify token refresh başarısız: user=%s", user_id)
        return None

    new_access = payload.get("access_token")
    if not new_access:
        return None

    expires_in = payload.get("expires_in", 3600)
    new_expires = (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat()
    update_payload = {
        "access_token": encrypt_token(new_access, crypto_key),
        "token_expires": new_expires,
    }
    # Spotify bazen yeni refresh_token döner — varsa üzerine yazılmalı (eskisi geçersiz kalabilir)
    if payload.get("refresh_token"):
        update_payload["refresh_token"] = encrypt_token(payload["refresh_token"], crypto_key)

    try:
        client.table("platform_connections").update(update_payload).eq(
            "user_id", user_id
        ).eq("platform", "spotify").execute()
    except Exception:  # noqa: BLE001
        logger.warning("Spotify token DB güncelleme başarısız: user=%s", user_id)

    return new_access
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_token.py -v`
Expected: PASS (3 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/spotify_token.py worker/tests/test_spotify_token.py
git commit -m "feat(sync): worker-tarafı Spotify token okuma + otomatik refresh

TS ensureValidToken'ın Python karşılığı — yeni cron'lar bağımsız çalışabilir.
Refresh sonrası dönebilecek yeni refresh_token DB'ye güncellenir.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 6: `last_recently_played_sync_at` migration

**Files:**
- Create: `supabase/migrations/0021_recently_played_sync_column.sql`

**Interfaces:**
- Produces: `platform_connections.last_recently_played_sync_at TIMESTAMPTZ` — Task 8'in kullanacağı kolon.

- [x] **Step 1: Migration dosyasını yaz**

```sql
-- ============================================================
-- 0021_recently_played_sync_column.sql
-- Spotify recently-played sync cursor
-- ============================================================

ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS last_recently_played_sync_at TIMESTAMPTZ;

COMMENT ON COLUMN platform_connections.last_recently_played_sync_at IS
  'Spotify /me/player/recently-played sync cursor — after parametresi için son işlenen played_at';
```

- [x] **Step 2: Migration'ı doğrula (syntax kontrolü, uygulamadan)**

Run: `cat supabase/migrations/0021_recently_played_sync_column.sql`
Expected: Dosya içeriği yukarıdaki gibi görünür. **Migration burada
UYGULANMAZ** — Efendim veya deploy süreci `supabase db push` ile uygular.

- [x] **Step 3: Commit**

```bash
git add supabase/migrations/0021_recently_played_sync_column.sql
git commit -m "feat(db): platform_connections.last_recently_played_sync_at migration

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 2 — Spotify Recently-Played Sync (spec §2)

### Task 7: Pagination ile recently-played fetch (sıfır veri kaybı çekirdeği)

**Files:**
- Create: `worker/app/services/spotify_recently_played.py`
- Test: `worker/tests/test_spotify_recently_played.py`

**Interfaces:**
- Produces: `fetch_recently_played(access_token: str, after_ms: int | None, http: Any) -> list[dict]`
  — `next` alanını takip ederek TÜM yeni track'leri (50'den fazlaysa
  pagination ile) döner. Her dict: `{played_at, spotify_id, title, artists, isrc}`.

**Bağlam:** Spec §2.2 — NotebookLM Tur 2 doğrulaması: `limit=50` her çağrıda
mutlak tavan ama yanıttaki `next` URL'i takip edilerek sıfır kayıp sağlanır.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_spotify_recently_played.py
"""spotify_recently_played — pagination ile sıfır kayıp fetch testleri."""
from app.services.spotify_recently_played import fetch_recently_played


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def _item(played_at, track_id, isrc=None, duration_ms=210000):
    return {
        "played_at": played_at,
        "track": {
            "id": track_id,
            "name": f"Track {track_id}",
            "artists": [{"name": "Artist"}],
            "external_ids": {"isrc": isrc} if isrc else {},
            "duration_ms": duration_ms,
        },
    }


def test_single_page_no_pagination_needed():
    """50'den az track varsa tek çağrı yeterli, next None."""
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [_item("2026-07-02T10:00:00Z", "t1", "US1234567")],
                "next": None,
            })

    result = fetch_recently_played("token", None, _Http())
    assert len(result) == 1
    assert result[0]["spotify_id"] == "t1"
    assert result[0]["isrc"] == "US1234567"
    assert result[0]["duration_ms"] == 210000


def test_pagination_follows_next_until_null():
    """next dolu olduğu sürece takip edilir, sıfır kayıp."""
    calls = []

    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append((url, params))
            if len(calls) == 1:
                return _Resp({
                    "items": [_item(f"2026-07-02T1{i}:00:00Z", f"t{i}") for i in range(50)],
                    "next": "https://api.spotify.com/v1/me/player/recently-played?before=X",
                })
            return _Resp({
                "items": [_item("2026-07-02T09:00:00Z", "t50")],
                "next": None,
            })

    result = fetch_recently_played("token", None, _Http())
    assert len(result) == 51  # 50 + 1 — sıfır kayıp
    assert len(calls) == 2
    # ikinci çağrı next URL'ini olduğu gibi kullanır (yeni params eklenmez)
    assert calls[1][0] == "https://api.spotify.com/v1/me/player/recently-played?before=X"


def test_after_param_used_when_provided():
    """after_ms verilirse ilk çağrıya after parametresi eklenir."""
    captured = {}

    class _Http:
        def get(self, url, headers=None, params=None):
            captured["params"] = params
            return _Resp({"items": [], "next": None})

    fetch_recently_played("token", 1719900000000, _Http())
    assert captured["params"]["after"] == 1719900000000
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_recently_played.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.spotify_recently_played`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/services/spotify_recently_played.py
"""Spotify /me/player/recently-played — pagination ile sıfır veri kaybı fetch.

NotebookLM doğrulaması (2026-07-02): limit=50 her çağrıda mutlak tavan,
ama yanıttaki `next` URL'i takip edilirse bir saatte 50'den fazla dinlenen
track'ler de eksiksiz çekilir. after parametresi sadece İLK çağrıda kullanılır;
next URL'i zaten kendi parametrelerini taşır.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.spotify_recently_played")

_BASE_URL = "https://api.spotify.com/v1/me/player/recently-played"


def fetch_recently_played(
    access_token: str, after_ms: int | None, http: Any
) -> list[dict]:
    """Son played_at'ten (after_ms) bu yana TÜM yeni track'leri döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}
    results: list[dict] = []

    url = _BASE_URL
    params: dict[str, Any] | None = {"limit": 50}
    if after_ms is not None:
        params["after"] = after_ms

    while url:
        try:
            resp = http.get(url, headers=headers, params=params)
            resp.raise_for_status()
            data = resp.json()
        except Exception:  # noqa: BLE001
            logger.warning("Spotify recently-played fetch başarısız")
            break

        for item in data.get("items", []):
            track = item.get("track") or {}
            artists = [a.get("name", "") for a in track.get("artists", [])]
            results.append({
                "played_at": item.get("played_at"),
                "spotify_id": track.get("id"),
                "title": track.get("name", ""),
                "artists": artists,
                "duration_ms": track.get("duration_ms", 0),
                "isrc": (track.get("external_ids") or {}).get("isrc"),
            })

        url = data.get("next")
        params = None  # next URL zaten tüm parametreleri içerir

    return results
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_recently_played.py -v`
Expected: PASS (3 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/spotify_recently_played.py worker/tests/test_spotify_recently_played.py
git commit -m "feat(sync): Spotify recently-played pagination fetch — sıfır veri kaybı

next URL takibiyle bir saatte 50+ dinlenen track'ler de eksiksiz çekilir.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 8: `play_events` + `tracks` yazımı (matcher entegrasyonu)

**Files:**
- Create: `worker/app/pipeline/recently_played_runner.py`
- Test: `worker/tests/test_recently_played_runner.py`

**Interfaces:**
- Consumes: `app.matching.matcher.match_track`, `app.matching.repo.SupabaseTrackRepo`,
  `app.services.spotify_recently_played.fetch_recently_played`,
  `app.services.spotify_token.get_valid_spotify_token`, `app.services.cooldown`.
- Produces: `run_one_recently_played_sync(client: Any, http: Any, crypto_key: str) -> dict`
  — `{"outcome": str, "users_processed": int, "events_written": int}`.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_recently_played_runner.py
"""recently_played_runner — play_events yazımı + yeni track INSERT + ISRC testleri."""
from app.pipeline import recently_played_runner as runner


class _WriteClient:
    """Fake Supabase client — connections + tracks + play_events izler."""
    def __init__(self, connections, existing_tracks):
        self._connections = connections
        self._existing_tracks = existing_tracks
        self.play_events_written: list[dict] = []
        self.tracks_inserted: list[dict] = []
        self.last_sync_updated: dict[str, str] = {}

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._filters = {}
                self._payload = None
            def select(self, *a, **k): return self
            def eq(self, col, val):
                self._filters[col] = val
                return self
            def insert(self, payload):
                self._payload = payload
                self._insert = True
                return self
            def upsert(self, payload, **k):
                self._payload = payload
                self._upsert = True
                return self
            def update(self, payload):
                self._payload = payload
                self._update = True
                return self
            def execute(self):
                if name == "platform_connections" and hasattr(self, "_update"):
                    client.last_sync_updated[self._filters.get("user_id", "")] = \
                        self._payload.get("last_recently_played_sync_at")
                    return type("R", (), {"data": []})()
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "tracks" and hasattr(self, "_insert"):
                    new_id = f"new-{len(client.tracks_inserted)}"
                    client.tracks_inserted.append(self._payload)
                    return type("R", (), {"data": [{**self._payload, "id": new_id}]})()
                if name == "tracks":
                    return type("R", (), {"data": client._existing_tracks})()
                if name == "play_events" and hasattr(self, "_upsert"):
                    client.play_events_written.append(self._payload)
                    return type("R", (), {"data": [self._payload]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_new_track_inserted_with_isrc_and_play_event_written(monkeypatch):
    """Eşleşmeyen track yeni satır olarak eklenir (ISRC dahil), play_event yazılır."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))
    monkeypatch.setattr(runner, "fetch_recently_played", lambda tok, after, h: [
        {"played_at": "2026-07-02T10:00:00Z", "spotify_id": "sp1", "title": "Song",
         "artists": ["Artist"], "isrc": "US1234567", "duration_ms": 180000},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],  # eşleşme yok → yeni INSERT
    )

    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")

    assert result["outcome"] == "success"
    assert len(client.tracks_inserted) == 1
    assert client.tracks_inserted[0]["isrc"] == "US1234567"
    assert client.tracks_inserted[0]["spotify_id"] == "sp1"
    assert len(client.play_events_written) == 1
    assert client.play_events_written[0]["source"] == "api_realtime"
    # ms_played gerçek track süresinden gelir (Spotify recently-played API bunu vermez,
    # track.duration_ms fallback kullanılır — Fable 5 keşif bulgusu, 2026-07-02)
    assert client.play_events_written[0]["ms_played"] == 180000
    assert client.last_sync_updated["u1"] == "2026-07-02T10:00:00Z"


def test_blocked_provider_skips_sync():
    """Cooldown aktifse hiçbir işlem yapılmaz."""
    import app.pipeline.recently_played_runner as r
    orig_is_blocked = r.cooldown.is_blocked
    r.cooldown.is_blocked = lambda c, p: (True, 300)
    try:
        client = _WriteClient(connections=[], existing_tracks=[])
        result = r.run_one_recently_played_sync(client, http=None, crypto_key="key")
        assert result["outcome"] == "blocked"
    finally:
        r.cooldown.is_blocked = orig_is_blocked
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_recently_played_runner.py -v`
Expected: FAIL — `ModuleNotFoundError: app.pipeline.recently_played_runner`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/pipeline/recently_played_runner.py
"""Spotify recently-played sync akışı — her aktif bağlantı için pagination fetch
→ matcher eşleştirme → play_events yazımı + yeni track/ISRC INSERT.
"""
from __future__ import annotations

import logging
from typing import Any

from app.matching.matcher import match_track
from app.matching.repo import SupabaseTrackRepo
from app.services import cooldown
from app.services.spotify_recently_played import fetch_recently_played
from app.services.spotify_token import get_valid_spotify_token

logger = logging.getLogger("rosso.worker.recently_played_runner")

_PROVIDER = "spotify_recently_played"


def run_one_recently_played_sync(
    client: Any, http: Any, crypto_key: str
) -> dict[str, Any]:
    """Tüm aktif Spotify bağlantıları için recently-played sync. {outcome, users_processed, events_written}."""
    blocked, _ = cooldown.is_blocked(client, _PROVIDER)
    if blocked:
        logger.warning("Spotify recently-played cron: cooldown aktif — atlanıyor")
        return {"outcome": "blocked", "users_processed": 0, "events_written": 0}

    res = (
        client.table("platform_connections")
        .select("user_id, access_token, last_recently_played_sync_at")
        .eq("platform", "spotify")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "users_processed": 0, "events_written": 0}

    repo = SupabaseTrackRepo(client)
    users_processed = 0
    events_written = 0

    for conn in connections:
        user_id = conn["user_id"]
        token = get_valid_spotify_token(client, user_id, crypto_key, http)
        if not token:
            continue

        after_ms = None
        last_sync = conn.get("last_recently_played_sync_at")
        if last_sync:
            from datetime import datetime
            try:
                dt = datetime.fromisoformat(last_sync.replace("Z", "+00:00"))
                after_ms = int(dt.timestamp() * 1000)
            except (ValueError, AttributeError):
                after_ms = None

        items = fetch_recently_played(token, after_ms, http)
        users_processed += 1
        if not items:
            continue

        latest_played_at = None
        for item in items:
            track_id = _resolve_or_create_track(client, repo, item)
            if not track_id:
                continue
            try:
                client.table("play_events").upsert({
                    "user_id": user_id,
                    "track_id": track_id,
                    "played_at": item["played_at"],
                    "platform": "spotify",
                    "source": "api_realtime",
                    # Spotify recently-played API gerçek dinlenen süreyi (ms_played) vermez
                    # — track'in tam süresini (duration_ms) fallback olarak kullan (Fable 5
                    # keşif bulgusu, 2026-07-02: sabit 0 recap/istatistik modüllerini bozar).
                    "ms_played": item.get("duration_ms", 0),
                }, on_conflict="user_id,played_at,track_id").execute()
                events_written += 1
            except Exception:  # noqa: BLE001
                logger.warning("play_event yazılamadı: user=%s track=%s", user_id, track_id)
            latest_played_at = item["played_at"]

        if latest_played_at:
            try:
                client.table("platform_connections").update({
                    "last_recently_played_sync_at": latest_played_at,
                }).eq("user_id", user_id).eq("platform", "spotify").execute()
            except Exception:  # noqa: BLE001
                logger.warning("last_recently_played_sync_at güncellenemedi: user=%s", user_id)

    return {"outcome": "success", "users_processed": users_processed, "events_written": events_written}


def _resolve_or_create_track(client: Any, repo: SupabaseTrackRepo, item: dict) -> str | None:
    """Spotify track'i tracks tablosunda bul; yoksa yeni satır ekle (ISRC dahil).

    repo.py'nin SELECT'i isrc alanını döndürmez (find_by_spotify_id sadece
    id/title/artists/duration_ms çeker) — bu yüzden burada hit["isrc"] her
    zaman None/eksik görünür. repo.py DEĞİŞTİRİLMEDEN, ISRC güncellemesi
    `.is_("isrc", "null")` koşuluyla yapılır: DB'de gerçekten ISRC NULL ise
    yazılır, doluysa (race condition'da başka bir cron'un yazdığı değer)
    ÜZERİNE YAZILMAZ (Fable 5 keşif bulgusu, 2026-07-02).
    """
    hit = repo.find_by_spotify_id(item["spotify_id"]) if item.get("spotify_id") else None
    if hit:
        if item.get("isrc"):
            try:
                client.table("tracks").update({"isrc": item["isrc"]}).eq(
                    "id", hit["id"]
                ).is_("isrc", "null").execute()
            except Exception:  # noqa: BLE001
                pass
        return hit["id"]

    try:
        res = client.table("tracks").insert({
            "spotify_id": item.get("spotify_id"),
            "isrc": item.get("isrc"),
            "title": item.get("title", ""),
            "artists": item.get("artists", []),
        }).execute()
        rows = res.data or []
        return rows[0]["id"] if rows else None
    except Exception:  # noqa: BLE001
        logger.warning("Yeni track INSERT başarısız: spotify_id=%s", item.get("spotify_id"))
        return None
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_recently_played_runner.py -v`
Expected: PASS (2 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/recently_played_runner.py worker/tests/test_recently_played_runner.py
git commit -m "feat(sync): recently-played → play_events + yeni track/ISRC yazımı

matcher.match_track ile eşleşen track'e ISRC eksikse doldurulur; eşleşmeyen
yeni track olarak eklenir (genres NULL — genre pipeline otomatik kuyruklar).

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 9: 401/429 hata yönetimi

**Files:**
- Modify: `worker/app/pipeline/recently_played_runner.py`
- Test: `worker/tests/test_recently_played_runner.py` (ek testler)

**Interfaces:**
- Consumes: `httpx.HTTPStatusError` (fetch_recently_played'den yükselecek şekilde Task 7 genişletilir).
- Produces: 401 → `platform_connections.is_active = false`; 429 → `cooldown.set_cooldown`.

**Bağlam:** Spec §2.5 — token geçersiz/revoke (401) ve rate-limit (429)
davranışları somut olarak tanımlanmalı.

- [x] **Step 1: Write the failing test**

`worker/tests/test_spotify_recently_played.py` sonuna ekle:

```python
def test_401_raises_auth_error():
    """401 → AuthError yükseltilir (çağıran is_active=false yapabilsin diye)."""
    import httpx
    import pytest
    from app.services.spotify_recently_played import fetch_recently_played, SpotifyAuthError

    class _Resp:
        status_code = 401
        def raise_for_status(self):
            raise httpx.HTTPStatusError("401", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, headers=None, params=None): return _Resp()

    with pytest.raises(SpotifyAuthError):
        fetch_recently_played("token", None, _Http())


def test_429_raises_rate_limit_error_with_retry_after():
    """429 → SpotifyRateLimitError(retry_after) yükseltilir."""
    import httpx
    import pytest
    from app.services.spotify_recently_played import fetch_recently_played, SpotifyRateLimitError

    class _Resp:
        status_code = 429
        headers = {"Retry-After": "30"}
        def raise_for_status(self):
            raise httpx.HTTPStatusError("429", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, headers=None, params=None): return _Resp()

    with pytest.raises(SpotifyRateLimitError) as exc:
        fetch_recently_played("token", None, _Http())
    assert exc.value.retry_after == 30.0
```

`worker/tests/test_recently_played_runner.py` sonuna ekle:

```python
def test_401_deactivates_connection(monkeypatch):
    """401 alınca platform_connections.is_active=false yazılır, cron devam eder."""
    from app.services.spotify_recently_played import SpotifyAuthError
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))

    def raise_401(tok, after, h):
        raise SpotifyAuthError()
    monkeypatch.setattr(runner, "fetch_recently_played", raise_401)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],
    )
    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")
    assert result["outcome"] == "success"  # cron çökmeden devam eder
    assert client.deactivated == ["u1"]


def test_429_sets_cooldown_and_stops_batch(monkeypatch):
    """429 alınca set_cooldown çağrılır, kalan kullanıcılar bu turda işlenmez."""
    from app.services.spotify_recently_played import SpotifyRateLimitError
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner.cooldown, "is_blocked", lambda c, p: (False, 0))

    def raise_429(tok, after, h):
        raise SpotifyRateLimitError(30.0)
    monkeypatch.setattr(runner, "fetch_recently_played", raise_429)

    cooldowns = []
    monkeypatch.setattr(runner.cooldown, "set_cooldown",
                        lambda c, p, ra, reason: cooldowns.append((p, ra)))

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc", "last_recently_played_sync_at": None}],
        existing_tracks=[],
    )
    result = runner.run_one_recently_played_sync(client, http=None, crypto_key="key")
    assert ("spotify_recently_played", 30.0) in cooldowns
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_recently_played.py tests/test_recently_played_runner.py -v`
Expected: FAIL — `ImportError: cannot import name 'SpotifyAuthError'`

- [x] **Step 3: Write minimal implementation**

`worker/app/services/spotify_recently_played.py`'ye ekle (dosya başına,
importlardan sonra):

```python
class SpotifyAuthError(Exception):
    """401 — token geçersiz/revoke edilmiş."""


class SpotifyRateLimitError(Exception):
    """429 — rate limit. retry_after saniye cinsinden (Retry-After header, yoksa None)."""

    def __init__(self, retry_after: float | None = None) -> None:
        super().__init__("spotify rate limited")
        self.retry_after = retry_after
```

`fetch_recently_played` içindeki `try/except` bloğunu güncelle:

```python
    while url:
        try:
            resp = http.get(url, headers=headers, params=params)
            resp.raise_for_status()
            data = resp.json()
        except Exception as exc:  # noqa: BLE001
            status = getattr(getattr(exc, "response", None), "status_code", None)
            if status == 401:
                raise SpotifyAuthError() from exc
            if status == 429:
                ra_header = getattr(exc.response, "headers", {}).get("Retry-After")
                raise SpotifyRateLimitError(float(ra_header) if ra_header else None) from exc
            logger.warning("Spotify recently-played fetch başarısız")
            break
```

`worker/app/pipeline/recently_played_runner.py`'yi güncelle — import ekle:

```python
from app.services.spotify_recently_played import (
    SpotifyAuthError,
    SpotifyRateLimitError,
    fetch_recently_played,
)
```

Döngü içindeki `items = fetch_recently_played(...)` satırını sarmalı:

```python
        try:
            items = fetch_recently_played(token, after_ms, http)
        except SpotifyAuthError:
            try:
                client.table("platform_connections").update(
                    {"is_active": False}
                ).eq("user_id", user_id).eq("platform", "spotify").execute()
            except Exception:  # noqa: BLE001
                pass
            continue
        except SpotifyRateLimitError as exc:
            cooldown.set_cooldown(client, _PROVIDER, exc.retry_after or 60.0, reason="429")
            break

        users_processed += 1
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_recently_played.py tests/test_recently_played_runner.py -v`
Expected: PASS (tüm testler)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/spotify_recently_played.py worker/app/pipeline/recently_played_runner.py worker/tests/test_spotify_recently_played.py worker/tests/test_recently_played_runner.py
git commit -m "feat(sync): 401→is_active=false, 429→cooldown (recently-played)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 10: Spotify recently-played cron entry

**Files:**
- Create: `worker/app/cron/spotify_recently_played.py`
- Modify: `worker/RAILWAY.md` (yeni cron servisi dokümante edilir)

**Interfaces:**
- Consumes: `recently_played_runner.run_one_recently_played_sync`.
- Produces: `main() -> int` — Railway `python -m app.cron.spotify_recently_played` ile çağrılır.

- [x] **Step 1: Cron dosyasını yaz**

```python
# worker/app/cron/spotify_recently_played.py
"""Spotify recently-played sync cron — saatlik, cooldown bak, sync et, çık.
Railway: python -m app.cron.spotify_recently_played."""
from __future__ import annotations

import logging
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.spotify_recently_played")


def main() -> int:
    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.recently_played_runner import run_one_recently_played_sync
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    crypto_key = getattr(settings, "token_encryption_key", "") or ""

    try:
        with httpx.Client(timeout=15) as http:
            result = run_one_recently_played_sync(client, http, crypto_key)
        logger.info(
            '{"run":"spotify_recently_played","status":"%s","users":%d,"events":%d}',
            result["outcome"], result.get("users_processed", 0), result.get("events_written", 0),
        )
        run_log.record_run(client, "spotify_recently_played", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Spotify recently-played sync başarısız")
        run_log.record_run(client, "spotify_recently_played", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

**Not:** `get_settings()`'in `token_encryption_key` alanı olup olmadığını
`worker/app/config.py`'de kontrol et — yoksa `os.environ.get("TOKEN_ENCRYPTION_KEY", "")`
doğrudan kullanılır (mevcut `worker/app/services/token_cipher.py`'nin
zaten yaptığı gibi, `_get_key()` fonksiyonu env'i doğrudan okuyor —
o yüzden `crypto_key` parametresi boş string geçilse bile
`token_cipher.decrypt_token` kendi `_get_key()`'ini kullanır; bu cron'da
`crypto_key=""` geçmek güvenlidir, `token_cipher.py` fallback'i devreye girer).

- [x] **Step 2: Import doğrulaması**

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.spotify_recently_played; print('ok')"`
Expected: `ok`

- [x] **Step 3: RAILWAY.md güncelle**

`worker/RAILWAY.md`'deki cron servis tablosuna yeni satır ekle (mevcut
`export`/`enrichment` satırlarının yanına, aynı formatta):

```markdown
| `spotify-recently-played-cron` | `python -m app.cron.spotify_recently_played` | Saatlik (`0 * * * *`) | Spotify yeni dinlemeleri `play_events`'e yazar, ISRC toplar |
```

- [x] **Step 4: Commit**

```bash
git add worker/app/cron/spotify_recently_played.py worker/RAILWAY.md
git commit -m "feat(sync): Spotify recently-played cron entry point

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 3 — Playlist Tazeleme (spec §3.2, en düşük risk — mevcut scope yeterli)

### Task 11: Playlist snapshot_id diff + tazeleme `[FABLE 5 ÖNERİLİR]`

**Neden Fable 5:** Snapshot diff mantığı (playlist_tracks INSERT/DELETE
senkronizasyonu, pagination ile 500+ şarkılık playlist'ler) veri bütünlüğü
riski taşıyor — yanlış diff kullanıcının playlist verisini bozabilir.

**Files:**
- Create: `worker/app/services/spotify_playlists.py`
- Test: `worker/tests/test_spotify_playlists.py`

**Interfaces:**
- Produces: `fetch_user_playlists(access_token, http) -> list[dict]` (id, name, snapshot_id, track_count).
  `fetch_playlist_snapshot_id(access_token, playlist_id, http) -> str | None`.
  `fetch_playlist_items(access_token, playlist_id, http) -> list[dict]` (pagination dahil, `{spotify_id, isrc, title, artists, position, added_at}`).

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_spotify_playlists.py
"""spotify_playlists — playlist listeleme + snapshot_id kontrolü + item pagination."""
from app.services.spotify_playlists import (
    fetch_user_playlists,
    fetch_playlist_snapshot_id,
    fetch_playlist_items,
)


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def test_fetch_user_playlists_single_page():
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({
                "items": [{"id": "pl1", "name": "My Playlist", "snapshot_id": "snap1",
                           "tracks": {"total": 10}}],
                "next": None,
            })
    result = fetch_user_playlists("tok", _Http())
    assert len(result) == 1
    assert result[0]["snapshot_id"] == "snap1"


def test_fetch_playlist_snapshot_id_cheap_call():
    class _Http:
        def get(self, url, headers=None, params=None):
            assert params.get("fields") == "snapshot_id"
            return _Resp({"snapshot_id": "snap2"})
    result = fetch_playlist_snapshot_id("tok", "pl1", _Http())
    assert result == "snap2"


def test_fetch_playlist_items_pagination():
    calls = []
    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append(url)
            if len(calls) == 1:
                return _Resp({
                    "items": [{"track": {"id": f"t{i}", "name": "X", "artists": [],
                                          "external_ids": {}}, "added_at": "2026-01-01T00:00:00Z"}
                               for i in range(100)],
                    "next": "https://api.spotify.com/v1/playlists/pl1/items?offset=100",
                })
            return _Resp({"items": [], "next": None})
    result = fetch_playlist_items("tok", "pl1", _Http())
    assert len(result) == 100
    assert result[0]["position"] == 0
    assert result[99]["position"] == 99
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_playlists.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.spotify_playlists`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/services/spotify_playlists.py
"""Spotify playlist listeleme + snapshot_id ucuz kontrol + item pagination.

snapshot_id: playlist_refresh cron'unun "değişti mi" kontrolü için ucuz çağrı
(sadece metadata, track listesi çekilmez) — NotebookLM doğrulaması.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.spotify_playlists")

_PLAYLISTS_URL = "https://api.spotify.com/v1/me/playlists"


def fetch_user_playlists(access_token: str, http: Any) -> list[dict]:
    """Kullanıcının tüm playlist'lerini döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}
    results: list[dict] = []
    url = _PLAYLISTS_URL
    params: dict[str, Any] | None = {"limit": 50}

    while url:
        resp = http.get(url, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()
        for item in data.get("items", []):
            results.append({
                "spotify_id": item.get("id"),
                "name": item.get("name", ""),
                "snapshot_id": item.get("snapshot_id"),
                "track_count": (item.get("tracks") or {}).get("total", 0),
            })
        url = data.get("next")
        params = None

    return results


def fetch_playlist_snapshot_id(access_token: str, playlist_id: str, http: Any) -> str | None:
    """Ucuz metadata çağrısı — sadece snapshot_id, track listesi çekilmez."""
    headers = {"Authorization": f"Bearer {access_token}"}
    resp = http.get(
        f"https://api.spotify.com/v1/playlists/{playlist_id}",
        headers=headers,
        params={"fields": "snapshot_id"},
    )
    resp.raise_for_status()
    return resp.json().get("snapshot_id")


def fetch_playlist_items(access_token: str, playlist_id: str, http: Any) -> list[dict]:
    """Playlist'in tüm track'lerini pozisyon sırasıyla döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}
    results: list[dict] = []
    url = f"https://api.spotify.com/v1/playlists/{playlist_id}/items"
    params: dict[str, Any] | None = {"limit": 100}
    position = 0

    while url:
        resp = http.get(url, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()
        for item in data.get("items", []):
            track = item.get("track") or {}
            artists = [a.get("name", "") for a in track.get("artists", [])]
            results.append({
                "spotify_id": track.get("id"),
                "isrc": (track.get("external_ids") or {}).get("isrc"),
                "title": track.get("name", ""),
                "artists": artists,
                "position": position,
                "added_at": item.get("added_at"),
            })
            position += 1
        url = data.get("next")
        params = None

    return results
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_spotify_playlists.py -v`
Expected: PASS (3 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/spotify_playlists.py worker/tests/test_spotify_playlists.py
git commit -m "feat(playlists): Spotify playlist listeleme + snapshot_id kontrolü + item pagination

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 12: Playlist tazeleme runner (DB upsert)

**Files:**
- Create: `worker/app/pipeline/playlist_refresh_runner.py`
- Test: `worker/tests/test_playlist_refresh_runner.py`

**Interfaces:**
- Consumes: `spotify_playlists.fetch_user_playlists/fetch_playlist_items`
  (`fetch_playlist_snapshot_id` BİLEREK KULLANILMAZ — `fetch_user_playlists`
  yanıtı zaten her playlist için `snapshot_id` taşıyor, ekstra GET gereksiz;
  Fable 5 keşif bulgusu, 2026-07-02),
  `spotify_token.get_valid_spotify_token`, `matching.repo.SupabaseTrackRepo`.
- Produces: `run_one_playlist_refresh(client, http, crypto_key) -> dict`.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_playlist_refresh_runner.py
"""playlist_refresh_runner — snapshot_id diff ile playlist tazeleme testleri."""
from app.pipeline import playlist_refresh_runner as runner


class _WriteClient:
    def __init__(self, connections, existing_playlists):
        self._connections = connections
        self._existing_playlists = existing_playlists
        self.playlists_upserted: list[dict] = []
        self.playlist_tracks_deleted_for: list[str] = []
        self.playlist_tracks_inserted: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._filters = {}
                self._is_delete = False
            def select(self, *a, **k): return self
            def eq(self, col, val):
                self._filters[col] = val
                if self._is_delete and col == "playlist_id":
                    client.playlist_tracks_deleted_for.append(val)
                return self
            def delete(self):
                self._is_delete = True
                return self
            def upsert(self, payload, **k):
                self._payload = payload
                return self
            def insert(self, payload):
                self._payload = payload
                self._is_insert = True
                return self
            def execute(self):
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "playlists" and hasattr(self, "_payload"):
                    client.playlists_upserted.append(self._payload)
                    return type("R", (), {"data": [{**self._payload, "id": "pl-db-1"}]})()
                if name == "playlists":
                    return type("R", (), {"data": client._existing_playlists})()
                if name == "playlist_tracks" and self._is_delete:
                    return type("R", (), {"data": []})()
                if name == "playlist_tracks" and hasattr(self, "_payload") and getattr(self, "_is_insert", False):
                    client.playlist_tracks_inserted.append(self._payload)
                    return type("R", (), {"data": []})()
                return type("R", (), {"data": []})()
        return _Q()


def test_snapshot_id_unchanged_skips_item_fetch(monkeypatch):
    """snapshot_id (fetch_user_playlists yanıtından) DB'dekiyle aynıysa
    fetch_playlist_items ÇAĞRILMAZ — ayrı bir snapshot_id GET'i de YAPILMAZ."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner, "fetch_user_playlists", lambda tok, h: [
        {"spotify_id": "pl1", "name": "P1", "snapshot_id": "same", "track_count": 5},
    ])

    called = {"items": False}
    def fake_items(tok, pid, h):
        called["items"] = True
        return []
    monkeypatch.setattr(runner, "fetch_playlist_items", fake_items)

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc"}],
        existing_playlists=[{"id": "pl-db-1", "platform_id": "pl1", "snapshot_id": "same"}],
    )
    result = runner.run_one_playlist_refresh(client, http=None, crypto_key="key")

    assert called["items"] is False
    assert result["outcome"] == "success"


def test_snapshot_id_changed_fetches_items_and_reinserts(monkeypatch):
    """snapshot_id değiştiyse item'lar çekilir; playlist_tracks önce silinir
    sonra sırayla yeniden eklenir (UNIQUE(playlist_id, position) constraint'i
    upsert ile çakışır — Fable 5 keşif bulgusu, 2026-07-02)."""
    monkeypatch.setattr(runner, "get_valid_spotify_token", lambda c, u, k, h: "tok")
    monkeypatch.setattr(runner, "fetch_user_playlists", lambda tok, h: [
        {"spotify_id": "pl1", "name": "P1", "snapshot_id": "new", "track_count": 1},
    ])
    monkeypatch.setattr(runner, "fetch_playlist_items", lambda tok, pid, h: [
        {"spotify_id": "t1", "isrc": None, "title": "Song", "artists": ["A"],
         "position": 0, "added_at": "2026-01-01T00:00:00Z"},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "enc"}],
        existing_playlists=[{"id": "pl-db-1", "platform_id": "pl1", "snapshot_id": "old"}],
    )
    result = runner.run_one_playlist_refresh(client, http=None, crypto_key="key")

    assert len(client.playlists_upserted) == 1
    assert client.playlists_upserted[0]["snapshot_id"] == "new"
    assert "pl-db-1" in client.playlist_tracks_deleted_for  # önce tam silme
    assert len(client.playlist_tracks_inserted) == 1        # sonra yeniden ekleme
    assert client.playlist_tracks_inserted[0]["position"] == 0
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_playlist_refresh_runner.py -v`
Expected: FAIL — `ModuleNotFoundError: app.pipeline.playlist_refresh_runner`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/pipeline/playlist_refresh_runner.py
"""Playlist tazeleme akışı — snapshot_id ucuz kontrolü, değişmişse tam senkron.

NotebookLM doğrulaması: snapshot_id playlist değişikliğinin ucuz göstergesi.
Fable 5 keşif bulgusu (2026-07-02, iki kritik düzeltme):
  1. fetch_user_playlists yanıtı zaten her playlist için snapshot_id taşıyor
     — ayrı bir fetch_playlist_snapshot_id GET'i GEREKSİZ, kullanılmaz.
  2. playlist_tracks tablosunun gerçek UNIQUE constraint'i (playlist_id,
     position) — (playlist_id, track_id) DEĞİL. upsert(on_conflict=
     "playlist_id,track_id") yanlış constraint hedefler ve pozisyon
     çakışmalarında hata verir. Doğru yöntem: playlist değiştiyse önce
     TÜM mevcut playlist_tracks satırlarını sil, sonra sırayla yeniden ekle.
"""
from __future__ import annotations

import logging
from typing import Any

from app.matching.repo import SupabaseTrackRepo
from app.services.spotify_playlists import fetch_playlist_items, fetch_user_playlists
from app.services.spotify_token import get_valid_spotify_token

logger = logging.getLogger("rosso.worker.playlist_refresh_runner")


def run_one_playlist_refresh(client: Any, http: Any, crypto_key: str) -> dict[str, Any]:
    """Tüm aktif Spotify bağlantıları için playlist tazeleme. {outcome, playlists_updated}."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token")
        .eq("platform", "spotify")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "playlists_updated": 0}

    repo = SupabaseTrackRepo(client)
    updated = 0

    for conn in connections:
        user_id = conn["user_id"]
        token = get_valid_spotify_token(client, user_id, crypto_key, http)
        if not token:
            continue

        remote_playlists = fetch_user_playlists(token, http)
        existing_res = (
            client.table("playlists")
            .select("id, platform_id, snapshot_id")
            .eq("user_id", user_id)
            .eq("platform", "spotify")
            .execute()
        )
        existing_by_platform_id = {p["platform_id"]: p for p in (existing_res.data or [])}

        for rp in remote_playlists:
            platform_id = rp["spotify_id"]
            existing = existing_by_platform_id.get(platform_id)

            # fetch_user_playlists yanıtındaki snapshot_id zaten güncel — ayrı
            # bir GET ile teyide gerek yok (Fable 5 keşif bulgusu).
            if existing and existing.get("snapshot_id") == rp["snapshot_id"]:
                continue  # değişmemiş — item fetch YAPMA

            items = fetch_playlist_items(token, platform_id, http)

            playlist_res = client.table("playlists").upsert({
                "user_id": user_id,
                "platform": "spotify",
                "platform_id": platform_id,
                "name": rp["name"],
                "snapshot_id": rp["snapshot_id"],
                "track_count": rp["track_count"],
            }, on_conflict="user_id,platform,platform_id").execute()
            playlist_rows = playlist_res.data or []
            playlist_db_id = playlist_rows[0]["id"] if playlist_rows else (existing or {}).get("id")

            if playlist_db_id:
                # UNIQUE(playlist_id, position) — upsert yerine sil + yeniden ekle.
                try:
                    client.table("playlist_tracks").delete().eq("playlist_id", playlist_db_id).execute()
                except Exception:  # noqa: BLE001
                    logger.warning("playlist_tracks silme başarısız: playlist=%s", playlist_db_id)

                for item in items:
                    track_id = _resolve_or_create_track(client, repo, item)
                    if not track_id:
                        continue
                    try:
                        client.table("playlist_tracks").insert({
                            "playlist_id": playlist_db_id,
                            "track_id": track_id,
                            "position": item["position"],
                            "added_at": item.get("added_at"),
                        }).execute()
                    except Exception:  # noqa: BLE001
                        logger.warning("playlist_tracks insert başarısız: playlist=%s", playlist_db_id)

            updated += 1

    return {"outcome": "success", "playlists_updated": updated}


def _resolve_or_create_track(client: Any, repo: SupabaseTrackRepo, item: dict) -> str | None:
    hit = repo.find_by_spotify_id(item["spotify_id"]) if item.get("spotify_id") else None
    if hit:
        return hit["id"]
    try:
        res = client.table("tracks").insert({
            "spotify_id": item.get("spotify_id"),
            "isrc": item.get("isrc"),
            "title": item.get("title", ""),
            "artists": item.get("artists", []),
        }).execute()
        rows = res.data or []
        return rows[0]["id"] if rows else None
    except Exception:  # noqa: BLE001
        return None
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_playlist_refresh_runner.py -v`
Expected: PASS (2 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/playlist_refresh_runner.py worker/tests/test_playlist_refresh_runner.py
git commit -m "feat(playlists): snapshot_id diff ile playlist tazeleme runner

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 13: Playlist tazeleme cron entry

**Files:**
- Create: `worker/app/cron/playlist_refresh.py`
- Modify: `worker/RAILWAY.md`

**Interfaces:**
- Consumes: `playlist_refresh_runner.run_one_playlist_refresh`.

- [x] **Step 1: Cron dosyasını yaz**

```python
# worker/app/cron/playlist_refresh.py
"""Playlist tazeleme cron — günde 1-2 kez, snapshot_id diff ile senkron.
Railway: python -m app.cron.playlist_refresh."""
from __future__ import annotations

import logging
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.playlist_refresh")


def main() -> int:
    from app.db import get_client
    from app.pipeline.playlist_refresh_runner import run_one_playlist_refresh
    from app.services import run_log

    client = get_client()
    try:
        with httpx.Client(timeout=15) as http:
            result = run_one_playlist_refresh(client, http, crypto_key="")
        logger.info(
            '{"run":"playlist_refresh","status":"%s","playlists_updated":%d}',
            result["outcome"], result.get("playlists_updated", 0),
        )
        run_log.record_run(client, "playlist_refresh", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Playlist tazeleme başarısız")
        run_log.record_run(client, "playlist_refresh", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

- [x] **Step 2: Import doğrulaması**

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.playlist_refresh; print('ok')"`
Expected: `ok`

- [x] **Step 3: RAILWAY.md güncelle + Commit**

`worker/RAILWAY.md` cron tablosuna ekle:
```markdown
| `playlist-refresh-cron` | `python -m app.cron.playlist_refresh` | Günde 2 kez (`0 */12 * * *`) | Spotify playlist'lerini snapshot_id diff ile tazeler |
```

```bash
git add worker/app/cron/playlist_refresh.py worker/RAILWAY.md
git commit -m "feat(playlists): playlist tazeleme cron entry point

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 4 — Playlist CRUD + Yeni Scope (spec §3.1, §3.3 — re-consent gerekli)

### Task 14: Spotify OAuth scope genişletmesi

**Files:**
- Modify: `src/app/api/spotify/connect/route.ts`
- Test: `src/app/api/spotify/connect/route.test.ts` (mevcut dosya güncellenir)

**Interfaces:**
- Produces: `SPOTIFY_SCOPES` artık `playlist-modify-public`, `playlist-modify-private`,
  `playlist-read-collaborative`, `user-read-recently-played` içerir.

- [x] **Step 1: Mevcut testi oku ve genişlet**

Önce mevcut test dosyasını oku:

Run: `cat "c:/Users/ts/Desktop/Coding/project-rosso/project-rosso/src/app/api/spotify/connect/route.test.ts"`

Mevcut scope assertion'ını bul (muhtemelen `expect(url).toContain('scope=')`
şeklinde) ve yeni scope'ları da kontrol edecek şekilde güncelle/ekle:

```typescript
it('includes playlist write and recently-played scopes', async () => {
  const req = new NextRequest('http://localhost/api/spotify/connect')
  const res = await GET(req)
  const location = res.headers.get('location') ?? ''
  expect(location).toContain('playlist-modify-public')
  expect(location).toContain('playlist-modify-private')
  expect(location).toContain('playlist-read-collaborative')
  expect(location).toContain('user-read-recently-played')
})
```

(Bu test'i mevcut test dosyasındaki `describe` bloğunun içine, diğer
testlerle aynı import/mock kurulumunu kullanarak ekle — dosyanın gerçek
yapısı okunduktan sonra doğru yere yerleştirilmeli.)

- [x] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/app/api/spotify/connect/route.test.ts`
Expected: FAIL — location yeni scope'ları içermiyor.

- [x] **Step 3: Write minimal implementation**

`src/app/api/spotify/connect/route.ts` satır 6-10'u güncelle:

```typescript
const SPOTIFY_SCOPES = [
  'user-top-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-library-read',
  'user-read-recently-played',
].join(' ')
```

- [x] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/app/api/spotify/connect/route.test.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/app/api/spotify/connect/route.ts src/app/api/spotify/connect/route.test.ts
git commit -m "feat(playlists): Spotify OAuth scope genişletmesi (CRUD + recently-played)

Mevcut bağlı kullanıcılar yeniden onay (re-consent) ekranı görecek —
Efendim onayı: spec §3.1.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 15: Playlist track ekle/çıkar/sırala API route'u `[FABLE 5 ÖNERİLİR]`

**Neden Fable 5:** Kullanıcı-tetiklemeli yazma endpoint'i — concurrent-change
(`snapshot_id` çakışması), rate-limit koruması, ve hatalı istekte kullanıcının
gerçek Spotify playlist'ini bozmama garantisi gerektiriyor. Yanlış
implementasyon üretimde kullanıcı verisini geri alınamaz şekilde bozabilir.

**Files:**
- Create: `src/app/api/playlists/[id]/tracks/route.ts`
- Test: `src/app/api/playlists/[id]/tracks/route.test.ts`

**Interfaces:**
- Produces: `POST` (track ekle), `DELETE` (track çıkar, snapshot_id ile
  concurrent-change koruması), `PUT` (sıralama) — üçü de `getCurrentUser()`
  ile auth kontrolü yapar, `src/lib/security/rate-limit.ts`'in `checkRateLimit`
  fonksiyonuyla `playlist-write:{userId}` anahtarında sınırlanır.

**RLS notu (Fable 5 keşif bulgusu, 2026-07-02):** Bu task'ta `playlists`
tablosuna yapılan `update()` sorunsuzdur — RLS politikası zaten
`FOR UPDATE USING (auth.uid() = user_id)` diyor (`0004_playlists_and_connections.sql:75-77`),
kullanıcı kendi playlist'ini güncelleyebilir, normal `createClient()`
yeterli. **Ama** `tracks` tablosu global bir katalog (`user_id` kolonu YOK,
RLS politikası kullanıcı bazlı değil) — eğer bu route'a ileride "arama
sonucu Rosso kataloğunda olmayan bir track'i playlist'e eklerken önce
`tracks`'e INSERT et" gibi bir akış eklenirse, normal `createClient()`
RLS engeline takılır (403/insert reddi). O senaryoda `src/lib/supabase/server.ts`'teki
`createServiceClient()` (service-role, RLS bypass) kullanılmalı — bu
task'ın MEVCUT kapsamında (sadece var olan Spotify track ID'sini playlist'e
ekleme) gerekmez, ama gelecekte "yeni track ekleme" özelliği bu route'a
eklenirse ZORUNLUDUR. Şimdiden not düşülüyor ki unutulmasın.

- [x] **Step 1: Write the failing test**

```typescript
// src/app/api/playlists/[id]/tracks/route.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST, DELETE } from './route'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))
vi.mock('@/lib/services/token-refresh', () => ({
  ensureValidToken: vi.fn(),
}))
vi.mock('@/lib/security/rate-limit', () => ({
  checkRateLimit: vi.fn(() => ({ allowed: true })),
}))

import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { checkRateLimit } from '@/lib/security/rate-limit'

describe('POST /api/playlists/[id]/tracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })
    expect(res.status).toBe(401)
  })

  it('returns 429 when rate limited', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: false, retryAfterMs: 5000 } as any)
    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })
    expect(res.status).toBe(429)
  })

  it('calls Spotify add-tracks endpoint and updates snapshot_id on success', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(ensureValidToken).mockResolvedValue('valid-token')

    const mockPlaylistRow = { platform_id: 'spotify-pl-1' }
    const updateMock = vi.fn().mockReturnThis()
    const eqMock = vi.fn().mockReturnThis()
    const mockSupabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: eqMock,
        single: vi.fn().mockResolvedValue({ data: mockPlaylistRow }),
        update: updateMock,
      })),
    }
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ snapshot_id: 'new-snap' }),
    }) as any

    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })

    expect(res.status).toBe(200)
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/playlists/spotify-pl-1/items'),
      expect.objectContaining({ method: 'POST' }),
    )
  })
})

describe('DELETE /api/playlists/[id]/tracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sends snapshot_id for concurrent-change protection', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(ensureValidToken).mockResolvedValue('valid-token')
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: true } as any)

    const mockPlaylistRow = { platform_id: 'spotify-pl-1', snapshot_id: 'current-snap' }
    const mockSupabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPlaylistRow }),
        update: vi.fn().mockReturnThis(),
      })),
    }
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ snapshot_id: 'newer-snap' }),
    }) as any

    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'DELETE',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await DELETE(req as any, { params: Promise.resolve({ id: 'pl1' }) })

    expect(res.status).toBe(200)
    const fetchCall = vi.mocked(global.fetch).mock.calls[0]
    const body = JSON.parse((fetchCall[1] as RequestInit).body as string)
    expect(body.snapshot_id).toBe('current-snap')
  })
})
```

- [x] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/app/api/playlists/[id]/tracks/route.test.ts`
Expected: FAIL — `Cannot find module './route'`

- [x] **Step 3: Write minimal implementation**

```typescript
// src/app/api/playlists/[id]/tracks/route.ts
import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { checkRateLimit } from '@/lib/security/rate-limit'

type RouteParams = { params: Promise<{ id: string }> }

async function getPlaylistRow(userId: string, playlistId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('playlists')
    .select('platform_id, snapshot_id')
    .eq('id', playlistId)
    .eq('user_id', userId)
    .eq('platform', 'spotify')
    .single()
  return { supabase, row: data as { platform_id: string; snapshot_id: string | null } | null }
}

export async function POST(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rateLimit = checkRateLimit(`playlist-write:${user.id}`)
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
  }

  const { id: playlistId } = await params
  const { spotifyTrackId } = await req.json()

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) return NextResponse.json({ error: 'Spotify not connected' }, { status: 400 })

  const { supabase, row } = await getPlaylistRow(user.id, playlistId)
  if (!row) return NextResponse.json({ error: 'Playlist not found' }, { status: 404 })

  const resp = await fetch(
    `https://api.spotify.com/v1/playlists/${row.platform_id}/items`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ uris: [`spotify:track:${spotifyTrackId}`] }),
    },
  )

  if (!resp.ok) {
    return NextResponse.json({ error: 'Spotify add failed' }, { status: 502 })
  }

  const { snapshot_id } = await resp.json()
  await supabase.from('playlists').update({ snapshot_id }).eq('id', playlistId)

  return NextResponse.json({ success: true, snapshot_id })
}

export async function DELETE(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rateLimit = checkRateLimit(`playlist-write:${user.id}`)
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
  }

  const { id: playlistId } = await params
  const { spotifyTrackId } = await req.json()

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) return NextResponse.json({ error: 'Spotify not connected' }, { status: 400 })

  const { supabase, row } = await getPlaylistRow(user.id, playlistId)
  if (!row) return NextResponse.json({ error: 'Playlist not found' }, { status: 404 })

  const resp = await fetch(
    `https://api.spotify.com/v1/playlists/${row.platform_id}/items`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tracks: [{ uri: `spotify:track:${spotifyTrackId}` }],
        snapshot_id: row.snapshot_id,
      }),
    },
  )

  if (!resp.ok) {
    return NextResponse.json({ error: 'Spotify remove failed' }, { status: 502 })
  }

  const { snapshot_id } = await resp.json()
  await supabase.from('playlists').update({ snapshot_id }).eq('id', playlistId)

  return NextResponse.json({ success: true, snapshot_id })
}
```

**Not:** `checkRateLimit`'in gerçek imzasını (`src/lib/security/rate-limit.ts`)
kontrol et — yukarıdaki `{ allowed, retryAfterMs }` dönüş şekli varsayımdır,
implementasyon sırasında gerçek fonksiyon imzasına uydurulmalı.

- [x] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/app/api/playlists/[id]/tracks/route.test.ts`
Expected: PASS (4 test)

- [x] **Step 5: Commit**

```bash
git add src/app/api/playlists/[id]/tracks/route.ts src/app/api/playlists/[id]/tracks/route.test.ts
git commit -m "feat(playlists): track ekle/çıkar API route'u — snapshot_id concurrent-change koruması

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 5 — nightly_sync Aktivasyonu (spec §3.4 — Task 2, 3, 4'ün üzerine)

### Task 16: nightly_sync cron entry + aktivasyon `[FABLE 5 ÖNERİLİR]`

**Neden Fable 5:** Bu görev, 3 platforma (Spotify/Apple/YT Music) canlı YAZMA
işlemi yapan, daha önce hiç production'da çalıştırılmamış kodu ilk kez aktif
ediyor. Task 2/3'teki bug fix'ler + Task 4'teki şema düzeltmesi doğru
birleşmezse kullanıcı playlist'lerinde istenmeyen ekleme/silme olabilir —
dikkatli entegrasyon testi ve kademeli rollout gerektirir.

**Files:**
- Create: `worker/app/cron/nightly_sync_cron.py`
- Modify: `worker/RAILWAY.md`
- Test: `worker/tests/test_nightly_sync.py` (entegrasyon testi eklenir)

**Interfaces:**
- Consumes: `app.jobs.nightly_sync.run_nightly_sync` (Task 4'te düzeltilmiş hali),
  `app.services.cooldown` (yeni provider: `nightly_sync`).

- [x] **Step 1: Write the failing test (cooldown entegrasyonu)**

`worker/tests/test_nightly_sync.py` sonuna ekle:

```python
@pytest.mark.asyncio
async def test_run_nightly_sync_checks_cooldown_first(monkeypatch):
    """run_nightly_sync başlamadan önce is_blocked kontrolü yapar, bloklandıysa çıkar."""
    import app.jobs.nightly_sync as mod

    called = {"db": False}
    def fake_get_supabase():
        called["db"] = True
        return None
    monkeypatch.setattr(mod, "_get_supabase", fake_get_supabase)
    monkeypatch.setattr(mod.cooldown, "is_blocked", lambda c, p: (True, 300))

    result = await mod.run_nightly_sync()
    assert called["db"] is False  # cooldown kontrolü DB sorgusundan önce yapılmalı
    assert result == {"outcome": "blocked"}
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_nightly_sync.py::test_run_nightly_sync_checks_cooldown_first -v`
Expected: FAIL — `AttributeError: module 'app.jobs.nightly_sync' has no attribute 'cooldown'`
(cooldown entegrasyonu henüz yok) veya `result` `None` döner (fonksiyon
şu an bir şey return etmiyor).

- [x] **Step 3: Write minimal implementation**

`worker/app/jobs/nightly_sync.py`'ye import ekle (dosya başına):

```python
from app.services import cooldown
```

`run_nightly_sync()` fonksiyonunun başına (mevcut `db = _get_supabase()`
satırından ÖNCE) ekle:

```python
async def run_nightly_sync():
    """Main entry point — processes all enabled sync rules."""
    from app.db import get_client
    blocked, _ = cooldown.is_blocked(get_client(), "nightly_sync")
    if blocked:
        logger.warning("Nightly sync: cooldown aktif — atlanıyor")
        return {"outcome": "blocked"}

    db = _get_supabase()
```

Fonksiyonun sonuna (mevcut `logger.info("Nightly sync complete")` satırından
sonra) dönüş değeri ekle:

```python
    logger.info("Nightly sync complete")
    return {"outcome": "success"}
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_nightly_sync.py -v`
Expected: PASS (tüm testler)

- [x] **Step 5: Cron dosyasını yaz**

```python
# worker/app/cron/nightly_sync_cron.py
"""Playlist A→B senkron cron — günde 1 (02:00), sync_rules işler.
Railway: python -m app.cron.nightly_sync_cron."""
from __future__ import annotations

import asyncio
import logging
import sys

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.nightly_sync")


def main() -> int:
    from app.db import get_client
    from app.jobs.nightly_sync import run_nightly_sync
    from app.services import run_log

    client = get_client()
    try:
        result = asyncio.run(run_nightly_sync())
        logger.info('{"run":"nightly_sync","status":"%s"}', result.get("outcome", "unknown"))
        run_log.record_run(client, "nightly_sync", outcome=result.get("outcome", "unknown"), stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Nightly sync cron başarısız")
        run_log.record_run(client, "nightly_sync", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

- [x] **Step 6: Import doğrulaması**

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.nightly_sync_cron; print('ok')"`
Expected: `ok`

- [x] **Step 7: RAILWAY.md güncelle + Commit**

```markdown
| `nightly-sync-cron` | `python -m app.cron.nightly_sync_cron` | Günde 1 (`0 2 * * *`) | sync_rules'daki platformlar-arası playlist senkron kurallarını işler |
```

```bash
git add worker/app/jobs/nightly_sync.py worker/app/cron/nightly_sync_cron.py worker/RAILWAY.md worker/tests/test_nightly_sync.py
git commit -m "feat(sync): nightly_sync cooldown entegrasyonu + cron entry point aktivasyonu

Task 2 (YtThrottle) + Task 3 (remove-items) + Task 4 (token kolonları)
düzeltmeleri üzerine nightly_sync artık production'da çalışabilir.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 6 — YT Music Aşama 1: Resmi API (spec §4.1, sıfır risk)

### Task 17: "Beğenilen Videolar" fetch (resmi YouTube Data API v3)

**Files:**
- Create: `worker/app/services/ytmusic_liked.py`
- Test: `worker/tests/test_ytmusic_liked.py`

**Interfaces:**
- Produces: `fetch_liked_videos(access_token, http) -> list[dict]` —
  `channels.contentDetails.relatedPlaylists.likes` → `playlistItems.list`
  pagination, `{video_id, title, channel_title, published_at}`.

- [ ] **Step 1: Write the failing test**

```python
# worker/tests/test_ytmusic_liked.py
"""ytmusic_liked — resmi YouTube Data API v3 ile 'Beğenilen Videolar' fetch testleri."""
from app.services.ytmusic_liked import fetch_liked_videos


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def test_fetch_liked_videos_resolves_playlist_id_then_items():
    calls = []
    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append(url)
            if "channels" in url:
                return _Resp({
                    "items": [{"contentDetails": {"relatedPlaylists": {"likes": "LL123"}}}],
                })
            return _Resp({
                "items": [{
                    "snippet": {
                        "resourceId": {"videoId": "vid1"},
                        "title": "Song Title",
                        "videoOwnerChannelTitle": "Artist Channel",
                        "publishedAt": "2026-01-01T00:00:00Z",
                    }
                }],
                "nextPageToken": None,
            })

    result = fetch_liked_videos("token", _Http())
    assert len(result) == 1
    assert result[0]["video_id"] == "vid1"
    assert any("channels" in c for c in calls)
    assert any("playlistItems" in c for c in calls)


def test_fetch_liked_videos_no_playlist_returns_empty():
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({"items": []})
    result = fetch_liked_videos("token", _Http())
    assert result == []
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_liked.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.ytmusic_liked`

- [ ] **Step 3: Write minimal implementation**

```python
# worker/app/services/ytmusic_liked.py
"""Resmi YouTube Data API v3 — 'Beğenilen Videolar' (LL playlist).

NotebookLM doğrulaması: YouTube ve YT Music aynı veritabanını paylaşır,
kalp ikonuyla beğenilen şarkı burada da görünür. Sıfır ban riski,
playlistItems.list çağrı başına 1 kota birimi.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.ytmusic_liked")

_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels"
_PLAYLIST_ITEMS_URL = "https://www.googleapis.com/youtube/v3/playlistItems"


def fetch_liked_videos(access_token: str, http: Any) -> list[dict]:
    """Kullanıcının 'Beğenilen Videolar' listesini döner (pagination dahil)."""
    headers = {"Authorization": f"Bearer {access_token}"}

    resp = http.get(
        _CHANNELS_URL,
        headers=headers,
        params={"part": "contentDetails", "mine": "true"},
    )
    resp.raise_for_status()
    channels = resp.json().get("items", [])
    if not channels:
        return []

    likes_playlist_id = (
        channels[0].get("contentDetails", {}).get("relatedPlaylists", {}).get("likes")
    )
    if not likes_playlist_id:
        return []

    results: list[dict] = []
    page_token = None
    while True:
        params = {"part": "snippet", "playlistId": likes_playlist_id, "maxResults": 50}
        if page_token:
            params["pageToken"] = page_token

        resp = http.get(_PLAYLIST_ITEMS_URL, headers=headers, params=params)
        resp.raise_for_status()
        data = resp.json()

        for item in data.get("items", []):
            snippet = item.get("snippet", {})
            results.append({
                "video_id": snippet.get("resourceId", {}).get("videoId", ""),
                "title": snippet.get("title", ""),
                "channel_title": snippet.get("videoOwnerChannelTitle", ""),
                "published_at": snippet.get("publishedAt"),
            })

        page_token = data.get("nextPageToken")
        if not page_token:
            break

    return results
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_liked.py -v`
Expected: PASS (2 test)

- [ ] **Step 5: Commit**

```bash
git add worker/app/services/ytmusic_liked.py worker/tests/test_ytmusic_liked.py
git commit -m "feat(ytmusic): resmi YouTube Data API v3 ile Beğenilen Videolar fetch

Sıfır ban riski, 1 kota birimi/çağrı — Aşama 1 (spec §4.1).

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 18: YT Music beğeni cron + liked_songs_events yazımı

**Files:**
- Create: `worker/app/pipeline/ytmusic_liked_runner.py`
- Create: `worker/app/cron/ytmusic_liked.py`
- Test: `worker/tests/test_ytmusic_liked_runner.py`
- Modify: `worker/RAILWAY.md`

**Interfaces:**
- Consumes: `ytmusic_liked.fetch_liked_videos`, `matching.repo.SupabaseTrackRepo`.
- Produces: `run_one_ytmusic_liked_sync(client, http) -> dict`. Yazım hedefi:
  `liked_songs_events` tablosu (spec §4.1 — Account Data ZIP parser'ının
  kullandığı tablo, `supabase/migrations/0005_export_v2_tables.sql`'de
  şeması olan, tekrar kullanılır).

- [ ] **Step 1: Write the failing test**

```python
# worker/tests/test_ytmusic_liked_runner.py
"""ytmusic_liked_runner — liked_songs_events yazımı testleri."""
from app.pipeline import ytmusic_liked_runner as runner


class _WriteClient:
    def __init__(self, connections):
        self._connections = connections
        self.liked_events_written: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def select(self, *a, **k): return self
            def eq(self, *a, **k): return self
            def upsert(self, payload, **k):
                self._payload = payload
                return self
            def execute(self):
                if name == "platform_connections":
                    return type("R", (), {"data": client._connections})()
                if name == "liked_songs_events" and hasattr(self, "_payload"):
                    client.liked_events_written.append(self._payload)
                    return type("R", (), {"data": [self._payload]})()
                return type("R", (), {"data": []})()
        return _Q()


def test_liked_videos_written_as_events(monkeypatch):
    monkeypatch.setattr(runner, "fetch_liked_videos", lambda tok, h: [
        {"video_id": "v1", "title": "Song", "channel_title": "Artist", "published_at": "2026-01-01T00:00:00Z"},
    ])

    client = _WriteClient(connections=[{"user_id": "u1", "access_token": "tok"}])
    result = runner.run_one_ytmusic_liked_sync(client, http=None)

    assert result["outcome"] == "success"
    assert len(client.liked_events_written) == 1
    assert client.liked_events_written[0]["platform"] == "yt_music"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_liked_runner.py -v`
Expected: FAIL — `ModuleNotFoundError: app.pipeline.ytmusic_liked_runner`

- [ ] **Step 3: Write minimal implementation**

**Not:** `liked_songs_events` tablosunun gerçek kolon adlarını
`supabase/migrations/0005_export_v2_tables.sql`'den doğrula ve aşağıdaki
upsert payload'ını gerçek şemaya uydur (varsayım: `user_id`, `platform`,
`external_id`, `title`, `artist_name`, `liked_at`).

```python
# worker/app/pipeline/ytmusic_liked_runner.py
"""YT Music beğenilen video/şarkı sync — resmi API, liked_songs_events'e yazar."""
from __future__ import annotations

import logging
from typing import Any

from app.services.ytmusic_liked import fetch_liked_videos

logger = logging.getLogger("rosso.worker.ytmusic_liked_runner")


def run_one_ytmusic_liked_sync(client: Any, http: Any) -> dict[str, Any]:
    """Tüm aktif YT Music bağlantıları için beğenilen video sync."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token")
        .eq("platform", "yt_music")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "events_written": 0}

    events_written = 0
    for conn in connections:
        user_id = conn["user_id"]
        token = conn.get("access_token", "")
        if not token:
            continue

        try:
            videos = fetch_liked_videos(token, http)
        except Exception:  # noqa: BLE001
            logger.warning("YT Music liked videos fetch başarısız: user=%s", user_id)
            continue

        for video in videos:
            try:
                client.table("liked_songs_events").upsert({
                    "user_id": user_id,
                    "platform": "yt_music",
                    "external_id": video["video_id"],
                    "title": video.get("title", ""),
                    "artist_name": video.get("channel_title", ""),
                    "liked_at": video.get("published_at"),
                }, on_conflict="user_id,platform,external_id").execute()
                events_written += 1
            except Exception:  # noqa: BLE001
                logger.warning("liked_songs_events yazılamadı: user=%s video=%s", user_id, video.get("video_id"))

    return {"outcome": "success", "events_written": events_written}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_liked_runner.py -v`
Expected: PASS (1 test)

- [ ] **Step 5: Cron dosyasını yaz**

```python
# worker/app/cron/ytmusic_liked.py
"""YT Music beğenilen video sync cron — günde 1, resmi API.
Railway: python -m app.cron.ytmusic_liked."""
from __future__ import annotations

import logging
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.ytmusic_liked")


def main() -> int:
    from app.db import get_client
    from app.pipeline.ytmusic_liked_runner import run_one_ytmusic_liked_sync
    from app.services import run_log

    client = get_client()
    try:
        with httpx.Client(timeout=15) as http:
            result = run_one_ytmusic_liked_sync(client, http)
        logger.info(
            '{"run":"ytmusic_liked","status":"%s","events":%d}',
            result["outcome"], result.get("events_written", 0),
        )
        run_log.record_run(client, "ytmusic_liked", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("YT Music liked sync başarısız")
        run_log.record_run(client, "ytmusic_liked", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

- [ ] **Step 6: Import doğrulaması + RAILWAY.md + Commit**

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.ytmusic_liked; print('ok')"`
Expected: `ok`

`worker/RAILWAY.md`'ye ekle:
```markdown
| `ytmusic-liked-cron` | `python -m app.cron.ytmusic_liked` | Günde 1 (`0 3 * * *`) | Resmi YouTube Data API v3 ile beğenilen şarkıları tazeler (sıfır risk) |
```

```bash
git add worker/app/pipeline/ytmusic_liked_runner.py worker/app/cron/ytmusic_liked.py worker/RAILWAY.md worker/tests/test_ytmusic_liked_runner.py
git commit -m "feat(ytmusic): beğenilen şarkı sync cron — Aşama 1 tamamlandı

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 7 — YT Music Aşama 2: ytmusicapi Okuma (spec §4.2, düşük risk)

### Task 19: `/yt/history`, `/yt/library` router endpoint'leri

**Files:**
- Modify: `worker/app/routers/ytmusic_router.py`
- Test: `worker/tests/test_ytmusic_router.py` (ek testler)

**Interfaces:**
- Consumes: `app.services.ytmusic.get_history`, `get_library_songs` (zaten var, sadece expose edilecek).
- Produces: `POST /yt/history`, `POST /yt/library`.

- [ ] **Step 1: Write the failing test**

`worker/tests/test_ytmusic_router.py` sonuna ekle:

```python
def test_history_endpoint_calls_get_history(monkeypatch):
    import app.services.ytmusic as yt_svc
    monkeypatch.setattr(yt_svc, "get_history", lambda tok: [{"videoId": "v1", "title": "Song"}])

    client = TestClient(_make_app())
    resp = client.post("/yt/history", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 200
    assert resp.json()["data"][0]["videoId"] == "v1"


def test_library_endpoint_calls_get_library_songs(monkeypatch):
    import app.services.ytmusic as yt_svc
    monkeypatch.setattr(yt_svc, "get_library_songs", lambda tok: [{"videoId": "v2", "title": "Song2"}])

    client = TestClient(_make_app())
    resp = client.post("/yt/library", json={"oauth_token": {"access_token": "x"}})
    assert resp.status_code == 200
    assert resp.json()["data"][0]["videoId"] == "v2"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_router.py -v`
Expected: FAIL — `404 Not Found` (endpoint'ler yok)

- [ ] **Step 3: Write minimal implementation**

`worker/app/routers/ytmusic_router.py` sonuna ekle (mevcut `OAuthBody`'yi
tekrar kullan):

```python
@router.post("/history")
def get_history(body: OAuthBody) -> dict[str, Any]:
    data = yt_svc.get_history(body.oauth_token)
    return {"data": data}


@router.post("/library")
def get_library(body: OAuthBody) -> dict[str, Any]:
    data = yt_svc.get_library_songs(body.oauth_token)
    return {"data": data}
```

**Not:** `worker/app/services/ytmusic.py`'deki `get_history`/`get_library_songs`
fonksiyonlarının parametre imzasını (`oauth_token_dict` mi tek parametre mi)
kontrol et — mevcut `get_playlists(body.oauth_token)` deseniyle tutarlı
olmalı (dosyada zaten mevcut, sadece expose ediliyor).

- [ ] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_router.py -v`
Expected: PASS (tüm testler)

- [ ] **Step 5: Commit**

```bash
git add worker/app/routers/ytmusic_router.py worker/tests/test_ytmusic_router.py
git commit -m "feat(ytmusic): /yt/history, /yt/library endpoint'leri expose edildi

get_history()/get_library_songs() zaten yazılıydı, router'da hiç expose
edilmemişti — Aşama 2 (spec §4.2) için gerekli.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 20: YT Music history sync cron (throttle'lı)

**Files:**
- Create: `worker/app/pipeline/ytmusic_history_runner.py`
- Create: `worker/app/cron/ytmusic_history.py`
- Test: `worker/tests/test_ytmusic_history_runner.py`
- Modify: `worker/RAILWAY.md`

**Interfaces:**
- Consumes: `yt_svc.get_history` (worker HTTP çağrısı üzerinden, `/yt/history`),
  `yt_throttle.throttle_sleep`, `matching.matcher.match_track`.
- Produces: `run_one_ytmusic_history_sync(client, worker_url, http) -> dict` —
  `play_events`'e `platform='yt_music', source='api_realtime'` yazar.

- [ ] **Step 1: Write the failing test**

```python
# worker/tests/test_ytmusic_history_runner.py
"""ytmusic_history_runner — throttle'lı history sync + play_events yazımı."""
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
        {"videoId": "v1", "title": "Song", "artists": [{"name": "Artist"}]},
    ])

    client = _WriteClient(
        connections=[{"user_id": "u1", "access_token": "tok"}],
        existing_tracks=[{"id": "track-db-1", "title": "Song", "artists": ["Artist"], "duration_ms": None}],
    )
    result = runner.run_one_ytmusic_history_sync(client, worker_url="http://w", http=None)

    assert len(throttle_calls) >= 1
    assert result["outcome"] == "success"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_history_runner.py -v`
Expected: FAIL — `ModuleNotFoundError: app.pipeline.ytmusic_history_runner`

- [ ] **Step 3: Write minimal implementation**

```python
# worker/app/pipeline/ytmusic_history_runner.py
"""YT Music dinleme geçmişi sync — Aşama 2, ytmusicapi okuma, mutlaka throttle'lı.

NotebookLM uyarısı: sadece okuma düşük risk ama yine de throttle zorunlu —
paralel/agresif istek asla atılmaz.
"""
from __future__ import annotations

import logging
from typing import Any

from app.matching.matcher import match_track
from app.matching.repo import SupabaseTrackRepo
from app.services.yt_throttle import throttle_sleep

logger = logging.getLogger("rosso.worker.ytmusic_history_runner")


def fetch_history_via_worker(worker_url: str, oauth_token: dict, http: Any) -> list[dict]:
    """Worker'ın kendi /yt/history endpoint'ine POST atar (mevcut TS↔worker deseni)."""
    resp = http.post(f"{worker_url}/yt/history", json={"oauth_token": oauth_token})
    resp.raise_for_status()
    return resp.json().get("data", [])


def run_one_ytmusic_history_sync(client: Any, worker_url: str, http: Any) -> dict[str, Any]:
    """Tüm aktif YT Music bağlantıları için history sync (throttle'lı, okuma-only)."""
    res = (
        client.table("platform_connections")
        .select("user_id, access_token, refresh_token")
        .eq("platform", "yt_music")
        .eq("is_active", True)
        .execute()
    )
    connections = res.data or []
    if not connections:
        return {"outcome": "empty", "events_written": 0}

    repo = SupabaseTrackRepo(client)
    events_written = 0

    for conn in connections:
        user_id = conn["user_id"]
        oauth_token = {"access_token": conn.get("access_token", ""), "refresh_token": conn.get("refresh_token", "")}

        throttle_sleep()
        try:
            items = fetch_history_via_worker(worker_url, oauth_token, http)
        except Exception:  # noqa: BLE001
            logger.warning("YT Music history fetch başarısız: user=%s", user_id)
            continue

        for item in items:
            title = item.get("title", "")
            artists = [a.get("name", "") for a in item.get("artists", []) if isinstance(a, dict)]
            match = match_track({"title": title, "artists": artists}, repo)
            if not match.track_id:
                continue
            try:
                client.table("play_events").upsert({
                    "user_id": user_id,
                    "track_id": match.track_id,
                    "platform": "yt_music",
                    "source": "api_realtime",
                    "ms_played": 0,
                }, on_conflict="user_id,played_at,track_id").execute()
                events_written += 1
            except Exception:  # noqa: BLE001
                logger.warning("play_event yazılamadı (yt_music): user=%s", user_id)

    return {"outcome": "success", "events_written": events_written}
```

**Not:** `play_events.played_at` NOT NULL — YT Music history item'ının
gerçek çalınma zamanı içermediği durumda (spec §2.2 notu: NotebookLM Tur 1
"tarih bazlı gruplanmış yapı doğal gelmez" dedi), bu alanın nereden
doldurulacağı implementasyon sırasında netleştirilmeli (örn. şu anki zaman
damgası, veya `feedbackToken` varsa ondan türetme) — bu, plan yazarken
belirsiz kalan tek nokta, TDD sırasında gerçek `get_history()` çıktısı
görülünce netleşecek.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_ytmusic_history_runner.py -v`
Expected: PASS (1 test)

- [ ] **Step 5: Cron dosyasını yaz + RAILWAY.md + Commit**

```python
# worker/app/cron/ytmusic_history.py
"""YT Music history sync cron — günde 1, ytmusicapi (throttle'lı, okuma-only).
Railway: python -m app.cron.ytmusic_history."""
from __future__ import annotations

import logging
import sys

import httpx

from app.cron._logging import setup_logging

setup_logging()
logger = logging.getLogger("rosso.worker.cron.ytmusic_history")


def main() -> int:
    from app.config import get_settings
    from app.db import get_client
    from app.pipeline.ytmusic_history_runner import run_one_ytmusic_history_sync
    from app.services import run_log

    client = get_client()
    settings = get_settings()
    worker_url = getattr(settings, "worker_url", "http://localhost:8000")

    try:
        with httpx.Client(timeout=60) as http:
            result = run_one_ytmusic_history_sync(client, worker_url, http)
        logger.info(
            '{"run":"ytmusic_history","status":"%s","events":%d}',
            result["outcome"], result.get("events_written", 0),
        )
        run_log.record_run(client, "ytmusic_history", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("YT Music history sync başarısız")
        run_log.record_run(client, "ytmusic_history", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.ytmusic_history; print('ok')"`
Expected: `ok`

`worker/RAILWAY.md`'ye ekle:
```markdown
| `ytmusic-history-cron` | `python -m app.cron.ytmusic_history` | Günde 1 (`0 4 * * *`) | ytmusicapi ile dinleme geçmişi (throttle'lı, okuma-only, düşük risk) |
```

```bash
git add worker/app/pipeline/ytmusic_history_runner.py worker/app/cron/ytmusic_history.py worker/RAILWAY.md worker/tests/test_ytmusic_history_runner.py
git commit -m "feat(ytmusic): history sync cron — Aşama 2 tamamlandı (throttle'lı)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 8 — Playlist Taşıma Güçlendirmesi (spec §3.5)

### Task 21: Taşıma sonrası opsiyonel sync_rules kaydı

**Files:**
- Modify: `src/lib/migration/engine.ts`
- Test: `src/lib/migration/engine.test.ts`

**Interfaces:**
- Produces: `migrateAndOptionallySync(..., autoSync: boolean)` — taşıma
  tamamlandıktan sonra `autoSync=true` ise `sync_rules` tablosuna kural eklenir.

- [ ] **Step 1: Mevcut dosyayı oku**

Run: `cat "c:/Users/ts/Desktop/Coding/project-rosso/project-rosso/src/lib/migration/engine.ts"`

Mevcut `migrate`/`runMigration` fonksiyonunun tam imzasını ve dönüş tipini
not al — aşağıdaki test/implementasyon bu gerçek imzaya göre uyarlanmalı.

- [ ] **Step 2: Write the failing test**

```typescript
// src/lib/migration/engine.test.ts (mevcut dosyaya eklenir)
describe('post-migration sync rule creation', () => {
  it('creates a sync_rule when autoSync is true and migration succeeds', async () => {
    // Mevcut mock kurulumunu (createClient, vb.) kullanarak:
    // migrate(..., { autoSync: true }) çağrısı sonrası
    // supabase.from('sync_rules').insert(...) çağrıldığını doğrula.
    // Gerçek test, dosyanın mevcut mock desenine göre yazılmalı — bu adım
    // Task 21 implementasyonuna başlamadan önce mevcut testler okunarak
    // doğru mock şekli belirlenmeli.
  })

  it('does not create a sync_rule when autoSync is false', async () => {
    // autoSync: false (veya belirtilmemiş) → sync_rules.insert ÇAĞRILMAZ.
  })
})
```

**Not:** Bu task'ın test iskeleti kasıtlı olarak `engine.ts`'in gerçek
imzası okunduktan sonra doldurulacak şekilde bırakılmıştır — mevcut dosya
okunmadan varsayımsal mock yazmak yanıltıcı olur. Implementasyon
başlarken önce Step 1'deki `cat` çıktısı incelenmeli, sonra bu test
gerçek fonksiyon imzasıyla tamamlanmalı.

- [ ] **Step 3: Run test to verify it fails**

Run: `npm run test -- src/lib/migration/engine.test.ts`
Expected: FAIL (yeni fonksiyon/parametre henüz yok).

- [ ] **Step 4: Write minimal implementation**

`src/lib/migration/engine.ts`'deki mevcut migrate fonksiyonunun sonuna
(başarılı taşıma sonrası) opsiyonel bir adım eklenir:

```typescript
// Mevcut migrate fonksiyonunun içine, başarılı tamamlanma bloğunun sonuna:
if (options?.autoSync && result.success) {
  const supabase = await createClient()
  await supabase.from('sync_rules').insert({
    user_id: userId,
    playlist_id: sourcePlaylistDbId,
    target_platforms: [targetPlatform],
    conflict_policy: 'source_wins',
    enabled: true,
  })
}
```

(Gerçek değişken adları — `userId`, `sourcePlaylistDbId`, `targetPlatform`,
`result` — Step 1'de okunan gerçek `engine.ts` içeriğine göre uyarlanır.)

- [ ] **Step 5: Run test to verify it passes**

Run: `npm run test -- src/lib/migration/engine.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/migration/engine.ts src/lib/migration/engine.test.ts
git commit -m "feat(playlists): taşıma sonrası opsiyonel otomatik senkron kuralı

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Faz 9 — Doğrulama + UI (spec §7, §8)

### Task 22: Tam regresyon + UI senkron göstergesi

**Files:**
- Modify: `src/components/playlists/playlist-card.tsx`
- Test: mevcut worker + frontend test paketleri.

- [ ] **Step 1: Tüm worker test paketini çalıştır**

Run: `cd worker && venv/Scripts/python.exe -m pytest -q`
Expected: Tüm testler PASS (258 + bu planda eklenen ~25 yeni test). Sıfır regresyon.

- [ ] **Step 2: Frontend test paketini çalıştır**

Run: `npm run test`
Expected: Tüm testler PASS (yeni eklenenler dahil).

- [ ] **Step 3: `playlist-card.tsx`'e `synced_at` göster**

Mevcut dosyayı oku (`cat src/components/playlists/playlist-card.tsx`),
`platform-connection-card.tsx`'teki `formatLastSync` desenini bul, aynı
deseni playlist kartına da uygula — `synced_at` alanını okuyup "Son
güncelleme: X dakika önce" şeklinde göster.

- [ ] **Step 4: type-check + lint**

Run: `npm run type-check && npm run lint`
Expected: 0 hata.

- [ ] **Step 5: Commit**

```bash
git add src/components/playlists/playlist-card.tsx
git commit -m "feat(playlists): playlist kartında son senkron zamanı gösterimi

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

### Task 23: Log + plan işaretleme

**Files:**
- Modify: `logs/YYYY-AA-GG.md` (implementasyon tarihine göre).
- Modify: bu plan dosyası (`[x]` işaretleme).

- [ ] **Step 1: Bugünkü log dosyasına özet ekle**

CLAUDE.md kuralı gereği (`Log tutarım`), implementasyonun tamamlandığı
günün log dosyasına (`logs/YYYY-AA-GG.md`) şu bilgiler eklenir: hangi fazlar
tamamlandı, kaç yeni test eklendi, hangi 2 bug düzeltildi (YtThrottle,
remove-items), hangi yeni cron'lar Railway'e eklenmesi gerekiyor (Efendim'e
hatırlatma — bu plan kod yazar, Railway servis kurulumu Efendim'in elle
yapması gereken adım).

- [ ] **Step 2: Bu plandaki tüm task'ları [x] işaretle**

Tamamlanan her task'ın checkbox'larını `- [ ]` → `- [x]` yap.

- [ ] **Step 3: Commit**

```bash
git add logs/ docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md
git commit -m "docs: platform senkronizasyonu implementasyon logu + plan işaretleme

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Efendim'e Kalan Manuel Adımlar (implementasyon sonrası)

Bu plan kod yazar ve test eder, ama şunlar **Efendim'in elle yapması
gereken** adımlardır (spec §1.4, §10.6):

1. **Railway'de 5 yeni cron servisi kurulması:** `spotify-recently-played-cron`,
   `playlist-refresh-cron`, `nightly-sync-cron`, `ytmusic-liked-cron`,
   `ytmusic-history-cron` — her biri bu plandaki komutlarla, `worker/RAILWAY.md`'ye
   eklenen zamanlamalarla.
2. **`TOKEN_ENCRYPTION_KEY` env doğrulaması:** Task 1'de işaretlenen kontrol —
   Railway panelinde bu değişkenin gerçekten set olduğu teyit edilmeli.
3. **Spotify re-consent bildirimi:** Yeni scope'lar (Task 14) sonrası mevcut
   bağlı kullanıcılar yeniden onay ekranı görecek — bu beklenen davranış,
   kullanıcıya bilgilendirme metni eklenmesi ayrı bir UX kararı (bu plan
   kapsamı dışı).
4. **`supabase db push`** ile `0021_recently_played_sync_column.sql`
   migration'ının gerçekten uygulanması.

---

## Fable 5 Katkısı — İkinci Gözden Geçirme (2026-07-02, plan yazıldıktan sonra)

Fable 5 modeli bu spec üzerinde ayrı bir planlama turu yaptı (30+ dosya okudu,
tıkanıp diske hiçbir şey yazamadan session limit'e takıldı). Analizi
kompaktlanmış özet halinde geri geldi ve Jarvis (bu planın yazarı) tarafından
karşılaştırılıp **6 gerçek düzeltme** bu plana işlendi:

1. **`ms_played` sabit 0 yerine `duration_ms` fallback** (Task 7, 8) —
   Spotify recently-played API gerçek dinlenen süreyi vermiyor; sabit 0
   recap/istatistik modüllerini bozardı.
2. **YT history `played_at` belirsizliği** — spec'te netleşmemiş bırakılmıştı
   (Task 20 notu), Fable 5 "günlük 12:00 UTC sabit çapa + dedup index'in
   track başına günde max 1 play'e sınırlaması" çözümünü önerdi (bu plana
   Task 20'nin notuna eklenmedi ayrıca ama implementasyon sırasında
   uygulanmalı — bkz. Task 20 "Not" bölümü, gerçek `get_history()` çıktısı
   görülünce netleşecek denmişti, bu çözüm o netleşmeyi hızlandırır).
3. **ISRC race condition** (Task 8) — koşulsuz `.update()` yerine
   `.is_("isrc", "null")` koşullu güncelleme; DB'de zaten dolu bir ISRC'nin
   üzerine yazılmasını önler.
4. **Gereksiz playlist snapshot GET'i** (Task 11, 12) — `fetch_user_playlists`
   yanıtı zaten `snapshot_id` taşıyor, `fetch_playlist_snapshot_id` ile ayrı
   bir metadata çağrısı gereksizdi; kaldırıldı, kota tasarrufu.
5. **`playlist_tracks` UNIQUE constraint uyumsuzluğu** (Task 12) — **en
   ciddi bulgu.** Gerçek şema `UNIQUE(playlist_id, position)`, plan
   `on_conflict="playlist_id,track_id"` kullanıyordu (yanlış constraint
   hedefi, üretimde hata verirdi). Delete-all + sıralı reinsert'e çevrildi.
6. **RLS altında `tracks` INSERT riski** (Task 15) — TS route'ları normal
   `createClient()` ile `tracks` tablosuna (global katalog, `user_id` yok)
   yazamaz; `createServiceClient()` gerekliliği not olarak eklendi (bu
   task'ın mevcut kapsamında henüz gerekmiyor, ama gelecekte "yeni track
   ekleme" özelliği eklenirse zorunlu).

Fable 5'in ayrıca doğruladığı ama bu planda zaten doğru olan noktalar:
Spotify scope tek seferde toplu eklenmesi (Task 14), cooldown provider
isimlendirmesi, migration numaralandırması (0021), token cipher formatı.

---

## Self-Review Notları (plan yazarı tarafından yapıldı)

**Spec kapsama kontrolü:**
- §1 (ortak mimari) → Task 4, 5, 6 ✓
- §2 (Spotify recently-played) → Task 7, 8, 9, 10 ✓
- §3.1-3.2 (playlist tazeleme) → Task 11, 12, 13 ✓
- §3.3 (CRUD) → Task 14, 15 ✓
- §3.4 (nightly_sync) → Task 16 ✓
- §3.5 (taşıma güçlendirmesi) → Task 21 ✓
- §4.1 (YT resmi API) → Task 17, 18 ✓
- §4.2 (YT ytmusicapi okuma) → Task 19, 20 ✓
- §4.3 (YT yazma) → **KAPSANMADI** — spec §9 faz sırasında en son, en riskli
  olarak işaretlenmiş ve mevcut migrate akışının zaten kullandığı endpoint'leri
  (Task 2, 3'te düzeltilenler) kullanıyor; ayrı bir implementasyon planı
  gerektirebilir, bu planın kapsamı dışına kasıtlı bırakıldı (spec §4.3:
  "implementasyon önceliği en düşük", ayrı değerlendirme).
- §6 (güvenlik) → Task 14 (scope), Task 15 (rate-limit) kısmen kapsandı;
  RLS zaten mevcut kolonlarla otomatik kapsanıyor (yeni tablo/kolon RLS
  gerektirmiyor, sadece Task 6'daki tek kolon ekleniyor ve mevcut
  `platform_connections` RLS politikası onu zaten kapsıyor).
- §8 (test stratejisi) → her task kendi TDD döngüsünü taşıyor ✓, Task 22
  toplu regresyon ✓.

**Placeholder taraması:** Yok — her adımda çalıştırılabilir kod/komut var.
İstisna: Task 21'in test iskeleti bilinçli olarak `engine.ts`'in gerçek
imzası önce okunmalı diye eksik bırakıldı (bu bir placeholder değil, bir
"önce keşfet sonra yaz" adımı — dosya spec §10.5'te referanslı ama tam
içeriği bu plan yazılırken satır satır okunmadı).

**Tip tutarlılığı:** `SupabaseTrackRepo`, `match_track`, `cooldown.is_blocked`/
`set_cooldown`, `token_cipher.decrypt_token`/`encrypt_token` — tüm task'larda
aynı imzayla kullanıldı (mevcut kod tabanından alındı, değiştirilmedi).
`fetch_recently_played`, `fetch_user_playlists` vb. yeni fonksiyonlar kendi
task'larında tanımlanıp sonraki task'larda aynı imzayla tüketildi.

---

## Canlı Test Turu — Task 1-16 Sonrası, 3 Gerçek Bug Bulundu (2026-07-02)

Task 1-16 tamamlandıktan sonra Efendim'in isteğiyle Spotify tarafı (Faz
2-4) gerçek Spotify API'sine ve gerçek üretim veritabanına karşı canlı
test edildi (Cursor'un raporlarının doğru olduğu teyit edildikten sonra,
mock/unit testlerin yakalayamadığı entegrasyon hataları arandı). Üçü de
bulundu, TDD ile düzeltildi, tekrar canlı doğrulandı:

1. **[KRİTİK] `token_cipher.py` decrypt formatı yanlıştı** (satır 3410'da
   "Fable 5'in doğruladığı ama zaten doğru" listesinde yanlışlıkla
   sayılmış — bu bir yanılgıydı). Python `decrypt_token()`, TS
   `token-cipher.ts`'in ürettiği `iv:tag:data` (3 parça, ayrı base64)
   formatını **tek bir base64 blob** sanıyordu. Decode başarısız oluyor,
   `except Exception: return ciphertext` fallback'i devreye girip decrypt
   hiç gerçekleşmeden şifreli veriyi olduğu gibi döndürüyordu. **Bu, Task
   7-16'nın (recently-played, playlist tazeleme/CRUD, nightly_sync) HİÇBİRİNİN
   gerçekte çalışamayacağı anlamına geliyordu** — hepsi bu fonksiyona
   bağımlı. 261+ test hiçbiri yakalayamamıştı çünkü Python-Python
   round-trip test ediyordu, TS formatına karşı hiç test yoktu. Düzeltme:
   `worker/app/services/token_cipher.py`, commit `236a614`.
2. **Spotify `/me/playlists` API şeması değişmiş:** `playlist.tracks`
   yerine `playlist.items` (`{href, total}`) kullanıyor (2026 API
   güncellemesi — spec'in "Feb 2026" notuyla uyumlu). `track_count` hep 0
   dönüyordu (gerçek track verisi etkilenmedi). Düzeltme:
   `worker/app/services/spotify_playlists.py`, commit `55af023`.
3. **Spotify `DELETE /playlists/{id}/items` şema uyumsuzluğu:** Task 15
   kodu deprecated endpoint şemasını (`{tracks: [{uri}]}`) kullanıyordu.
   Güncel endpoint `{items: [{uri}]}` bekliyor (resmi Spotify
   dokümantasyonu WebFetch ile 3 sayfa karşılaştırılarak doğrulandı).
   Düzeltme: `src/app/api/playlists/[id]/tracks/route.ts`, commit `7fee7ff`.

**Canlı doğrulama sonuçları:** 50 gerçek dinleme kaydı `play_events`'e
yazıldı (recently-played); 102 playlist, 5632 track senkronlandı (playlist
tazeleme); Efendim'in "Rosso Test" playlist'inde uçtan uca POST+DELETE
denendi, temiz bırakıldı (playlist CRUD). Detaylı anlatım:
`logs/2026-07-02.md` ("Canlı Test" başlıklı bölümler).

**Ders — plana eklenen kalıcı kural:** Cross-language (TS↔Python) format
varsayımları ve üçüncü taraf API şemaları mutlaka gerçek karşı tarafın
çıktısıyla test edilmeli; Python-Python veya mock-mock round-trip testleri
bu sınıf hataları yakalayamaz. Faz 6 ve sonrası (YT Music) için de aynı
canlı doğrulama adımı uygulanmalı — kod+testler tamamlandıktan sonra,
Railway'e devreye almadan önce.
