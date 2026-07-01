# Genre Rate-Limit Dayanıklılığı — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** MusicBrainz'i process-genelinde seri yap (1 req/sn garanti), Deezer/Last.fm 429'unda cooldown besle — tam katalog + cron 5 dk öncesi rate-limit güvenliği.

**Architecture:** `musicbrainz_genre.py`'ye global `threading.Lock` + son-istek damgası; `deezer_genre`/`lastfm_genre` 429'u `RateLimitError` ile yükseltir; `genre_runner` bunu yakalayıp `set_cooldown` besler; `enrichment.py` batch_limit 150→40.

**Tech Stack:** Python 3.13, pytest, httpx, threading. Test: `cd worker && venv/Scripts/python.exe -m pytest`.

## Global Constraints

- Mevcut 252 worker testi kırılmamalı (sıfır regresyon).
- `_RATE_LIMIT_SLEEP=0` iken (test) MB kilidi beklemesiz çalışmalı — mevcut test fixture'ı korunur.
- 429 alan track'ler `lookup_failed` YAZILMAZ (429 kalıcı değil).
- Retry-After yoksa varsayılan cooldown 60 sn; varsa `cooldown.set_cooldown` zaten cap'ler (`MAX_COOLDOWN_S=21600`).
- Test çalıştırma: `cd worker`, önek `venv/Scripts/python.exe -m pytest`.

---

## File Structure

- **Modify** `worker/app/services/musicbrainz_genre.py` — global kilit + monotonik damga.
- **Modify** `worker/tests/test_musicbrainz_genre.py` — kilit serileştirme testi.
- **Create** `worker/app/services/genre_errors.py` — `RateLimitError` (provider, retry_after).
- **Modify** `worker/app/services/deezer_genre.py` — track fonksiyonlarında 429→RateLimitError.
- **Modify** `worker/app/services/lastfm_genre.py` — track fonksiyonlarında 429→RateLimitError.
- **Modify** `worker/app/pipeline/genre_runner.py` — RateLimitError yakala, set_cooldown besle.
- **Modify** `worker/tests/test_genre_runner.py` — 429→cooldown testleri.
- **Modify** `worker/app/cron/enrichment.py` — batch_limit 150→40.

---

## Task 1: MusicBrainz global seri kilit

**Files:**
- Modify: `worker/app/services/musicbrainz_genre.py`
- Test: `worker/tests/test_musicbrainz_genre.py`

**Interfaces:**
- Produces: `_get` artık process-genelinde `_MB_LOCK` + `_last_request_ts` ile ≥`_RATE_LIMIT_SLEEP` aralık garanti eder. Dış imza değişmez.

- [x] **Step 1: Write the failing test**

`worker/tests/test_musicbrainz_genre.py` sonuna ekle:

```python
def test_get_serializes_with_min_interval(monkeypatch):
    """İki ardışık _get çağrısı arasında en az _RATE_LIMIT_SLEEP kadar beklenir (kilit)."""
    import app.services.musicbrainz_genre as mb

    # Gerçek aralığı ölç: sleep'i gerçek time yerine sahte saatle izle
    monkeypatch.setattr(mb, "_RATE_LIMIT_SLEEP", 0.05)
    mb._reset_rate_limit_state()  # temiz başla

    class _Resp:
        status_code = 200
        def raise_for_status(self): pass
        def json(self): return {}

    class _Http:
        def get(self, url, timeout=10, headers=None): return _Resp()

    http = _Http()
    import time as _t
    t0 = _t.monotonic()
    mb._get(http, "https://musicbrainz.org/ws/2/artist?query=x&fmt=json")
    mb._get(http, "https://musicbrainz.org/ws/2/artist?query=y&fmt=json")
    elapsed = _t.monotonic() - t0
    # İki çağrı → ikincisi ilkinden ≥0.05s sonra
    assert elapsed >= 0.05


def test_rate_limit_state_reset_helper():
    """_reset_rate_limit_state test yardımcısı mevcut."""
    import app.services.musicbrainz_genre as mb
    mb._reset_rate_limit_state()  # hata vermemeli
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_musicbrainz_genre.py::test_rate_limit_state_reset_helper -v`
Expected: FAIL — `module 'app.services.musicbrainz_genre' has no attribute '_reset_rate_limit_state'`

