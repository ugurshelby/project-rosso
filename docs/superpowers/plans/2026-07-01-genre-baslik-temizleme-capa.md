# Genre Başlık Temizleme + Çapa — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** feat.'li şarkıların Deezer'da bulunmasını sağla (başlık temizleme, iki aşamalı arama) ve artist profili kör aramasının yanlış sanatçı bulmasını çapa (doğrulanmış sanatçı adı) ile önle.

**Architecture:** Yeni saf `title_clean` modülü + `deezer_genre`'ye çapa döndürme + `genre_runner`'da iki aşamalı arama ve çapa aktarımı + `artist_profile`'a opsiyonel `query_name`. Mevcut çok-kaynak/ağırlıklı/aile-süzme akışı korunur.

**Tech Stack:** Python 3.13, pytest, httpx, Supabase client. Worker `worker/` altında; testler `worker/tests/`. Çalıştırma: `worker/venv/Scripts/python.exe -m pytest`.

## Global Constraints

- Python `from __future__ import annotations` her yeni dosyada.
- Mevcut 236 worker testi kırılmamalı (sıfır regresyon).
- Cache anahtarı DEĞİŞMEZ: `artist_profile` her zaman `normalize_artist_name(artists[0])` ile cache'lenir; çapa yalnızca sorgu adını değiştirir.
- `is_artist_match` eşiği: difflib SequenceMatcher ≥ 0.85 (mevcut sabit `_NAME_MATCH_THRESHOLD`).
- Test çalıştırma dizini: `cd worker`. Komut öneki: `venv/Scripts/python.exe -m pytest`.

---

## File Structure

- **Create** `worker/app/services/title_clean.py` — saf `clean_title(title)` fonksiyonu.
- **Create** `worker/tests/test_title_clean.py` — birim testler.
- **Modify** `worker/app/services/deezer_genre.py` — `get_deezer_track_scored_with_anchor` ekle.
- **Modify** `worker/tests/test_deezer_genre.py` — çapa testleri.
- **Modify** `worker/app/services/artist_profile.py` — `get_or_build_artist_profile(..., query_name=None)`.
- **Modify** `worker/tests/test_artist_profile.py` — `query_name` testleri.
- **Modify** `worker/app/pipeline/genre_runner.py` — iki aşamalı arama + çapa aktarımı.
- **Modify** `worker/tests/test_genre_runner.py` — akış testleri.

---

## Task 1: `title_clean` — feat. eki temizleme

**Files:**
- Create: `worker/app/services/title_clean.py`
- Test: `worker/tests/test_title_clean.py`

**Interfaces:**
- Produces: `clean_title(title: str) -> str` — sondaki feat. ekini atar; feat. yoksa girdiyi aynen döner (idempotent).

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_title_clean.py
"""title_clean — feat. eki temizleme testleri."""
from app.services.title_clean import clean_title


def test_paren_feat_removed():
    assert clean_title("Spicy (feat. Post Malone)") == "Spicy"


def test_bracket_feat_removed():
    assert clean_title("Woo Baby [feat. Chris Brown]") == "Woo Baby"


def test_bare_feat_removed():
    assert clean_title("Gece Gündüz feat. MERO") == "Gece Gündüz"


def test_multi_feat_removed():
    assert clean_title("Dorado (feat. Sfera Ebbasta & Feid)") == "Dorado"


def test_no_feat_unchanged():
    assert clean_title("Yaşanacaksa") == "Yaşanacaksa"


def test_title_with_paren_but_no_feat_unchanged():
    # feat. içermeyen parantez korunur
    assert clean_title("Matmazel - Hoodtrap") == "Matmazel - Hoodtrap"


def test_empty_string():
    assert clean_title("") == ""


