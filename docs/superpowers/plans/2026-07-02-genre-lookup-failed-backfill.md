# Genre Lookup-Failed Backfill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** `genre_lookup_failed_at` dolu track'leri (810/11.227, %7.2), sanatçı
profilinde zaten doğrulanmış tek bir baskın tür varsa, güvenli şekilde
geriye dönük doldurmak. Ayrıca Deezer'ın tamamen sayısal başlıklarda (`"129"`
gibi) sıfır sonuç döndürmesi bug'ını düzeltmek.

**Architecture:** İki bağımsız, küçük düzeltme:
1. `deezer_genre.py`'de sayısal başlık tespiti → track aramasını atlayıp
   artist-only yola düş (mevcut `genre_runner.py` akışı zaten bunu
   destekliyor, sadece Deezer tarafında erken çıkış eklenir).
2. Yeni `worker/app/pipeline/genre_backfill.py` — ayrı, tek-seferlik
   çalışacak bir batch fonksiyonu. Mevcut `artist_profile.get_or_build_artist_profile`
   cache'ini SADECE OKUR (yeniden inşa etmez), iki güvenlik şartı sağlanırsa
   (`tek baskın tür` + `db_tracks kaynağı sources'ta var`) track'i doldurur.

**Tech Stack:** Python (worker), pytest, mevcut Supabase client mock deseni
(`_WriteClient`, diğer `test_genre_runner.py` testlerindeki gibi).

## Global Constraints

- Mevcut `genre_runner.py` akışına (Faz 0-1'in `run_one_genre_batch`'i)
  DOKUNULMAZ — backfill tamamen ayrı bir fonksiyon/cron.
- Backfill **devreye alınmaz** (Railway cron olarak eklenmez) — sadece
  kod yazılır, test edilir, commit edilir. Devreye alma, ana enrichment
  (%37 bekleyen track) sıfırlanınca Efendim'in onayıyla ayrı bir adımda
  yapılacak (bu plan kapsamı dışında).
- Güvenlik kuralı (Efendim onayı, 2026-07-02): backfill sadece şu İKİ şart
  birden sağlanırsa track'i doldurur:
  1. Artist profilinde (`genre_data.slots`) tam olarak **1 tür** var
     (birden fazla tür = çakışma riski, örn. Azer Bülbül'ün arabesk+black
     metal durumu — dokunma).
  2. O türün `genre_data.sources[tür]` listesinde **`db_tracks`** var —
     yani sanatçının DB'deki başka en az bir track'i zaten bu türle
     etiketlenmiş (track-seviyesinde doğrulanmış demek).
- Sıfır regresyon: her adımdan sonra `cd worker && venv/Scripts/python.exe -m pytest -q`,
  mevcut 263 PASS düşmemeli.

---

## Task 1: Deezer sayısal başlık sorgusu düzeltmesi

**Files:**
- Modify: `worker/app/services/deezer_genre.py`
- Test: `worker/tests/test_deezer_genre.py`