- [x] **Step 3: Write minimal implementation**

`musicbrainz_genre.py` importlarına ekle (mevcut `import time` var):

```python
import threading
```

Modül seviyesinde sabitlerin yanına (`_TAG_LIMIT` civarı) ekle:

```python
_MB_LOCK = threading.Lock()
_last_request_ts = 0.0  # monotonik saniye — son MB isteği zamanı


def _reset_rate_limit_state() -> None:
    """Test yardımcısı: son-istek zaman damgasını sıfırla."""
    global _last_request_ts
    _last_request_ts = 0.0
```

`_get` fonksiyonundaki mevcut bekleme bloğunu değiştir:

```python
def _get(http_client: Any, url: str) -> Any:
    """MB isteği: process-genelinde seri kilit (≥1 req/sn) + User-Agent header. Hata → None."""
    global _last_request_ts
    with _MB_LOCK:
        if _RATE_LIMIT_SLEEP:
            now = time.monotonic()
            wait = _RATE_LIMIT_SLEEP - (now - _last_request_ts)
            if wait > 0:
                time.sleep(wait)
        try:
            resp = http_client.get(url, timeout=10, headers=_HEADERS)
            resp.raise_for_status()
            result = resp.json()
        except Exception:  # noqa: BLE001
            logger.warning("MusicBrainz istek başarısız: %s", url)
            result = None
        finally:
            _last_request_ts = time.monotonic()
    return result
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_musicbrainz_genre.py -v`
Expected: PASS (mevcut + 2 yeni)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/musicbrainz_genre.py worker/tests/test_musicbrainz_genre.py
git commit -m "fix(genre): MusicBrainz global seri kilit — 1 req/sn garanti (paralellikte)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: RateLimitError tipi

