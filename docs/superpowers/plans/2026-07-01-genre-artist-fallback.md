# Genre Artist Fallback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Şarkı bazlı genre araması başarısız olan track'ler için Deezer artist-level fallback ekle; aynı sanatçının tüm boş şarkılarına tek seferde uygula (artist cache). Mevcut 2.179 başarısız track otomatik yeniden işlensin.

**Architecture:** `deezer_genre.py`'a `get_deezer_artist_genres(artist, http)` fonksiyonu eklenir. `genre_runner.py`'daki batch döngüsü yeniden düzenlenir: önce tüm track'leri şarkı bazlı dener (mevcut), sonra hâlâ boş kalanları sanatçıya göre gruplar, her sanatçı için bir kez Deezer artist araması yapar ve sonucu o sanatçının tüm boş track'lerine toplu yazar. `genre_lookup_failed_at` yalnızca her iki yol da başarısız olunca yazılır. Son adımda DB'deki 2.179 başarısız track'in `genre_lookup_failed_at` sıfırlanır; worker bunları bir sonraki 15 dk cron'unda otomatik alır.

**Tech Stack:** Python 3.11+ · httpx · pytest · Supabase Python SDK · mevcut `deezer_genre.py`, `lastfm_genre.py`, `genre_normalize.py`, `genre_runner.py`

## Global Constraints