def test_idempotent():
    once = clean_title("Spicy (feat. X)")
    assert clean_title(once) == once
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_title_clean.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.title_clean`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/services/title_clean.py
"""Şarkı başlığından feat. ekini temizler — Deezer/Last.fm track araması için.

Genre pipeline'da iki aşamalı arama kullanılır: önce ham başlık, boş dönerse
temiz başlık. Bu modül yalnızca sondaki feat. ekini atar; feat. içermeyen
başlığı değiştirmez (idempotent, güvenli).
"""
from __future__ import annotations

import re

# Sondaki feat. eki: opsiyonel açan parantez/köşeli ayraç + 'feat'/'ft' + kalan her şey.
_FEAT_RE = re.compile(r"\s*[\(\[]?\s*(?:feat|ft)\.?\s.*$", re.IGNORECASE)


def clean_title(title: str) -> str:
    """Başlıktan sondaki feat. ekini at. feat. yoksa girdiyi aynen döner."""
    if not title:
        return title
    return _FEAT_RE.sub("", title).strip()
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_title_clean.py -v`
Expected: PASS (8 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/title_clean.py worker/tests/test_title_clean.py
git commit -m "feat(genre): clean_title — feat. eki temizleme (iki aşamalı arama için)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: Deezer track araması çapa döndürsün

**Files:**
- Modify: `worker/app/services/deezer_genre.py`
- Test: `worker/tests/test_deezer_genre.py`

**Interfaces:**
- Consumes: mevcut `_SEARCH_URL`, `_ALBUM_URL` sabitleri.
- Produces: `get_deezer_track_scored_with_anchor(artist, title, http_client) -> tuple[list[tuple[str, int]], str | None]` — (scored_genres, found_artist_name). Track bulunamazsa `([], None)`.

- [x] **Step 1: Write the failing test**

`worker/tests/test_deezer_genre.py` sonuna ekle (dosyanın başındaki mevcut fake HTTP client / import düzenini kullan; aşağıdaki test kendi mock'unu kurar):

```python
def test_track_scored_with_anchor_returns_artist_name():
    """Track hit'inden hem tür hem doğrulanmış sanatçı adı (çapa) döner."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def __init__(self, payload): self._p = payload
        def raise_for_status(self): pass
        def json(self): return self._p

    class _Http:
        def __init__(self): self.calls = 0
        def get(self, url, timeout=10):
            self.calls += 1
            if "search" in url:
                return _Resp({"data": [{
                    "artist": {"id": 301153511, "name": "manifest"},
                    "album": {"id": 754440531},
                }]})
            return _Resp({"genres": {"data": [{"name": "Pop"}]}})

    scored, anchor = get_deezer_track_scored_with_anchor("manifest", "Yaşanacaksa", _Http())
    assert anchor == "manifest"
    assert ("Pop", 0) in scored


def test_track_scored_with_anchor_no_result():
    """Track bulunamazsa ([], None)."""
    from app.services.deezer_genre import get_deezer_track_scored_with_anchor

    class _Resp:
        def raise_for_status(self): pass
        def json(self): return {"data": []}

    class _Http:
        def get(self, url, timeout=10): return _Resp()

    scored, anchor = get_deezer_track_scored_with_anchor("X", "Y", _Http())
    assert scored == []
    assert anchor is None
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py::test_track_scored_with_anchor_returns_artist_name -v`
Expected: FAIL — `ImportError: cannot import name 'get_deezer_track_scored_with_anchor'`

- [x] **Step 3: Write minimal implementation**

`worker/app/services/deezer_genre.py` içine (mevcut `get_deezer_track_scored`'un altına) ekle:

```python
def get_deezer_track_scored_with_anchor(
    artist: str, title: str, http_client: Any
) -> tuple[list[tuple[str, int]], str | None]:
    """artist + title → (Deezer albüm türleri [(name,0)], bulunan sanatçı adı=çapa).

    Çapa, çağıranın is_artist_match ile doğru sanatçıyı doğrulaması içindir
    (manifest → yanlış Brezilyalı sanatçı elenir). Track bulunamazsa ([], None).
    """
    if not artist or not title:
        return [], None

    q = urllib.parse.quote(f'artist:"{artist}" track:"{title}"')
    try:
        resp = http_client.get(f"{_SEARCH_URL}?q={q}&limit=1", timeout=10)
        resp.raise_for_status()
        data = resp.json().get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer track+anchor search başarısız: %s - %s", artist, title)
        return [], None

    if not data:
        return [], None

    hit = data[0]
    found_name = (hit.get("artist") or {}).get("name")
    album_id = (hit.get("album") or {}).get("id")
    if not album_id:
        return [], found_name

    try:
        resp = http_client.get(_ALBUM_URL.format(id=album_id), timeout=10)
        resp.raise_for_status()
        genres_data = resp.json().get("genres", {}).get("data", [])
    except Exception:  # noqa: BLE001
        logger.warning("Deezer album (anchor) başarısız: album=%s", album_id)
        return [], found_name

    scored = [(g["name"], 0) for g in genres_data if g.get("name")]
    return scored, found_name
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py -v`
Expected: PASS (mevcut + 2 yeni)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/deezer_genre.py worker/tests/test_deezer_genre.py
git commit -m "feat(genre): Deezer track araması çapa (sanatçı adı) döndürsün

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: `artist_profile` opsiyonel `query_name` (çapa'lı sorgu)

**Files:**
- Modify: `worker/app/services/artist_profile.py`
- Test: `worker/tests/test_artist_profile.py`

**Interfaces:**
- Consumes: mevcut `get_lastfm_artist_tags_scored`, `get_musicbrainz_artist_genres`, `get_deezer_artist_genres_scored`, `normalize_artist_name`, `is_artist_match`.
- Produces: `get_or_build_artist_profile(artist, client, http, lastfm_key, query_name=None)` ve `_build_profile(artist, client, http, lastfm_key, query_name=None)`. `query_name` verilirse Last.fm/MB **artist sorguları** onunla yapılır; cache anahtarı yine `artist`.

- [x] **Step 1: Write the failing test**

`worker/tests/test_artist_profile.py` sonuna ekle:

```python
def test_build_profile_uses_query_name_for_lastfm_mb(monkeypatch):
    """query_name verilince Last.fm/MB sorguları çapa adıyla yapılır; db_tracks artists[0] ile."""
    from app.services import artist_profile

    seen = {}

    def fake_lastfm(name, key, http):
        seen["lastfm"] = name
        return [("rap", 80)]

    def fake_mb(name, http):
        seen["mb"] = name
        return [("hip hop", 50)]

    def fake_db(name, client):
        seen["db"] = name
        return []

    def fake_deezer(name, http):
        seen["deezer"] = name
        return [], None

    monkeypatch.setattr(artist_profile, "get_lastfm_artist_tags_scored", fake_lastfm)
    monkeypatch.setattr(artist_profile, "get_musicbrainz_artist_genres", fake_mb)
    monkeypatch.setattr(artist_profile, "get_db_artist_genres", fake_db)
    monkeypatch.setattr(artist_profile, "get_deezer_artist_genres_scored", fake_deezer)

    artist_profile._build_profile("Yung Ouzo", None, None, "key", query_name="Tanerman")

    # Last.fm / MB / Deezer çapa adıyla; db_tracks DB adıyla
    assert seen["lastfm"] == "Tanerman"
    assert seen["mb"] == "Tanerman"
    assert seen["deezer"] == "Tanerman"
    assert seen["db"] == "Yung Ouzo"


def test_build_profile_without_query_name_uses_artist(monkeypatch):
    """query_name yoksa (geriye uyum) tüm sorgular artist adıyla."""
    from app.services import artist_profile

    seen = {}
    monkeypatch.setattr(artist_profile, "get_lastfm_artist_tags_scored",
                        lambda n, k, h: seen.update(lastfm=n) or [])
    monkeypatch.setattr(artist_profile, "get_musicbrainz_artist_genres",
                        lambda n, h: seen.update(mb=n) or [])
    monkeypatch.setattr(artist_profile, "get_db_artist_genres",
                        lambda n, c: seen.update(db=n) or [])
    monkeypatch.setattr(artist_profile, "get_deezer_artist_genres_scored",
                        lambda n, h: seen.update(deezer=n) or ([], None))

    artist_profile._build_profile("manifest", None, None, "key")

    assert seen["lastfm"] == "manifest"
    assert seen["mb"] == "manifest"
    assert seen["deezer"] == "manifest"
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_artist_profile.py::test_build_profile_uses_query_name_for_lastfm_mb -v`
Expected: FAIL — `_build_profile() got an unexpected keyword argument 'query_name'`

- [x] **Step 3: Write minimal implementation**

`_build_profile` imzasını ve gövdesini güncelle (Deezer isim doğrulaması çapaya göre yapılır):

```python
def _build_profile(
    artist: str, client: Any, http: Any, lastfm_key: str, query_name: str | None = None
) -> dict:
    """4 kaynaktan ham tür topla, isim doğrula, ağırlıklı skorla → genre_data dict.

    query_name (çapa) verilirse Last.fm/MB/Deezer artist sorguları onunla yapılır
    (isim çakışması koruması). db_tracks her zaman gerçek `artist` (DB adı) ile.
    """
    q = query_name or artist
    scored_lists = []

    # 1. Last.fm artist (çapa adıyla)
    lastfm = normalize_genres(
        get_lastfm_artist_tags_scored(q, lastfm_key, http), "lastfm_artist"
    )
    scored_lists.append(lastfm)

    # 2. MusicBrainz artist (çapa adıyla)
    mb = normalize_genres(get_musicbrainz_artist_genres(q, http), "musicbrainz_artist")
    scored_lists.append(mb)

    # 3. DB tracks (DB adıyla — kendi verimiz)
    db = normalize_genres(get_db_artist_genres(artist, client), "db_tracks")
    scored_lists.append(db)

    # 4. Deezer artist fallback — İSİM DOĞRULAMALI (çapa adıyla ara ve doğrula)
    deezer_raw, found_name = get_deezer_artist_genres_scored(q, http)
    if deezer_raw and is_artist_match(q, found_name):
        scored_lists.append(normalize_genres(deezer_raw, "deezer_artist"))
    elif deezer_raw:
        logger.info("Deezer artist elendi (isim eşleşmedi): %s → %s", q, found_name)

    merged = merge_scores(scored_lists)
    return select_slots(merged, max_slots=_ARTIST_SLOTS)
```

`get_or_build_artist_profile` imzasına `query_name` ekle ve inşa çağrısına aktar:

```python
def get_or_build_artist_profile(
    artist: str, client: Any, http: Any, lastfm_key: str, query_name: str | None = None
) -> dict:
```

Fonksiyon içindeki `_build_profile(artist, client, http, lastfm_key)` çağrısını şununla değiştir:

```python
    profile = _build_profile(artist, client, http, lastfm_key, query_name=query_name)
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_artist_profile.py -v`
Expected: PASS (mevcut + 2 yeni)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/artist_profile.py worker/tests/test_artist_profile.py
git commit -m "feat(genre): artist_profile opsiyonel query_name (çapa'lı sorgu)

Cache anahtarı DB adı kalır; Last.fm/MB/Deezer sorguları çapa adıyla.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 4: `genre_runner` — iki aşamalı arama (başlık temizleme)

**Files:**
- Modify: `worker/app/pipeline/genre_runner.py` (`build_track_genre_data`)
- Test: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes: `clean_title` (Task 1), `get_deezer_track_scored_with_anchor` (Task 2).
- Produces: `build_track_genre_data(artist, title, *, lastfm_key, http) -> tuple[dict, str | None]` — artık (genre_data, çapa_adı) döner. Deezer önce ham, boşsa temiz başlıkla dener; Last.fm de aynı.

- [x] **Step 1: Write the failing test**

`worker/tests/test_genre_runner.py` sonuna ekle:

```python
def test_build_track_genre_data_two_stage_and_anchor(monkeypatch):
    """Ham başlık boşsa temiz başlıkla tekrar dener; çapa döner."""
    from app.pipeline import genre_runner

    calls = []

    def fake_deezer_anchor(artist, title, http):
        calls.append(title)
        if "feat" in title.lower():
            return [], None  # ham başlık (feat.'li) boş
        return [("Rap/Hip Hop", 0)], "Murda"  # temiz başlık bulur

    monkeypatch.setattr(genre_runner, "get_deezer_track_scored_with_anchor", fake_deezer_anchor)
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda *a, **k: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda *a, **k: [])

    data, anchor = genre_runner.build_track_genre_data(
        "Murda", "Gece Gündüz (feat. MERO)", lastfm_key="", http=None
    )

    assert calls == ["Gece Gündüz (feat. MERO)", "Gece Gündüz"]  # iki aşama
    assert anchor == "Murda"
    assert "rap" in " ".join(data["slots"]).lower() or data["slots"]


def test_build_track_genre_data_raw_hit_no_second_stage(monkeypatch):
    """Ham başlık bulunursa temiz başlıkla tekrar DENENMEZ."""
    from app.pipeline import genre_runner

    calls = []

    def fake_deezer_anchor(artist, title, http):
        calls.append(title)
        return [("R&B", 0)], "Ty Dolla $ign"

    monkeypatch.setattr(genre_runner, "get_deezer_track_scored_with_anchor", fake_deezer_anchor)
    monkeypatch.setattr(genre_runner, "get_lastfm_track_tags_scored", lambda *a, **k: [])
    monkeypatch.setattr(genre_runner, "get_musicbrainz_recording_genres", lambda *a, **k: [])

    data, anchor = genre_runner.build_track_genre_data(
        "Ty Dolla $ign", "Spicy (feat. Post Malone)", lastfm_key="", http=None
    )

    assert calls == ["Spicy (feat. Post Malone)"]  # tek aşama
    assert anchor == "Ty Dolla $ign"
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py::test_build_track_genre_data_two_stage_and_anchor -v`
Expected: FAIL — `build_track_genre_data` tek değer (dict) döner, unpack hatası / eski imza.

- [x] **Step 3: Write minimal implementation**

`genre_runner.py` importlarına ekle:

```python
from app.services.title_clean import clean_title
from app.services.deezer_genre import get_deezer_track_scored_with_anchor
```

(mevcut `from app.services.deezer_genre import get_deezer_track_scored` satırını kaldır — artık anchor'lı sürüm kullanılıyor.)

`build_track_genre_data`'yı değiştir:

```python
def build_track_genre_data(
    artist: str, title: str, *, lastfm_key: str, http: Any
) -> tuple[dict, str | None]:
    """Track için 3 kaynaktan ağırlıklı genre_data + çapa (sanatçı adı) üret.

    İki aşamalı arama: önce ham başlık, boş dönerse feat. temizlenip tekrar.
    Döner: (genre_data, anchor). Hiçbir kaynak yoksa slots=[], anchor=None.
    """
    empty = {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}
    if not artist:
        return empty, None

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
        except Exception:  # noqa: BLE001
            logger.warning("Last.fm track enrich hatası: %s - %s", artist, title)

    # ── MusicBrainz recording: temiz başlık (feat. MB'de gürültü) ──
    try:
        mb = get_musicbrainz_recording_genres(artist, clean, http)
        if mb:
            scored_lists.append(normalize_genres(mb, "musicbrainz_rec"))
    except Exception:  # noqa: BLE001
        logger.warning("MusicBrainz recording enrich hatası: %s - %s", artist, title)

    merged = merge_scores(scored_lists)
    return select_slots(merged, max_slots=_TRACK_SLOTS), anchor
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py::test_build_track_genre_data_two_stage_and_anchor tests/test_genre_runner.py::test_build_track_genre_data_raw_hit_no_second_stage -v`
Expected: PASS (2 yeni)

Not: Bu değişiklik `run_one_genre_batch`'in unpack'ını bozar (Task 5'te düzeltilecek). Mevcut runner testleri Task 5 sonrası yeşile döner.

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(genre): build_track_genre_data iki aşamalı arama + çapa döndürsün

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 5: `genre_runner` — çapa'yı artist profiline aktar (batch akışı)

**Files:**
- Modify: `worker/app/pipeline/genre_runner.py` (`run_one_genre_batch`, `_profile_for`)
- Test: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes: `build_track_genre_data` yeni imzası (dict, anchor), `is_artist_match` (artist_profile'dan), `get_or_build_artist_profile(..., query_name=)`.
- Produces: batch akışı çapa doğrulanırsa profili `query_name=anchor` ile çağırır.

- [x] **Step 1: Write the failing test**

`worker/tests/test_genre_runner.py` sonuna ekle:

```python
def test_batch_passes_verified_anchor_to_profile(monkeypatch):
    """Çapa is_artist_match geçerse profile query_name=anchor aktarılır."""
    from app.pipeline import genre_runner

    # Track tamamen boş dönsün ki artist profili devreye girsin; çapa 'Tanerman'
    monkeypatch.setattr(
        genre_runner, "build_track_genre_data",
        lambda artist, title, *, lastfm_key, http: (
            {"slots": [], "weights": [], "raw_scores": {}, "sources": {}}, "Tanerman"
        ),
    )

    captured = {}

    def fake_profile(artist, client, http, lastfm_key, query_name=None):
        captured["artist"] = artist
        captured["query_name"] = query_name
        return {"slots": ["hip-hop"], "weights": [1.0], "raw_scores": {},
                "sources": {"hip-hop": ["deezer_artist"]}}

    monkeypatch.setattr(genre_runner, "get_or_build_artist_profile", fake_profile)
    monkeypatch.setattr(genre_runner.cooldown, "is_blocked", lambda c, p: (False, None))

    rows = [{"id": "t1", "title": "Matmazel", "artists": ["Yung Ouzo"]}]
    client = _WriteClient(rows)
    settings = type("S", (), {"lastfm_api_key": "key"})()

    genre_runner.run_one_genre_batch(client, settings, batch_limit=10)

    # cache anahtarı DB adı (Yung Ouzo), sorgu çapa (Tanerman)
    assert captured["artist"] == "Yung Ouzo"
    assert captured["query_name"] == "Tanerman"


def test_batch_skips_anchor_when_name_mismatch(monkeypatch):
    """Çapa is_artist_match geçmezse query_name aktarılmaz (None)."""
    from app.pipeline import genre_runner

    monkeypatch.setattr(
        genre_runner, "build_track_genre_data",
        lambda artist, title, *, lastfm_key, http: (
            {"slots": [], "weights": [], "raw_scores": {}, "sources": {}},
            "Completely Different Artist",
        ),
    )

    captured = {}
    monkeypatch.setattr(
        genre_runner, "get_or_build_artist_profile",
        lambda artist, client, http, lastfm_key, query_name=None: (
            captured.update(query_name=query_name)
            or {"slots": ["pop"], "weights": [1.0], "raw_scores": {},
                "sources": {"pop": ["deezer_artist"]}}
        ),
    )
    monkeypatch.setattr(genre_runner.cooldown, "is_blocked", lambda c, p: (False, None))

    rows = [{"id": "t1", "title": "X", "artists": ["manifest"]}]
    genre_runner.run_one_genre_batch(_WriteClient(rows),
                                     type("S", (), {"lastfm_api_key": "key"})(),
                                     batch_limit=10)

    assert captured["query_name"] is None  # isim eşleşmedi → çapa kullanılmaz
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py::test_batch_passes_verified_anchor_to_profile -v`
Expected: FAIL — enriched unpack `(t, data)` iken artık `(t, (data, anchor))`; profile çağrısında `query_name` yok.

- [x] **Step 3: Write minimal implementation**

`genre_runner.py` importlarına ekle:

```python
from app.services.artist_profile import get_or_build_artist_profile, is_artist_match
```

(mevcut `from app.services.artist_profile import get_or_build_artist_profile` satırını bununla değiştir.)

`_run_batch` içindeki `_enrich`'i güncelle (artık `(data, anchor)` döner):

```python
            async def _enrich(t: dict) -> tuple[dict, dict, str | None]:
                artists = t.get("artists") or []
                artist = artists[0] if artists else ""
                title = t.get("title") or ""
                async with sem:
                    data, anchor = await loop.run_in_executor(
                        None,
                        lambda: build_track_genre_data(
                            artist, title, lastfm_key=lastfm_key, http=http
                        ),
                    )
                return t, data, anchor
```

`_profile_for`'u çapa parametreli yap:

```python
        def _profile_for(artist: str, query_name: str | None) -> dict:
            if artist not in artist_profiles:
                try:
                    artist_profiles[artist] = get_or_build_artist_profile(
                        artist, client, http, lastfm_key, query_name=query_name
                    )
                except Exception:  # noqa: BLE001
                    logger.warning("Artist profil hatası: %s", artist)
                    artist_profiles[artist] = {"slots": [], "weights": []}
            return artist_profiles[artist]
```

Ana döngüyü (enriched üzerinde) güncelle:

```python
        final: list[tuple[str, dict, str]] = []  # (track_id, genre_data, source)
        for t, track_data, anchor in enriched:
            track_id = t["id"]
            artists = t.get("artists") or []
            artist = artists[0] if artists else ""
            track_had_data = bool(track_data["slots"])

            # Çapa doğrulaması: found_name DB adıyla eşleşiyorsa güvenilir sorgu adı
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

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_runner.py -v`
Expected: PASS (mevcut runner testleri + 2 yeni; Task 4'te kırılanlar dahil hepsi yeşil)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(genre): doğrulanmış çapayı artist profiline aktar (query_name)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 6: Tam regresyon + doğrulama

**Files:** (yok — sadece doğrulama)

- [x] **Step 1: Tüm worker test paketini çalıştır**

Run: `cd worker && venv/Scripts/python.exe -m pytest -q`
Expected: Tüm testler PASS (236 mevcut + ~10 yeni). Sıfır regresyon.

- [x] **Step 2: Lint (varsa)**

Run: `cd worker && venv/Scripts/python.exe -m ruff check app/ 2>&1 || echo "ruff yok — atla"`
Expected: 0 hata (ya da ruff kurulu değilse atla).

- [x] **Step 3: Log yaz**

`logs/2026-07-01.md` sonuna kısa bir bölüm ekle (ne yapıldı → sonuç → sıradaki adım): başlık temizleme + çapa uygulandı, X test PASS, sıradaki adım kilitli katalogla canlı doğrulama.

- [x] **Step 4: Commit**

```bash
git add logs/2026-07-01.md
git commit -m "docs: başlık temizleme + çapa implementasyonu logu

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Doğrulama (implementasyon sonrası, ayrı oturum/adım)

Kod bittikten sonra Efendim ile birlikte:
1. Kilitli kataloğdan test track'leri aç (manifest–Yaşanacaksa, Murda–Gece Gündüz feat., Tanerman–Matmazel, Taha–Geceye Yakışan Kadın).
2. Worker'ı elle tetikle, genre_data çıktısını doğrula.
3. Sonuç OK → tam katalog açma kararı (bu plan kapsamı dışı).