**Files:**
- Create: `worker/app/services/genre_errors.py`
- Test: (Task 3/4'te kullanılır; ayrı test yok — tip tanımı)

**Interfaces:**
- Produces: `class RateLimitError(Exception)` — `provider: str`, `retry_after: float | None` attribute'ları.

- [x] **Step 1: Write minimal implementation**

```python
# worker/app/services/genre_errors.py
"""Genre pipeline özel hataları."""
from __future__ import annotations


class RateLimitError(Exception):
    """Bir genre kaynağı 429 döndürdü. Provider + Retry-After taşır.

    build_track_genre_data bunu yakalayıp batch'e taşır; run_one_genre_batch
    set_cooldown besler. Track lookup_failed YAZILMAZ (429 kalıcı değil).
    """

    def __init__(self, provider: str, retry_after: float | None = None) -> None:
        super().__init__(f"rate limited: {provider}")
        self.provider = provider
        self.retry_after = retry_after
```

- [x] **Step 2: Verify import works**

Run: `cd worker && venv/Scripts/python.exe -c "from app.services.genre_errors import RateLimitError; e=RateLimitError('deezer', 30); print(e.provider, e.retry_after)"`
Expected: `deezer 30`

- [x] **Step 3: Commit**

```bash
git add worker/app/services/genre_errors.py
git commit -m "feat(genre): RateLimitError tipi (provider + retry_after)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: Deezer/Last.fm track fonksiyonları 429→RateLimitError

**Files:**
- Modify: `worker/app/services/deezer_genre.py` (`get_deezer_track_scored_with_anchor`)
- Modify: `worker/app/services/lastfm_genre.py` (`get_lastfm_track_tags_scored`)
- Test: `worker/tests/test_deezer_genre.py`, `worker/tests/test_lastfm_genre.py`

**Interfaces:**
- Consumes: `RateLimitError` (Task 2).
- Produces: 429 gelince `RateLimitError("deezer"/"lastfm", retry_after)` yükseltir; diğer hatalarda mevcut davranış (boş dön).

- [x] **Step 1: Write the failing test**

`worker/tests/test_deezer_genre.py` sonuna:

```python
def test_track_anchor_429_raises_ratelimit():
    """Deezer search 429 → RateLimitError(provider='deezer')."""
    import httpx
    import pytest
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor
    from app.services.genre_errors import RateLimitError

    class _Resp:
        status_code = 429
        headers = {"Retry-After": "30"}
        def raise_for_status(self):
            raise httpx.HTTPStatusError("429", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, timeout=10): return _Resp()

    with pytest.raises(RateLimitError) as exc:
        get_deezer_track_scored_with_anchor("X", "Y", _Http())
    assert exc.value.provider == "deezer"
    assert exc.value.retry_after == 30.0
```

`worker/tests/test_lastfm_genre.py` sonuna:

```python
def test_lastfm_track_429_raises_ratelimit():
    """Last.fm track.getTopTags 429 → RateLimitError(provider='lastfm')."""
    import httpx
    import pytest
    from app.services.lastfm_genre import get_lastfm_track_tags_scored
    from app.services.genre_errors import RateLimitError

    class _Resp:
        status_code = 429
        headers = {}
        def raise_for_status(self):
            raise httpx.HTTPStatusError("429", request=None, response=self)
        def json(self): return {}

    class _Http:
        def get(self, url, timeout=10): return _Resp()

    with pytest.raises(RateLimitError) as exc:
        get_lastfm_track_tags_scored("A", "B", "key", _Http())
    assert exc.value.provider == "lastfm"
    assert exc.value.retry_after is None
```

- [x] **Step 2: Run tests to verify they fail**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py::test_track_anchor_429_raises_ratelimit tests/test_lastfm_genre.py::test_lastfm_track_429_raises_ratelimit -v`
Expected: FAIL — mevcut kod 429'u yutup boş dönüyor, RateLimitError yükselmiyor.

- [x] **Step 3: Write minimal implementation**

`deezer_genre.py` başına import ekle:

```python
import httpx

from app.services.genre_errors import RateLimitError
```

`get_deezer_track_scored_with_anchor` içindeki search try/except'ini güncelle (429'u özel yakala):

```python
    q = urllib.parse.quote(f'artist:"{artist}" track:"{title}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except httpx.HTTPStatusError as exc:
        if exc.response is not None and exc.response.status_code == 429:
            ra = exc.response.headers.get("Retry-After")
            raise RateLimitError("deezer", float(ra) if ra else None) from exc
        logger.warning("Deezer track+anchor search başarısız: %s - %s", artist, title)
        return [], None
    except Exception:  # noqa: BLE001
        logger.warning("Deezer track+anchor search başarısız: %s - %s", artist, title)
        return [], None
```

`lastfm_genre.py` başına import ekle:

```python
import httpx

from app.services.genre_errors import RateLimitError
```

`get_lastfm_track_tags_scored` içindeki try/except'i güncelle:

```python
    try:
        url = (f"{_BASE}?method=track.gettoptags&artist={a}&track={t}"
               f"&api_key={api_key}&format=json")
        resp = http_client.get(url, timeout=10)
        resp.raise_for_status()
        return _top_tags_scored(resp.json())[:_TAG_LIMIT]
    except httpx.HTTPStatusError as exc:
        if exc.response is not None and exc.response.status_code == 429:
            ra = exc.response.headers.get("Retry-After")
            raise RateLimitError("lastfm", float(ra) if ra else None) from exc
        logger.warning("Last.fm track.getTopTags (scored) başarısız: %s - %s", artist, title)
        return []
    except Exception:  # noqa: BLE001
        logger.warning("Last.fm track.getTopTags (scored) başarısız: %s - %s", artist, title)
        return []
```