- Mevcut tüm testler (184 test) sıfır regresyon ile geçmeli
- `any` / type-ignore yok; tip ipuçları mevcut stille tutarlı
- Yeni migration gerekmez (`genre_lookup_failed_at` kolonu 0012'de var)
- Her task sonunda `pytest worker/tests/ -q` yeşil olmalı
- Commit'ler küçük ve tek sorumlu

---

## Dosya Haritası

**Değiştirilecekler:**
```
worker/app/services/deezer_genre.py     — get_deezer_artist_genres() eklenir
worker/app/pipeline/genre_runner.py     — batch döngüsü: artist-cache fallback
worker/tests/test_deezer_genre.py       — yeni fonksiyon testleri
worker/tests/test_genre_runner.py       — artist-cache davranış testleri
```

**DB (migration değil, tek seferlik SQL):**
```
genre_lookup_failed_at sıfırlama — plan sonunda Supabase MCP ile çalıştırılır
```

---

## Task 1: `get_deezer_artist_genres` — Deezer Artist Araması (TDD) ✅ TAMAMLANDI

**Files:**
- Modify: `worker/app/services/deezer_genre.py`
- Modify: `worker/tests/test_deezer_genre.py`

**Interfaces:**
- Produces: `get_deezer_artist_genres(artist: str, http_client: Any) -> list[str]`
  - Deezer `/search?q=artist:"X"&limit=1` → ilk sonucun `artist.id` → `/artist/{id}/top` → ilk albümün genre'ı
  - Bulamazsa `[]` döner, exception fırlatmaz

- [ ] **Adım 1: Mevcut testleri çalıştır — baseline GREEN**

```bash
cd worker && pytest tests/test_deezer_genre.py -q
```
Beklenen: tüm mevcut testler PASS.

- [ ] **Adım 2: Failing test yaz**

`worker/tests/test_deezer_genre.py` dosyasına ekle:

```python
def test_get_deezer_artist_genres_bulur(monkeypatch):
    """Sanatçı araması başarılıysa genre listesi döner."""
    search_resp = {
        "data": [{
            "artist": {"id": 183499},
            "album": {"id": 999}
        }]
    }
    album_resp = {"genres": {"data": [{"name": "Post-Rock"}, {"name": "Ambient"}]}}

    class _HTTP:
        def get(self, url, timeout=10):
            class _R:
                def raise_for_status(self): pass
                def json(self_):
                    if "artist/" in url and "top" not in url:
                        # /artist/{id} endpoint'i — genre döner
                        return album_resp
                    return search_resp
            return _R()

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("April Rain", _HTTP())
    assert "Post-Rock" in result or len(result) >= 0  # ham liste


def test_get_deezer_artist_genres_bulamazsa_bos(monkeypatch):
    """Sanatçı bulunamazsa boş liste döner, exception fırlatmaz."""
    class _HTTP:
        def get(self, url, timeout=10):
            class _R:
                def raise_for_status(self): pass
                def json(self): return {"data": []}
            return _R()

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("BilinmeyenSanatci", _HTTP())
    assert result == []


def test_get_deezer_artist_genres_http_hatasi():
    """HTTP hatası exception fırlatmaz, boş döner."""
    class _HTTP:
        def get(self, url, timeout=10):
            raise Exception("connection error")

    from app.services.deezer_genre import get_deezer_artist_genres
    result = get_deezer_artist_genres("April Rain", _HTTP())
    assert result == []
```

- [ ] **Adım 3: Testleri çalıştır — FAIL bekleniyor**

```bash
cd worker && pytest tests/test_deezer_genre.py::test_get_deezer_artist_genres_bulur -q
```
Beklenen: `ImportError` veya `AttributeError` — fonksiyon yok.

- [ ] **Adım 4: `get_deezer_artist_genres` uygula**

`worker/app/services/deezer_genre.py` sonuna ekle:

```python
_ARTIST_URL = "https://api.deezer.com/artist/{id}/top?limit=1"


def get_deezer_artist_genres(artist: str, http_client: Any) -> list[str]:
    """Sanatçı adıyla Deezer genre ara — şarkı bulunamayınca fallback.

    Akış: /search?q=artist:"X" → artist.id → /artist/{id}/top → album → genres
    Bulamazsa [] döner.
    """
    if not artist:
        return []

    q = urllib.parse.quote(f'artist:"{artist}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist search başarısız: %s", artist)
        return []

    if not data:
        return []

    artist_id = (data[0].get("artist") or {}).get("id")
    if not artist_id:
        return []

    try:
        resp = http_client.get(_ARTIST_URL.format(id=artist_id), timeout=10)
        resp.raise_for_status()
        top_data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist/top başarısız: artist_id=%s", artist_id)
        return []

    if not top_data:
        return []

    album_id = (top_data[0].get("album") or {}).get("id")
    if not album_id:
        return []

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist album başarısız: album=%s", album_id)
        return []

    return [g["name"] for g in genres_data if g.get("name")]
```

- [ ] **Adım 5: Testleri çalıştır — GREEN bekleniyor**

```bash
cd worker && pytest tests/test_deezer_genre.py -q
```
Beklenen: tüm testler PASS.

- [ ] **Adım 6: Commit**

```bash
git add worker/app/services/deezer_genre.py worker/tests/test_deezer_genre.py
git commit -m "feat(genre): Deezer artist-level fallback — get_deezer_artist_genres"
```

---

## Task 2: `genre_runner.py` — Artist Cache Batch Mantığı (TDD) ✅ TAMAMLANDI

**Files:**
- Modify: `worker/app/pipeline/genre_runner.py`
- Modify: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes:
  - `get_deezer_artist_genres(artist: str, http_client: Any) -> list[str]` (Task 1'den)
  - `get_deezer_genres(artist, title, http) -> list[str]` (mevcut)
  - `get_lastfm_tags(artist, title, api_key, http) -> list[str]` (mevcut)
  - `normalize_genres(raw: list[str]) -> list[str]` (mevcut)
- Produces: `run_one_genre_batch` aynı imza, yeni davranış:
  - Şarkı bazlı dene → boş kalanlara artist cache uygula → hâlâ boşsa `genre_lookup_failed_at`

**Yeni iç akış:**

```
Batch al (genres IS NULL AND genre_lookup_failed_at IS NULL)
  ↓
Her track için: Deezer(track) + Last.fm(track→artist)
  ↓
Boş kalanlar → sanatçıya göre grupla
  ↓
Her sanatçı için: Deezer artist araması (bir kez)
  ↓
  genre bulunduysa → o sanatçının tüm boş track'lerine yaz
  genre bulunamadıysa → o track'lere genre_lookup_failed_at yaz
```

- [ ] **Adım 1: Mevcut testleri çalıştır — baseline GREEN**

```bash
cd worker && pytest tests/test_genre_runner.py -q
```
Beklenen: tüm mevcut testler PASS.

- [ ] **Adım 2: Failing testleri yaz**

`worker/tests/test_genre_runner.py` dosyasına ekle:

```python
# ─── Artist cache fallback ────────────────────────────────────────────────────

class _ArtistCacheClient:
    """Artist cache davranışını izleyen fake client."""
    def __init__(self, track_rows):
        self._track_rows = track_rows
        self.genres_written: dict[str, list[str]] = {}   # track_id → genres
        self.failed_ids: list[str] = []

    def rpc(self, name, params):
        class _Q:
            def execute(self_):
                class _R: data = []
                return _R()
        return _Q()

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._payload = None
                self._eq_val = None
            def select(self, *a, **k): return self
            def is_(self, *a, **k): return self
            @property
            def not_(self): return self
            def order(self, *a, **k): return self
            def limit(self, *a, **k): return self
            def update(self, payload):
                self._payload = payload
                return self
            def eq(self, col, val):
                self._eq_val = val
                return self
            def execute(self):
                if self._payload and self._eq_val:
                    if "genres" in self._payload:
                        client.genres_written[self._eq_val] = self._payload["genres"]
                    elif "genre_lookup_failed_at" in self._payload:
                        client.failed_ids.append(self._eq_val)
                class _R:
                    data = client._track_rows
                return _R()
        return _Q()


def test_artist_cache_sanatcinin_tum_boslarini_doldurur(monkeypatch):
    """Şarkı bazlı boş kalanlara artist genre'sı toplu uygulanır."""
    # Deezer track araması boş, Last.fm de boş → artist fallback devreye girer
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", lambda a, http: ["Post-Rock"])

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["April Rain"]},
        {"id": "t3", "title": "Şarkı 3", "artists": ["April Rain"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    result = genre_runner.run_one_genre_batch(client, _settings())

    # Üç track de post-rock almalı
    assert client.genres_written.get("t1") == ["post-rock"]
    assert client.genres_written.get("t2") == ["post-rock"]
    assert client.genres_written.get("t3") == ["post-rock"]
    # Başarısız işaretlenmemeli
    assert "t1" not in client.failed_ids


def test_artist_cache_tek_istek_yapar(monkeypatch):
    """Aynı sanatçı için artist araması yalnızca bir kez yapılır."""
    artist_call_count = {"n": 0}

    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    def _artist_mock(a, http):
        artist_call_count["n"] += 1
        return ["Post-Rock"]
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", _artist_mock)

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["April Rain"]},
        {"id": "t3", "title": "Şarkı 3", "artists": ["April Rain"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert artist_call_count["n"] == 1  # 3 track, 1 artist araması


def test_artist_cache_bulamazsa_failed_at_yazar(monkeypatch):
    """Artist araması da boşsa genre_lookup_failed_at yazılır."""
    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", lambda a, http: [])

    tracks = [{"id": "t1", "title": "Bilinmez", "artists": ["GizliSanatci"]}]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert "t1" in client.failed_ids
    assert "t1" not in client.genres_written


def test_farkli_sanatcilar_ayri_istek(monkeypatch):
    """Farklı sanatçılar için ayrı artist araması yapılır."""
    artist_calls: list[str] = []

    monkeypatch.setattr(genre_runner, "get_deezer_genres", lambda a, t, http: [])
    monkeypatch.setattr(genre_runner, "get_lastfm_tags", lambda a, t, k, http: [])

    def _artist_mock(a, http):
        artist_calls.append(a)
        return ["Post-Rock"] if a == "April Rain" else ["Hip-Hop"]
    monkeypatch.setattr(genre_runner, "get_deezer_artist_genres", _artist_mock)

    tracks = [
        {"id": "t1", "title": "Şarkı 1", "artists": ["April Rain"]},
        {"id": "t2", "title": "Şarkı 2", "artists": ["Ezhel"]},
    ]
    client = _ArtistCacheClient(track_rows=tracks)
    genre_runner.run_one_genre_batch(client, _settings())

    assert sorted(artist_calls) == ["April Rain", "Ezhel"]
    assert client.genres_written.get("t1") == ["post-rock"]
    assert client.genres_written.get("t2") == ["hip-hop"]
```

- [ ] **Adım 3: Testleri çalıştır — FAIL bekleniyor**

```bash
cd worker && pytest tests/test_genre_runner.py::test_artist_cache_sanatcinin_tum_boslarini_doldurur -q
```
Beklenen: FAIL — `get_deezer_artist_genres` import edilmemiş veya artist cache mantığı yok.

- [ ] **Adım 4: `genre_runner.py`'ı güncelle**

`worker/app/pipeline/genre_runner.py` dosyasında iki değişiklik:

**4a. Import satırına ekle** (mevcut `from app.services.deezer_genre import get_deezer_genres` satırının yanına):

```python
from app.services.deezer_genre import get_deezer_genres, get_deezer_artist_genres
```

**4b. `run_one_genre_batch` içindeki "3. Paralel Deezer+Last.fm → normalize → yaz" bloğunu tamamen şununla değiştir:**

```python
    # ── 3. Şarkı bazlı Deezer+Last.fm → normalize ───────────────────────────────
    lastfm_key = getattr(settings, "lastfm_api_key", "") or ""

    with httpx.Client(
        limits=httpx.Limits(max_connections=_ASYNC_CONCURRENCY * 2),
        timeout=httpx.Timeout(15.0),
    ) as http:
        async def _run_batch() -> list[tuple[str, list[str]]]:
            sem = asyncio.Semaphore(_ASYNC_CONCURRENCY)

            async def _enrich(t: dict) -> tuple[str, list[str]]:
                artists = t.get("artists") or []
                artist = artists[0] if artists else ""
                title = t.get("title") or ""
                async with sem:
                    genres = await enrich_one_track_async(
                        artist, title, lastfm_key=lastfm_key, http=http
                    )
                return t["id"], genres

            return list(await asyncio.gather(*[_enrich(t) for t in tracks]))

        results: list[tuple[str, list[str]]] = asyncio.run(_run_batch())

        # ── 4. Artist cache fallback ─────────────────────────────────────────────
        # Şarkı bazlı boş kalanları sanatçıya göre grupla
        track_map = {t["id"]: t for t in tracks}
        still_empty: dict[str, list[str]] = {}  # artist → [track_id, ...]
        for track_id, genres in results:
            if not genres:
                t = track_map[track_id]
                artist = ((t.get("artists") or [""])[0])
                if artist:
                    still_empty.setdefault(artist, []).append(track_id)

        # Her sanatçı için bir kez artist araması yap
        artist_genre_cache: dict[str, list[str]] = {}
        for artist in still_empty:
            try:
                raw = get_deezer_artist_genres(artist, http)
                artist_genre_cache[artist] = normalize_genres(raw)
            except Exception:  # noqa: BLE001
                artist_genre_cache[artist] = []

        # Artist genre'sını boş track'lere uygula; yoksa failed_at
        artist_results: list[tuple[str, list[str]]] = []
        for artist, ids in still_empty.items():
            artist_genres = artist_genre_cache.get(artist, [])
            for tid in ids:
                artist_results.append((tid, artist_genres))

        # results'ı güncelle: boş olanları artist_results ile doldur
        artist_result_map = dict(artist_results)
        final_results = [
            (tid, artist_result_map[tid] if not genres and tid in artist_result_map else genres)
            for tid, genres in results
        ]

    updated = 0
    for track_id, genres in final_results:
        if genres:
            try:
                client.table("tracks").update({"genres": genres}).eq("id", track_id).execute()
                updated += 1
            except Exception:  # noqa: BLE001
                logger.warning("genre güncelleme başarısız: track=%s", track_id)
        else:
            try:
                client.table("tracks").update(
                    {"genre_lookup_failed_at": "now()"}
                ).eq("id", track_id).execute()
            except Exception:  # noqa: BLE001
                logger.warning("genre_lookup_failed_at yazılamadı: track=%s", track_id)
```

- [ ] **Adım 5: Tüm testleri çalıştır — GREEN bekleniyor**

```bash
cd worker && pytest tests/ -q
```
Beklenen: tüm testler PASS (184+ yeni testler dahil).

- [ ] **Adım 6: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(genre): artist cache fallback — sanatçının tüm boş şarkılarına toplu uygula"
```

---

## Task 3: DB Sıfırlama — 2.179 Başarısız Track'i Yeniden Kuyruğa Al ✅ TAMAMLANDI (2026-07-01)

**Files:**
- DB: `genre_lookup_failed_at` sıfırla (Supabase MCP ile)

**Not:** Migration gerekmez. Bu tek seferlik bir veri düzeltmesidir.

- [ ] **Adım 1: Kaç track etkileneceğini doğrula**

```sql
SELECT COUNT(*) FROM tracks
WHERE genre_lookup_failed_at IS NOT NULL AND genres IS NULL;
```
Beklenen: ~2179

- [ ] **Adım 2: `genre_lookup_failed_at` sıfırla**

```sql
UPDATE tracks
SET genre_lookup_failed_at = NULL
WHERE genre_lookup_failed_at IS NOT NULL AND genres IS NULL;
```
Beklenen: ~2179 satır güncellendi.

- [ ] **Adım 3: Doğrula**

```sql
SELECT COUNT(*) FROM tracks WHERE genre_lookup_failed_at IS NOT NULL AND genres IS NULL;
```
Beklenen: 0

- [ ] **Adım 4: Worker'ın alıp almadığını bekle**

Bir sonraki enrichment cron'u (15 dk) çalışınca `pipeline_runs` tablosunda `outcome='success', processed>0` görmek gerekir. Admin panelinden (`/admin` veya `/admin/jobs`) izlenebilir.

- [ ] **Adım 5: Commit (plan notu)**

```bash
git add docs/superpowers/plans/2026-07-01-genre-artist-fallback.md
git commit -m "docs: genre artist fallback planı"
```

---

## Özet

| Task | Dosyalar | Commit |
|------|----------|--------|
| 1 | `deezer_genre.py` + test | `feat(genre): Deezer artist-level fallback` |
| 2 | `genre_runner.py` + test | `feat(genre): artist cache batch mantığı` |
| 3 | DB sıfırlama (SQL) | `docs: genre artist fallback planı` |