**Interfaces:**
- Modifies: `get_deezer_track_scored_with_anchor(artist: str, title: str, http: Any) -> tuple[list, str | None]`
  — davranış değişikliği: `title.strip().isdigit()` ise Deezer'a hiç
  track sorgusu atmadan `([], None)` döner (mevcut `genre_runner.py`
  zaten bu boş sonuçta artist-only fallback'e düşüyor, değişiklik gerekmiyor).

- [x] **Step 1: Write the failing test**

Önce `worker/tests/test_deezer_genre.py` dosyasını aç, mevcut
`get_deezer_track_scored_with_anchor` testlerinin desenini incele (hangi
sahte `http` nesnesi kullanılıyor), sonra sonuna ekle:

```python
def test_numeric_title_skips_deezer_query_entirely():
    """Tamamen sayısal başlık (örn. '129') Deezer'a hiç sorgu atmaz, boş döner."""
    calls = []

    class _Http:
        def get(self, url, params=None, **kwargs):
            calls.append(url)
            raise AssertionError("Deezer'a sorgu atılmamalıydı")

    result, anchor = get_deezer_track_scored_with_anchor("Şehinşah", "129", _Http())

    assert result == []
    assert anchor is None
    assert calls == []


def test_numeric_title_with_whitespace_also_skipped():
    """Baştaki/sondaki boşluklu sayısal başlık da (' 129 ') atlanır."""
    class _Http:
        def get(self, url, params=None, **kwargs):
            raise AssertionError("Deezer'a sorgu atılmamalıydı")

    result, anchor = get_deezer_track_scored_with_anchor("Şehinşah", " 129 ", _Http())
    assert result == []
    assert anchor is None


def test_non_numeric_title_still_queries_deezer(monkeypatch):
    """Normal başlık (sayısal olmayan) her zamanki gibi sorgu atar — regresyon guard."""
    called = {"count": 0}

    class _Resp:
        def json(self):
            called["count"] += 1
            return {"data": []}

    class _Http:
        def get(self, url, params=None, **kwargs):
            return _Resp()

    result, anchor = get_deezer_track_scored_with_anchor("Şehinşah", "Pirana", _Http())
    assert called["count"] == 1
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py -v -k numeric_title`
Expected: FAIL — sayısal başlık testinde `AssertionError: Deezer'a sorgu atılmamalıydı` (mevcut kod sorguyu atıyor, henüz erken çıkış yok).

- [x] **Step 3: Write minimal implementation**

`worker/app/services/deezer_genre.py` içinde `get_deezer_track_scored_with_anchor`
fonksiyonunun EN BAŞINA (mevcut imzayı ve gövdeyi değiştirmeden, sadece
başa erken-çıkış ekle):

```python
def get_deezer_track_scored_with_anchor(
    artist: str, title: str, http: Any
) -> tuple[list[tuple[str, int]], str | None]:
    # Tamamen sayısal başlık (örn. "129") Deezer arama ayrıştırıcısını
    # kırıyor — metin eşleşmesi yerine sayısal filtre gibi yorumlanıp
    # sıfır sonuç dönüyor (canlı doğrulandı, 2026-07-02). Sorguyu hiç
    # atmadan boş dön; genre_runner.py zaten bu durumda artist-only
    # fallback'e düşüyor.
    if title and title.strip().isdigit():
        return [], None

    # ... mevcut fonksiyon gövdesi buradan devam eder, DEĞİŞTİRİLMEZ ...
```

**Not:** Gerçek dosyayı aç, fonksiyonun mevcut gövdesini KORU, sadece bu
erken-çıkış bloğunu fonksiyonun ilk satırı olarak ekle (docstring varsa
ondan sonra).

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_deezer_genre.py -v`
Expected: PASS (yeni 3 test + mevcut testler)

- [x] **Step 5: Commit**

```bash
git add worker/app/services/deezer_genre.py worker/tests/test_deezer_genre.py
git commit -m "fix(genre): tamamen sayısal başlıklarda Deezer track sorgusu atlanıyor

Deezer arama ayrıştırıcısı saf sayısal başlığı (örn. '129') metin değil
filtre gibi yorumlayıp sıfır sonuç veriyordu — canlı doğrulandı (Şehinşah
- 129). Artık bu durumda sorgu hiç atılmıyor, artist-only fallback'e
düşülüyor.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: Backfill çekirdek fonksiyonu — `resolve_backfill_genre`

**Files:**
- Create: `worker/app/pipeline/genre_backfill.py`
- Test: `worker/tests/test_genre_backfill.py`

**Interfaces:**
- Produces: `resolve_backfill_genre(artist_profile: dict) -> str | None`
  — artist profilinin `genre_data` dict'ini (slots/sources) alır, iki
  güvenlik şartı sağlanırsa TEK türü (string) döner, yoksa `None`.

**Bağlam:** Bu, saf bir karar fonksiyonu — DB'ye dokunmaz, sadece profil
dict'i üzerinde çalışır. Güvenlik kuralı: `len(slots) == 1` VE
`"db_tracks" in sources[slots[0]]`.

- [x] **Step 1: Write the failing test**

```python
# worker/tests/test_genre_backfill.py
"""genre_backfill — artist profilinden güvenli tür doldurma testleri."""
from app.pipeline.genre_backfill import resolve_backfill_genre


def test_single_genre_with_db_tracks_source_is_used():
    """Tek baskın tür + db_tracks kaynağı varsa o tür döner."""
    profile = {
        "slots": ["trap"],
        "sources": {"trap": ["lastfm_artist", "db_tracks"]},
    }
    assert resolve_backfill_genre(profile) == "trap"


def test_single_genre_without_db_tracks_source_returns_none():
    """Tek tür var ama db_tracks kaynağı yoksa (başka track'te doğrulanmamış) → None."""
    profile = {
        "slots": ["hip-hop"],
        "sources": {"hip-hop": ["lastfm_artist"]},
    }
    assert resolve_backfill_genre(profile) is None


def test_multiple_genres_returns_none_even_with_db_tracks():
    """Birden fazla tür varsa (çakışma riski, örn. Azer Bülbül) → None, dokunma."""
    profile = {
        "slots": ["arabesk", "black metal"],
        "sources": {
            "arabesk": ["lastfm_artist", "db_tracks"],
            "black metal": ["lastfm_artist"],
        },
    }
    assert resolve_backfill_genre(profile) is None


def test_empty_profile_returns_none():
    """Boş profil (slots yok) → None."""
    assert resolve_backfill_genre({"slots": [], "sources": {}}) is None
    assert resolve_backfill_genre({}) is None
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_backfill.py -v`
Expected: FAIL — `ModuleNotFoundError: app.pipeline.genre_backfill`

- [x] **Step 3: Write minimal implementation**

```python
# worker/app/pipeline/genre_backfill.py
"""Genre lookup-failed backfill — artist profilinden GÜVENLİ geriye dönük doldurma.

Ana enrichment (genre_runner.run_one_genre_batch) her track'i anlık işler;
bir track işlendiği anda sanatçının profili henüz olgunlaşmamış olabilir.
Katalog ilerledikçe (artistler tracklerden önde gider) aynı sanatçının
profili sonradan zenginleşebilir — ama zaten lookup_failed yazılmış track'e
bu yeni bilgi hiç yansımaz. Bu modül, SADECE mevcut artist profil cache'ini
okuyarak (yeniden inşa etmeden) bu track'leri güvenli şekilde doldurur.

Güvenlik kuralı (Efendim onayı, 2026-07-02): backfill iki şart birden
sağlanırsa çalışır:
  1. Artist profilinde TEK baskın tür var (birden fazla tür = isim
     çakışması riski, örn. "Azer Bülbül" profilinde hem arabesk hem
     black metal — dokunulmaz).
  2. O türün kaynak listesinde db_tracks var — yani sanatçının DB'deki
     başka bir track'i zaten bu türle etiketlenmiş (track-seviyesinde
     doğrulanmış demektir, kör bir artist-tag'e güvenilmiyor).

Bilerek DEVREDE DEĞİL: bu modül bir Railway cron'una bağlanmadı, sadece
kod olarak hazır. Devreye alma ayrı bir karar (ana enrichment bitince).
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.genre_backfill")


def resolve_backfill_genre(artist_profile: dict) -> str | None:
    """Artist profili iki güvenlik şartını sağlıyorsa tek türü döner, yoksa None."""
    slots = artist_profile.get("slots") or []
    if len(slots) != 1:
        return None

    genre = slots[0]
    sources = artist_profile.get("sources") or {}
    if "db_tracks" in (sources.get(genre) or []):
        return genre
    return None
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_backfill.py -v`
Expected: PASS (4 test)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_backfill.py worker/tests/test_genre_backfill.py
git commit -m "feat(genre): backfill güvenlik kuralı — tek baskın tür + db_tracks doğrulaması

resolve_backfill_genre: artist profilinde tam olarak 1 tür varsa VE o tür
sanatçının başka bir track'inde zaten doğrulanmışsa (db_tracks kaynağı)
o türü döner. Çakışan türlerde (Azer Bülbül gibi) None döner, dokunmaz.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: Batch runner — `run_one_genre_backfill_batch`

**Files:**
- Modify: `worker/app/pipeline/genre_backfill.py`
- Test: `worker/tests/test_genre_backfill.py`

**Interfaces:**
- Consumes: `resolve_backfill_genre` (Task 2), Supabase client (`tracks`,
  `artists` tabloları).
- Produces: `run_one_genre_backfill_batch(client: Any, *, batch_limit: int = 50) -> dict[str, Any]`
  — `{"outcome": str, "processed": int, "filled": int}`.

**Bağlam:** `genre_lookup_failed_at IS NOT NULL AND genres IS NULL` olan
track'leri çeker, her biri için sanatçının **zaten var olan** artist profil
cache'ini (`artists` tablosundan, `get_or_build_artist_profile` ÇAĞIRMADAN
— cache'i yeniden inşa etmeye gerek yok, sadece var olanı okur) alır,
`resolve_backfill_genre` ile karar verir, doluysa track'i günceller.

- [x] **Step 1: Write the failing test**

`worker/tests/test_genre_backfill.py` sonuna ekle:

```python
class _BackfillClient:
    """Fake Supabase client — tracks (failed) + artists (profil cache) tabloları."""
    def __init__(self, failed_tracks, artist_profiles):
        self._failed_tracks = failed_tracks
        self._artist_profiles = artist_profiles  # {name_normalized: genre_data dict}
        self.updated_tracks: list[dict] = []

    def table(self, name):
        client = self
        class _Q:
            def __init__(self):
                self._filters = {}
                self._payload = None
            def select(self, *a, **k): return self
            def is_(self, col, val): return self
            def not_(self):
                return self
            def eq(self, col, val):
                self._filters[col] = val
                return self
            def limit(self, n): return self
            def order(self, *a, **k): return self
            def update(self, payload):
                self._payload = payload
                return self
            def execute(self):
                if name == "tracks" and self._payload is not None:
                    client.updated_tracks.append({
                        "id": self._filters.get("id"), **self._payload,
                    })
                    return type("R", (), {"data": []})()
                if name == "tracks":
                    return type("R", (), {"data": client._failed_tracks})()
                if name == "artists":
                    key = self._filters.get("name_normalized")
                    profile = client._artist_profiles.get(key)
                    data = [{"genre_data": profile}] if profile else []
                    return type("R", (), {"data": data})()
                return type("R", (), {"data": []})()
        return _Q()


def test_backfill_fills_track_when_profile_qualifies():
    """Artist profili şartları sağlıyorsa track güncellenir."""
    from app.pipeline.genre_backfill import run_one_genre_backfill_batch

    client = _BackfillClient(
        failed_tracks=[{"id": "t1", "title": "129", "artists": ["Şehinşah"]}],
        artist_profiles={
            "şehinşah": {"slots": ["trap"], "sources": {"trap": ["lastfm_artist", "db_tracks"]}},
        },
    )
    result = run_one_genre_backfill_batch(client, batch_limit=50)

    assert result["outcome"] == "success"
    assert result["filled"] == 1
    assert len(client.updated_tracks) == 1
    assert client.updated_tracks[0]["genres"] == ["trap"]
    assert client.updated_tracks[0]["genre_source"] == "artist_profile_backfill"
    # genre_lookup_failed_at temizlenmeli (artık başarılı)
    assert client.updated_tracks[0]["genre_lookup_failed_at"] is None


def test_backfill_skips_track_when_profile_does_not_qualify():
    """Artist profili şartları sağlamıyorsa (çakışan türler) track dokunulmaz."""
    from app.pipeline.genre_backfill import run_one_genre_backfill_batch

    client = _BackfillClient(
        failed_tracks=[{"id": "t2", "title": "Duygularım", "artists": ["Azer Bülbül"]}],
        artist_profiles={
            "azer bülbül": {
                "slots": ["arabesk", "black metal"],
                "sources": {"arabesk": ["lastfm_artist"], "black metal": ["lastfm_artist"]},
            },
        },
    )
    result = run_one_genre_backfill_batch(client, batch_limit=50)

    assert result["filled"] == 0
    assert client.updated_tracks == []


def test_backfill_skips_track_when_no_artist_profile_cached():
    """Sanatçının hiç profili yoksa (henüz işlenmemiş) track dokunulmaz."""
    from app.pipeline.genre_backfill import run_one_genre_backfill_batch

    client = _BackfillClient(
        failed_tracks=[{"id": "t3", "title": "Random", "artists": ["Bilinmeyen Sanatçı"]}],
        artist_profiles={},
    )
    result = run_one_genre_backfill_batch(client, batch_limit=50)

    assert result["filled"] == 0
    assert client.updated_tracks == []


def test_backfill_empty_when_no_failed_tracks():
    from app.pipeline.genre_backfill import run_one_genre_backfill_batch

    client = _BackfillClient(failed_tracks=[], artist_profiles={})
    result = run_one_genre_backfill_batch(client, batch_limit=50)
    assert result["outcome"] == "empty"
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_backfill.py -v -k backfill_fills`
Expected: FAIL — `ImportError: cannot import name 'run_one_genre_backfill_batch'`

- [x] **Step 3: Write minimal implementation**

`worker/app/pipeline/genre_backfill.py` sonuna ekle:

```python
def _normalize_artist_name(name: str) -> str:
    return (name or "").strip().lower()


def run_one_genre_backfill_batch(client: Any, *, batch_limit: int = 50) -> dict[str, Any]:
    """genre_lookup_failed_at dolu track'leri, CACHE'DENmiş artist profiliyle doldur.

    get_or_build_artist_profile ÇAĞIRMAZ — API'ye gitmez, sadece artists
    tablosundaki mevcut genre_data'yı okur. Profil yoksa/uygun değilse
    track'e dokunmaz (bir sonraki batch'te tekrar denenebilir, kalıcı
    fail yazmaz — ana enrichment'in aksine).
    """
    res = (
        client.table("tracks")
        .select("id, title, artists")
        .not_.is_("genre_lookup_failed_at", "null")
        .is_("genres", "null")
        .limit(batch_limit)
        .execute()
    )
    tracks = res.data or []
    if not tracks:
        return {"outcome": "empty", "processed": 0, "filled": 0}

    filled = 0
    for t in tracks:
        artists = t.get("artists") or []
        artist = artists[0] if artists else ""
        if not artist:
            continue

        key = _normalize_artist_name(artist)
        profile_res = (
            client.table("artists")
            .select("genre_data")
            .eq("name_normalized", key)
            .limit(1)
            .execute()
        )
        rows = profile_res.data or []
        if not rows or not rows[0].get("genre_data"):
            continue

        genre = resolve_backfill_genre(rows[0]["genre_data"])
        if not genre:
            continue

        try:
            client.table("tracks").update({
                "genres": [genre],
                "genre_source": "artist_profile_backfill",
                "genre_lookup_failed_at": None,
            }).eq("id", t["id"]).execute()
            filled += 1
        except Exception:  # noqa: BLE001
            logger.warning("Backfill güncelleme başarısız: track=%s", t["id"])

    return {"outcome": "success", "processed": len(tracks), "filled": filled}
```

- [x] **Step 4: Run test to verify it passes**

Run: `cd worker && venv/Scripts/python.exe -m pytest tests/test_genre_backfill.py -v`
Expected: PASS (tüm testler, 8 toplam)

- [x] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_backfill.py worker/tests/test_genre_backfill.py
git commit -m "feat(genre): backfill batch runner — cache'den okuma, API çağrısı yok

run_one_genre_backfill_batch: genre_lookup_failed_at dolu track'leri,
artists tablosundaki MEVCUT profil cache'iyle (yeniden inşa etmeden)
güvenlik kuralına göre doldurur. Henüz hiçbir cron'a bağlı değil —
devreye alma ayrı bir karar (ana enrichment bitince).

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 4: Sıfır regresyon doğrulaması + plan kapanışı

- [x] **Step 1: Tam suite çalıştır**

Run: `cd worker && venv/Scripts/python.exe -m pytest -q`
Expected: 263 (mevcut) + yeni testler (3 + 4 + 4 = 11) = **274 PASS**,
sıfır FAIL.

- [x] **Step 2: Plan dosyasını işaretle**

Bu dosyadaki tüm `- [x]` kutularını `- [x]` yap.

- [x] **Step 3: Log güncelle**

`logs/2026-07-02.md`'ye 2-3 satır: backfill mekanizması + Deezer sayısal
başlık fix'i kodlandı, TEST edildi, **devreye ALINMADI** (ana enrichment
bitince Efendim onayıyla ayrı adım).

- [x] **Step 4: Commit**

```bash
git add docs/superpowers/plans/2026-07-02-genre-lookup-failed-backfill.md logs/2026-07-02.md
git commit -m "docs: genre backfill planı tamamlandı, devreye alma bekliyor

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```