- [x] **Step 4: Run tests to verify they pass**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py tests/test_lastfm_genre.py -v`
Expected: PASS (mevcut + 2 yeni)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/deezer_genre.py worker/app/services/lastfm_genre.py worker/tests/test_deezer_genre.py worker/tests/test_lastfm_genre.py
git commit -m "feat(genre): Deezer/Last.fm track 429 → RateLimitError

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 4: genre_runner — RateLimitError yakala, set_cooldown besle

**Files:**
- Modify: `worker/app/pipeline/genre_runner.py` (`build_track_genre_data`, `run_one_genre_batch`)
- Test: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes: `RateLimitError` (Task 2), `cooldown.set_cooldown` (mevcut).
- Produces: `build_track_genre_data` 429'da genre_data yerine rate-limit sinyali taşır (dönüşe 3. eleman `rate_limited: tuple|None` eklenir: `(provider, retry_after)`). `run_one_genre_batch` bu sinyalleri toplayıp `set_cooldown` çağırır; bu track'leri `lookup_failed` yazmaz.

- [x] **Step 1: Write the failing test**

`worker/tests/test_genre_runner.py` sonuna:

```python
def test_batch_429_triggers_set_cooldown_and_no_failed(monkeypatch):
    """Track 429 alırsa set_cooldown çağrılır, track lookup_failed YAZILMAZ."""
    from app.pipeline import genre_runner
    from app.services.genre_errors import RateLimitError

    def raise_429(artist, title, http):
        raise RateLimitError("deezer", 45.0)

    monkeypatch.setattr(genre_runner, "get_deezer_track_scored_with_anchor", raise_429)
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda *a, **k: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda *a, **k: [])
    monkeypatch.setattr(genre_runner.cooldown, "is_blocked", lambda c, p: (False, None))

    cooldowns = []
    monkeypatch.setattr(genre_runner.cooldown, "set_cooldown",
                        lambda client, provider, retry_after, reason: cooldowns.append((provider, retry_after)))

    rows = [{"id": "t1", "title": "Song", "artists": ["Artist"]}]
    client = _WriteClient(rows)
    genre_runner.run_one_genre_batch(client, _settings())

    assert ("deezer", 45.0) in cooldowns   # cooldown beslendi
    assert "t1" not in client.failed_ids   # 429 → lookup_failed DEĞİL
    assert "t1" not in client.written      # yazım da yok (retry edilecek)


def test_build_track_genre_data_returns_rate_limit_signal(monkeypatch):
    """429'da build_track_genre_data (empty, None, (provider, retry_after)) döner."""
    from app.pipeline import genre_runner
    from app.services.genre_errors import RateLimitError

    def raise_429(artist, title, http):
        raise RateLimitError("deezer", 45.0)

    monkeypatch.setattr(genre_runner, "get_deezer_track_scored_with_anchor", raise_429)
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda *a, **k: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda *a, **k: [])

    data, anchor, rl = genre_runner.build_track_genre_data("A", "B", lastfm_key="k", http=None)
    assert data["slots"] == []
    assert rl == ("deezer", 45.0)
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py::test_build_track_genre_data_returns_rate_limit_signal -v`
Expected: FAIL — `build_track_genre_data` iki değer döner, üçlü unpack hatası.

- [x] **Step 3: Write minimal implementation**

`genre_runner.py` importlarına ekle:

```python
from app.services.genre_errors import RateLimitError
```

`build_track_genre_data` dönüşünü üçlü yap (rate-limit sinyali ekle). Fonksiyonun tamamını değiştir:

```python
def build_track_genre_data(
    artist: str, title: str, *, lastfm_key: str, http: Any
) -> tuple[dict, str | None, tuple[str, float | None] | None]:
    """Track için ağırlıklı genre_data + çapa + rate-limit sinyali üret.

    İki aşamalı arama: önce ham başlık, boş dönerse feat. temizlenip tekrar.
    Döner: (genre_data, anchor, rate_limited). rate_limited = (provider, retry_after)
    ise 429 alındı; çağıran set_cooldown besler, track lookup_failed YAZMAZ.
    """
    empty = {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}
    if not artist:
        return empty, None, None

    clean = clean_title(title)
    scored_lists = []
    anchor: str | None = None

    # ── Deezer track: önce ham, boşsa temiz başlık ──
    try:
        dz, anchor = get_deezer_track_scored_with_anchor(artist, title, http)
        if not dz and clean != title:
            dz, anchor = get_deezer_track_scored_with_anchor(artist, clean, http)
        if dz:
            scored_lists.append(normalize_genres(dz, "deezer_track"))
    except RateLimitError as exc:
        return empty, None, (exc.provider, exc.retry_after)
    except Exception:  # noqa: BLE001
        logger.warning("Deezer track enrich hatası: %s - %s", artist, title)

    # ── Last.fm track: önce ham, boşsa temiz başlık ──
    if lastfm_key:
        try:
            lf = get_lastfm_track_tags_scored(artist, title, lastfm_key, http)
            if not lf and clean != title:
                lf = get_lastfm_track_tags_scored(artist, clean, lastfm_key, http)
            if lf:
                scored_lists.append(normalize_genres(lf, "lastfm_track"))
        except RateLimitError as exc:
            return empty, None, (exc.provider, exc.retry_after)
        except Exception:  # noqa: BLE001
            logger.warning("Last.fm track enrich hatası: %s - %s", artist, title)

    # ── MusicBrainz recording: temiz başlık ──
    try:
        mb = get_musicbrainz_recording_genres(artist, clean, http)
        if mb:
            scored_lists.append(normalize_genres(mb, "musicbrainz_rec"))
    except Exception:  # noqa: BLE001
        logger.warning("MusicBrainz recording enrich hatası: %s - %s", artist, title)

    merged = merge_scores(scored_lists)
    return select_slots(merged, max_slots=_TRACK_SLOTS), anchor, None
```

`run_one_genre_batch` içindeki `_enrich` ve döngüyü güncelle. `_enrich`:

```python
            async def _enrich(t: dict) -> tuple[dict, dict, str | None, tuple | None]:
                artists = t.get("artists") or []
                artist = artists[0] if artists else ""
                title = t.get("title") or ""
                async with sem:
                    data, anchor, rl = await loop.run_in_executor(
                        None,
                        lambda: build_track_genre_data(
                            artist, title, lastfm_key=lastfm_key, http=http
                        ),
                    )
                return t, data, anchor, rl
```

Dönüş tipi anotasyonunu güncelle: `async def _run_batch() -> list[tuple[dict, dict, str | None, tuple | None]]:`

Ana döngüyü güncelle (rate_limited toplama + track atlama):

```python
        final: list[tuple[str, dict, str]] = []  # (track_id, genre_data, source)
        rate_limited: dict[str, float | None] = {}  # provider → retry_after
        for t, track_data, anchor, rl in enriched:
            if rl is not None:
                provider, retry_after = rl
                rate_limited[provider] = retry_after
                continue  # 429 track → lookup_failed YAZMA, sonraki turda dene

            track_id = t["id"]
            artists = t.get("artists") or []
            artist = artists[0] if artists else ""
            track_had_data = bool(track_data["slots"])

            verified_anchor = anchor if (anchor and is_artist_match(artist, anchor)) else None

            if track_had_data:
                if len(track_data["slots"]) < _TRACK_SLOTS and artist:
                    profile = _profile_for(artist, verified_anchor)
                    if profile.get("slots"):
                        track_data = fill_empty_slots(track_data, profile)
            elif artist:
                profile = _profile_for(artist, verified_anchor)
                track_data = _build_from_artist_base(profile)

            if track_data["slots"]:
                source = "multi_source" if track_had_data else "artist_profile"
                final.append((track_id, track_data, source))
            else:
                final.append((track_id, {}, "lookup_failed"))
```

Yazım bloğundan SONRA (`_clear_genre_pending_if_done(client)` öncesi) cooldown beslemesini ekle:

```python
    # ── 429 alınan provider'lar için cooldown damgası (sonraki cron atlar) ──
    for provider, retry_after in rate_limited.items():
        cooldown.set_cooldown(client, provider, retry_after or 60.0, reason="genre_429")
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py -v`
Expected: PASS. Not: mevcut runner testleri `build_track_genre_data`'yı çağıran/mock'layanlar üçlü dönüşe göre güncellenmeli (aşağıda Step 4b).

- [x] **Step 4b: Mevcut testleri üçlü dönüşe uyarla**

`test_genre_runner.py`'de `build_track_genre_data`'yı DOĞRUDAN çağıran 3 test (`test_track_genre_data_cok_kaynak`, `test_track_genre_data_bos_tum_kaynaklar`, `test_track_genre_data_bos_artist`) ve iki-aşama testleri (`test_build_track_genre_data_two_stage_and_anchor`, `test_build_track_genre_data_raw_hit_no_second_stage`) üçlü unpack'e çevrilir:

Örnek dönüşüm (her birinde `data, anchor = ...` → `data, anchor, _ = ...`):

```python
    data, anchor, _ = genre_runner.build_track_genre_data("Ezhel", "Geceler", lastfm_key="k", http=None)
```

`build_track_genre_data`'yı MOCK'layan batch testleri (`test_batch_passes_verified_anchor_to_profile`, `test_batch_skips_anchor_when_name_mismatch`) mock lambda'sına 3. dönüş ekler:

```python
        lambda artist, title, *, lastfm_key, http: (
            {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}, "Manifest", None
        ),
```

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py -q`
Expected: PASS (tümü)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(genre): 429 → set_cooldown besle, track lookup_failed yazma

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 5: enrichment cron batch_limit 150→40

**Files:**
- Modify: `worker/app/cron/enrichment.py:23`

**Interfaces:** yok (tek sabit değişimi).

- [x] **Step 1: Değişikliği yap**

`worker/app/cron/enrichment.py` içinde:

```python
        result = run_one_genre_batch(client, settings, batch_limit=40)
```

(150 → 40. Sebep: MB seri kilit ile 40 track ~90 sn'de biter, cron 5 dk ile çakışmaz.)

- [x] **Step 2: Import/söz dizimi doğrula**

Run: `cd worker && venv/Scripts/python.exe -c "import app.cron.enrichment; print('ok')"`
Expected: `ok`

- [x] **Step 3: Commit**

```bash
git add worker/app/cron/enrichment.py
git commit -m "perf(genre): enrichment batch_limit 150→40 (MB seri kilitle uyum)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 6: Tam regresyon + log

**Files:** doğrulama + `logs/2026-07-01.md`

- [x] **Step 1: Tüm worker test paketi**

Run: `cd worker && venv/Scripts/python.exe -m pytest -q`
Expected: Tüm testler PASS (252 mevcut + ~6 yeni). Sıfır regresyon.

- [x] **Step 2: Log yaz**

`logs/2026-07-01.md` sonuna kısa bölüm: MB global seri kilit + 429→cooldown + batch 40 uygulandı, X test PASS, sıradaki adım küçük canlı batch doğrulaması + tam katalog açma.

- [x] **Step 3: Commit**

```bash
git add logs/2026-07-01.md
git commit -m "docs: genre rate-limit dayanıklılık logu

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Doğrulama (implementasyon sonrası, ayrı adım)

1. ~~40'lık bir batch elle çalıştır; MB isteklerinin ≥1.1s aralıkla gittiğini logdan doğrula, süre <2 dk.~~
2. ~~Sonuç OK → tam katalog açma + cron 5 dk (Efendim, Railway) — bu plan kapsamı dışı.~~

**TAMAMLANDI (2026-07-02):** 18 test track ile canlı doğrulama yapıldı —
`{"processed":18,"updated":17}`, ~56 sn, 429/hata yok. Detay: `logs/2026-07-02.md`.
Tam katalog açıldı (11.209 track), enrichment cron 5 dakikaya alındı (Efendim, Railway).
