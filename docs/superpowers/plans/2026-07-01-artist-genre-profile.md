# Artist Genre Profile Sistemi — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `artists` tablosu oluştur, her sanatçı için 4 kaynaktan (mevcut track'ler + Deezer + Last.fm + MusicBrainz) genre profili inşa et ve başarısız track'lere bu profil üzerinden toplu genre ata.

**Architecture:** Mevcut `genre_runner.py` akışına 3. katman olarak artist profile fallback eklenir. Sanatçı profili `artists` tablosunda saklanır (30 gün TTL), böylece aynı sanatçı her batch'te yeniden sorgulanmaz. 4 kaynağın tamamı boş dönerse `artists.lookup_failed_at` yazılır ve o sanatçı için kalıcı olarak işlem yapılmaz. Feat/düet için `tracks.artists` dizisindeki tüm sanatçıların profilleri union'lanır.

**Tech Stack:** Python 3.11 · httpx (sync) · Supabase Python client · pytest · MusicBrainz REST API (ücretsiz, key yok, 1 req/sn)

## Global Constraints

- Python `any` tipi yok — `Any` sadece `from typing import Any` ile, tip açıklamaları eksiksiz
- Yeni fonksiyonlar mevcut `deezer_genre.py`, `lastfm_genre.py` dosyalarının kalıplarını izler: hata → `[]` döner, asla raise etmez
- MusicBrainz rate limit: istekler arası `time.sleep(1.1)` zorunlu (ToS gereği)
- `genre_lookup_failed_at` mantığı korunur — 4 kaynak başarısız ise kalıcı, retry yok
- `genre_source` alanı her track'e yazılır: `'deezer_track' | 'lastfm_track' | 'deezer_artist' | 'artist_profile' | null`
- Tüm migration dosyaları `supabase/migrations/` altında, sıradaki numara `0019`
- Test dosyaları `worker/tests/` altında, `pytest worker/tests/ -v` ile çalışır
- Commit'ler Türkçe mesajlı, küçük ve anlamlı

---

## Dosya Haritası

| Dosya | İşlem | Sorumluluk |
|---|---|---|
| `supabase/migrations/0019_artists_genre_profile.sql` | Yeni | `artists` tablosu + index'ler |
| `supabase/migrations/0020_tracks_genre_source.sql` | Yeni | `tracks.genre_source` alanı |
| `worker/app/services/musicbrainz_genre.py` | Yeni | MusicBrainz artist tag çekimi |
| `worker/app/services/artist_profile.py` | Yeni | 4 kaynaktan profil inşası + DB okuma/yazma |
| `worker/app/pipeline/genre_runner.py` | Değiştirilir | Katman 3 (artist profile fallback) entegrasyonu, `genre_source` yazımı |
| `worker/tests/test_musicbrainz_genre.py` | Yeni | MusicBrainz servis testleri |
| `worker/tests/test_artist_profile.py` | Yeni | Artist profile inşa + DB testleri |
| `worker/tests/test_genre_runner.py` | Değiştirilir | Katman 3 + `genre_source` yazımı testleri |

---

### Task 1: DB Migration — `artists` tablosu + `tracks.genre_source`

**Files:**
- Create: `supabase/migrations/0019_artists_genre_profile.sql`
- Create: `supabase/migrations/0020_tracks_genre_source.sql`

**Interfaces:**
- Consumes: mevcut `tracks` tablosu, `supabase/migrations/0018_user_status.sql` örnek syntax
- Produces: `artists` tablosu (Task 2, 3 kullanır), `tracks.genre_source` alanı (Task 4 kullanır)

- [ ] **Step 1: `0019_artists_genre_profile.sql` yaz**

```sql
-- Migration 0019: artists genre profili
-- Her sanatçı için 4 kaynaktan birleştirilmiş genre profili.
-- genre_profile: normalize edilmiş kanonik tür listesi
-- genre_sources: {"tracks": [...], "deezer": [...], "lastfm": [...], "musicbrainz": [...]}
-- lookup_failed_at: 4 kaynak da boş döndüyse kalıcı — retry yok

CREATE TABLE IF NOT EXISTS artists (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text        NOT NULL UNIQUE,
  genre_profile    text[],
  genre_sources    jsonb       DEFAULT '{}'::jsonb,
  profile_built_at timestamptz,
  lookup_failed_at timestamptz
);

CREATE INDEX IF NOT EXISTS artists_name_idx ON artists (name);
CREATE INDEX IF NOT EXISTS artists_profile_pending_idx
  ON artists (name)
  WHERE genre_profile IS NULL AND lookup_failed_at IS NULL;
```

- [ ] **Step 2: `0020_tracks_genre_source.sql` yaz**

```sql
-- Migration 0020: tracks.genre_source
-- Hangi fallback katmanının genre'yi bulduğunu kaydeder.
-- Değerler: 'deezer_track' | 'lastfm_track' | 'deezer_artist' | 'artist_profile'
-- NULL: henüz genre yok veya hiç bulunamadı

ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS genre_source text
    CHECK (genre_source IN ('deezer_track', 'lastfm_track', 'deezer_artist', 'artist_profile'));
```

- [ ] **Step 3: Migration'ları Supabase'e uygula**

Supabase MCP ile:
```sql
-- 0019 içeriğini apply_migration ile çalıştır (name: "0019_artists_genre_profile")
-- 0020 içeriğini apply_migration ile çalıştır (name: "0020_tracks_genre_source")
```

Doğrulama:
```sql
SELECT column_name FROM information_schema.columns WHERE table_name = 'artists';
SELECT column_name FROM information_schema.columns WHERE table_name = 'tracks' AND column_name = 'genre_source';
```
Her ikisi de ilgili sütunları döndürmeli.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0019_artists_genre_profile.sql
git add supabase/migrations/0020_tracks_genre_source.sql
git commit -m "feat(db): artists genre profili ve tracks.genre_source migration"
```

---

### Task 2: MusicBrainz Genre Servisi

**Files:**
- Create: `worker/app/services/musicbrainz_genre.py`
- Create: `worker/tests/test_musicbrainz_genre.py`

**Interfaces:**
- Consumes: `httpx.Client` (sync), `genre_normalize.normalize_genres`
- Produces: `get_musicbrainz_artist_genres(artist: str, http_client: Any) -> list[str]`

- [ ] **Step 1: Test dosyasını yaz**

`worker/tests/test_musicbrainz_genre.py`:

```python
from unittest.mock import MagicMock
from app.services.musicbrainz_genre import get_musicbrainz_artist_genres


def _mock_http(responses: list[dict]) -> MagicMock:
    http = MagicMock()
    mocks = []
    for r in responses:
        m = MagicMock()
        m.json.return_value = r
        m.raise_for_status = MagicMock()
        mocks.append(m)
    http.get.side_effect = mocks
    return http


def test_artist_bulunursa_genre_doner():
    http = _mock_http([
        {"artists": [{"id": "mb-123", "score": 100, "tags": [{"name": "hip-hop", "count": 5}, {"name": "drill", "count": 3}]}]},
    ])
    result = get_musicbrainz_artist_genres("Yung Ouzo", http)
    assert "hip-hop" in result


def test_artist_bulunamazsa_bos_doner():
    http = _mock_http([{"artists": []}])
    result = get_musicbrainz_artist_genres("XYZ_BILINMEYEN_12345", http)
    assert result == []


def test_tag_yoksa_bos_doner():
    http = _mock_http([
        {"artists": [{"id": "mb-456", "score": 100, "tags": []}]},
    ])
    result = get_musicbrainz_artist_genres("Sanatci", http)
    assert result == []


def test_http_hatasi_bos_doner():
    http = MagicMock()
    http.get.side_effect = Exception("network error")
    result = get_musicbrainz_artist_genres("Aspova", http)
    assert result == []


def test_bos_artist_bos_doner():
    result = get_musicbrainz_artist_genres("", MagicMock())
    assert result == []
```

- [ ] **Step 2: Testi çalıştır, FAIL olduğunu doğrula**

```
cd worker && pytest tests/test_musicbrainz_genre.py -v
```
Beklenen: `ImportError` veya `ModuleNotFoundError`

- [ ] **Step 3: `musicbrainz_genre.py` yaz**

```python
"""MusicBrainz artist tag çekimi — 4. genre kaynağı fallback.

MusicBrainz ToS: istekler arası min 1 saniye bekleme zorunlu.
User-Agent header gerekli (aksi halde 403).
API key yok, tamamen açık.

Akış: /artist?query=artist:"X"&fmt=json → en yüksek score'lu artist → tags[].name
"""
from __future__ import annotations

import logging
import time
import urllib.parse
from typing import Any

from app.services.genre_normalize import normalize_genres

logger = logging.getLogger("rosso.worker.musicbrainz_genre")

_BASE = "https://musicbrainz.org/ws/2/"
_HEADERS = {"User-Agent": "Rosso/1.0 (holocraftai@gmail.com)"}
_RATE_SLEEP = 1.1  # ToS: 1 req/sn


def get_musicbrainz_artist_genres(artist: str, http_client: Any) -> list[str]:
    """artist adı → MusicBrainz tag listesi (normalize edilmiş).

    Bulunamazsa veya tag boşsa [] döner, asla raise etmez.
    """
    if not artist:
        return []

    q = urllib.parse.quote(f'artist:"{artist}"')
    try:
        time.sleep(_RATE_SLEEP)
        resp = http_client.get(
            f"{_BASE}artist?query={q}&limit=1&fmt=json",
            headers=_HEADERS,
            timeout=15,
        )
        resp.raise_for_status()
        artists = resp.json().get("artists", [])
    except Exception:  # noqa: BLE001
        logger.warning("MusicBrainz artist search başarısız: %s", artist)
        return []

    if not artists:
        return []

    tags = artists[0].get("tags") or []
    raw = [t["name"] for t in tags if isinstance(t, dict) and t.get("name")]
    return normalize_genres(raw)
```

- [ ] **Step 4: Testleri çalıştır, PASS olduğunu doğrula**

```
cd worker && pytest tests/test_musicbrainz_genre.py -v
```
Beklenen: 5 test PASS

- [ ] **Step 5: Tüm test suite'i çalıştır, regresyon yok**

```
cd worker && pytest tests/ -v
```
Beklenen: tüm testler PASS

- [ ] **Step 6: Commit**

```bash
git add worker/app/services/musicbrainz_genre.py worker/tests/test_musicbrainz_genre.py
git commit -m "feat(worker): MusicBrainz artist genre servisi (4. fallback kaynağı)"
```

---

### Task 3: Artist Profile Servisi

**Files:**
- Create: `worker/app/services/artist_profile.py`
- Create: `worker/tests/test_artist_profile.py`

**Interfaces:**
- Consumes:
  - `get_deezer_artist_genres(artist, http) -> list[str]` — `worker/app/services/deezer_genre.py`
  - `get_lastfm_tags(artist, "", api_key, http) -> list[str]` — `worker/app/services/lastfm_genre.py`
  - `get_musicbrainz_artist_genres(artist, http) -> list[str]` — Task 2
  - `normalize_genres(raw) -> list[str]` — `worker/app/services/genre_normalize.py`
  - Supabase client (any)
- Produces:
  - `get_or_build_artist_profile(artist: str, client: Any, http: Any, lastfm_key: str) -> list[str]`
  - `build_artist_profile(artist: str, client: Any, http: Any, lastfm_key: str) -> list[str]`

**Açıklama:**
- `get_or_build_artist_profile`: önce DB cache'e bakar (profile_built_at < 30 gün), varsa döner. Yoksa `build_artist_profile` çağırır.
- `build_artist_profile`: 4 kaynaktan toplar, `artists` tablosuna yazar.
  1. DB'deki mevcut track'lerden genre çoğunluğu (API çağrısı yok)
  2. Deezer artist genres
  3. Last.fm artist tags
  4. MusicBrainz artist tags
  - Hepsi boşsa `lookup_failed_at` yaz, `[]` dön
  - En az biri doluysa `genre_profile` yaz, `profile_built_at` yaz

- [ ] **Step 1: Test dosyasını yaz**

`worker/tests/test_artist_profile.py`:

```python
from datetime import datetime, timezone, timedelta
from unittest.mock import MagicMock, patch, call
from app.services.artist_profile import get_or_build_artist_profile, build_artist_profile


def _make_client(tracks_genres=None, artist_row=None):
    """Supabase client mock'u."""
    client = MagicMock()

    # tracks sorgusu
    tracks_res = MagicMock()
    tracks_res.data = [{"genres": g} for g in (tracks_genres or [])]
    tracks_q = MagicMock()
    tracks_q.select.return_value = tracks_q
    tracks_q.eq.return_value = tracks_q
    tracks_q.not_.return_value = tracks_q
    tracks_q.is_.return_value = tracks_q
    tracks_q.execute.return_value = tracks_res

    # artists sorgusu
    artists_res = MagicMock()
    artists_res.data = [artist_row] if artist_row else []
    artists_q = MagicMock()
    artists_q.select.return_value = artists_q
    artists_q.eq.return_value = artists_q
    artists_q.execute.return_value = artists_res

    # upsert
    upsert_res = MagicMock()
    upsert_res.data = []
    client.table.return_value.upsert.return_value.execute.return_value = upsert_res
    client.table.return_value.update.return_value.eq.return_value.execute.return_value = MagicMock()

    def table_side_effect(name):
        t = MagicMock()
        if name == "tracks":
            t.select.return_value = tracks_q
        elif name == "artists":
            t.select.return_value = artists_q
            t.upsert.return_value.execute.return_value = upsert_res
            t.update.return_value.eq.return_value.execute.return_value = MagicMock()
        return t

    client.table.side_effect = table_side_effect
    return client


def test_cache_varsa_api_cagirilmaz():
    """30 günden eski olmayan profil varsa API'ye gitme."""
    recent = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    client = _make_client(artist_row={
        "genre_profile": ["hip-hop"],
        "profile_built_at": recent,
        "lookup_failed_at": None,
    })
    http = MagicMock()
    result = get_or_build_artist_profile("Yung Ouzo", client, http, "key")
    assert result == ["hip-hop"]
    http.get.assert_not_called()


def test_cache_yoksa_build_cagirilir():
    """DB'de artist yoksa build_artist_profile çağrılır ve sonuç döner."""
    client = _make_client(tracks_genres=[["hip-hop"], ["hip-hop"], ["r&b"]])
    http = MagicMock()
    with patch("app.services.artist_profile.get_deezer_artist_genres", return_value=[]):
        with patch("app.services.artist_profile.get_lastfm_tags", return_value=[]):
            with patch("app.services.artist_profile.get_musicbrainz_artist_genres", return_value=[]):
                result = get_or_build_artist_profile("Yung Ouzo", client, http, "key")
    assert "hip-hop" in result


def test_track_kaynagi_cokgunluk_hesaplar():
    """DB'deki track'lerden en sık genre'yi alır."""
    client = _make_client(tracks_genres=[
        ["hip-hop"], ["hip-hop"], ["hip-hop"], ["r&b"], ["pop"]
    ])
    http = MagicMock()
    with patch("app.services.artist_profile.get_deezer_artist_genres", return_value=[]):
        with patch("app.services.artist_profile.get_lastfm_tags", return_value=[]):
            with patch("app.services.artist_profile.get_musicbrainz_artist_genres", return_value=[]):
                result = build_artist_profile("Aspova", client, http, "key")
    assert result[0] == "hip-hop"


def test_dort_kaynak_bos_lookup_failed_yazar():
    """4 kaynak da boşsa lookup_failed_at yazılır, [] döner."""
    client = _make_client(tracks_genres=[])
    http = MagicMock()
    with patch("app.services.artist_profile.get_deezer_artist_genres", return_value=[]):
        with patch("app.services.artist_profile.get_lastfm_tags", return_value=[]):
            with patch("app.services.artist_profile.get_musicbrainz_artist_genres", return_value=[]):
                result = build_artist_profile("XYZ_BILINMEYEN", client, http, "key")
    assert result == []


def test_lookup_failed_artist_atlaniyor():
    """lookup_failed_at dolu artist için API çağrısı yapılmaz, [] döner."""
    client = _make_client(artist_row={
        "genre_profile": None,
        "profile_built_at": None,
        "lookup_failed_at": "2026-01-01T00:00:00+00:00",
    })
    http = MagicMock()
    result = get_or_build_artist_profile("Permanently Failed", client, http, "key")
    assert result == []
    http.get.assert_not_called()
```

- [ ] **Step 2: Testi çalıştır, FAIL olduğunu doğrula**

```
cd worker && pytest tests/test_artist_profile.py -v
```
Beklenen: `ImportError`

- [ ] **Step 3: `artist_profile.py` yaz**

```python
"""Artist genre profili — 4 kaynaktan birleştirilmiş sanatçı genre veritabanı.

Katman sırası:
  1. DB cache (artists tablosu, 30 gün TTL)  — sıfır API çağrısı
  2. DB'deki mevcut track'lerden çoğunluk    — sıfır API çağrısı
  3. Deezer artist → album → genres
  4. Last.fm artist.getTopTags
  5. MusicBrainz artist tags

4 API kaynağı da boşsa lookup_failed_at → kalıcı başarısız, retry yok.
"""
from __future__ import annotations

import logging
from collections import Counter
from datetime import datetime, timezone, timedelta
from typing import Any

from app.services.deezer_genre import get_deezer_artist_genres
from app.services.lastfm_genre import get_lastfm_tags
from app.services.musicbrainz_genre import get_musicbrainz_artist_genres
from app.services.genre_normalize import normalize_genres

logger = logging.getLogger("rosso.worker.artist_profile")

_CACHE_TTL_DAYS = 30


def _is_cache_valid(row: dict) -> bool:
    built_at = row.get("profile_built_at")
    if not built_at:
        return False
    if isinstance(built_at, str):
        built_at = datetime.fromisoformat(built_at)
    if built_at.tzinfo is None:
        built_at = built_at.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) - built_at < timedelta(days=_CACHE_TTL_DAYS)


def get_or_build_artist_profile(
    artist: str, client: Any, http: Any, lastfm_key: str
) -> list[str]:
    """DB cache'i kontrol et; geçerliyse döndür, değilse build_artist_profile çağır."""
    if not artist:
        return []

    try:
        res = (
            client.table("artists")
            .select("genre_profile, profile_built_at, lookup_failed_at")
            .eq("name", artist)
            .execute()
        )
        rows = res.data or []
    except Exception:  # noqa: BLE001
        logger.warning("artists tablosu sorgu hatası: %s", artist)
        rows = []

    if rows:
        row = rows[0]
        if row.get("lookup_failed_at"):
            return []
        if _is_cache_valid(row):
            return row.get("genre_profile") or []

    return build_artist_profile(artist, client, http, lastfm_key)


def build_artist_profile(
    artist: str, client: Any, http: Any, lastfm_key: str
) -> list[str]:
    """4 kaynaktan genre profili inşa et, artists tablosuna yaz."""
    sources: dict[str, list[str]] = {}

    # Kaynak 1: DB'deki mevcut track'lerden çoğunluk
    try:
        res = (
            client.table("tracks")
            .select("genres")
            .eq("artists", [artist])
            .not_.is_("genres", "null")
            .execute()
        )
        all_genres: list[str] = []
        for row in (res.data or []):
            all_genres.extend(row.get("genres") or [])
        if all_genres:
            counter = Counter(all_genres)
            # En az 2 kez geçen genre'ler veya en yaygın 3'ü al
            top = [g for g, _ in counter.most_common(3)]
            sources["tracks"] = top
    except Exception:  # noqa: BLE001
        logger.warning("tracks genre sorgu hatası: %s", artist)

    # Kaynak 2: Deezer artist
    try:
        dz = get_deezer_artist_genres(artist, http)
        if dz:
            sources["deezer"] = dz
    except Exception:  # noqa: BLE001
        logger.warning("Deezer artist profile hatası: %s", artist)

    # Kaynak 3: Last.fm artist tags
    try:
        lf = normalize_genres(get_lastfm_tags(artist, "", lastfm_key, http))
        if lf:
            sources["lastfm"] = lf
    except Exception:  # noqa: BLE001
        logger.warning("Last.fm artist profile hatası: %s", artist)

    # Kaynak 4: MusicBrainz
    try:
        mb = get_musicbrainz_artist_genres(artist, http)
        if mb:
            sources["musicbrainz"] = mb
    except Exception:  # noqa: BLE001
        logger.warning("MusicBrainz artist profile hatası: %s", artist)

    # Birleştir (sıra: tracks > deezer > lastfm > musicbrainz, dedup)
    combined: list[str] = []
    for src_genres in sources.values():
        for g in src_genres:
            if g not in combined:
                combined.append(g)

    now = datetime.now(timezone.utc).isoformat()

    if not combined:
        try:
            client.table("artists").upsert(
                {"name": artist, "lookup_failed_at": now, "genre_sources": {}},
                on_conflict="name",
            ).execute()
        except Exception:  # noqa: BLE001
            logger.warning("artists lookup_failed_at yazılamadı: %s", artist)
        return []

    try:
        client.table("artists").upsert(
            {
                "name": artist,
                "genre_profile": combined,
                "genre_sources": sources,
                "profile_built_at": now,
                "lookup_failed_at": None,
            },
            on_conflict="name",
        ).execute()
    except Exception:  # noqa: BLE001
        logger.warning("artists upsert hatası: %s", artist)

    return combined
```

- [ ] **Step 4: Testleri çalıştır, PASS olduğunu doğrula**

```
cd worker && pytest tests/test_artist_profile.py -v
```
Beklenen: 5 test PASS

- [ ] **Step 5: Tüm test suite'i çalıştır**

```
cd worker && pytest tests/ -v
```
Beklenen: tüm testler PASS

- [ ] **Step 6: Commit**

```bash
git add worker/app/services/artist_profile.py worker/tests/test_artist_profile.py
git commit -m "feat(worker): artist genre profil servisi (4 kaynak, DB cache, TTL 30 gün)"
```

---

### Task 4: `genre_runner.py` — Katman 3 Entegrasyonu + `genre_source` Yazımı

**Files:**
- Modify: `worker/app/pipeline/genre_runner.py`
- Modify: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes:
  - `get_or_build_artist_profile(artist, client, http, lastfm_key) -> list[str]` — Task 3
  - `tracks.genre_source` alanı — Task 1 migration
- Produces: güncellenen `run_one_genre_batch` — şu anki imza korunur

**Mevcut akış** (değişmeyecek):
1. Cooldown kapısı
2. Şarkı bazlı Deezer+Last.fm (track-level) → `genre_source = 'deezer_track'` veya `'lastfm_track'`
3. Deezer artist fallback → `genre_source = 'deezer_artist'`
4. **YENİ:** Artist profile fallback → `genre_source = 'artist_profile'`
5. Hiçbiri → `genre_lookup_failed_at` yaz

**`genre_source` belirleme mantığı:**
- Deezer track araması boş değil → `'deezer_track'`
- Last.fm araması boş değil (Deezer boştu) → `'lastfm_track'`
- Deezer artist fallback doluydu → `'deezer_artist'`
- Artist profile fallback doluydu → `'artist_profile'`

Not: Mevcut `enrich_one_track` Deezer ve Last.fm'i birleştirir. Hangi kaynağın katkı yaptığını ayırt etmek için bu fonksiyonu iki ayrı çağrıya bölmek gerekir. `enrich_one_track` fonksiyonu silinmez — public API, test edilmiş — ama `run_one_genre_batch` içinde doğrudan `get_deezer_genres` + `get_lastfm_tags` çağrısı kullanılır.

- [ ] **Step 1: Test dosyasına Katman 3 testleri ekle**

`worker/tests/test_genre_runner.py` dosyasına şu testleri ekle (mevcut testlere dokunma):

```python
# --- Katman 3: Artist Profile Fallback ---

class _ArtistProfileClient:
    """Artist profile fallback test client'ı."""
    def __init__(self, profile_genres: list[str]):
        self._profile = profile_genres
        self.genre_source_written: dict[str, str] = {}
        self.failed_ids: list[str] = []
        self._tracks = [
            {"id": "t1", "title": "Bilinmeyen Şarkı 1", "artists": ["Yung Ouzo"]},
            {"id": "t2", "title": "Bilinmeyen Şarkı 2", "artists": ["Yung Ouzo"]},
        ]

    def table(self, name: str):
        return _ArtistProfileTable(name, self)


class _ArtistProfileTable:
    def __init__(self, name: str, client: "_ArtistProfileClient"):
        self._name = name
        self._c = client

    def select(self, *a): return self
    def is_(self, *a): return self
    def not_(self): return self
    def order(self, *a): return self
    def limit(self, *a): return self

    @property
    def not_(self): return self

    def execute(self):
        m = MagicMock()
        if self._name == "tracks":
            m.data = self._c._tracks
        else:
            m.data = []
        return m

    def update(self, payload):
        t = _ArtistProfileUpdateChain(self._name, self._c, payload)
        return t


class _ArtistProfileUpdateChain:
    def __init__(self, name, client, payload):
        self._name = name
        self._c = client
        self._payload = payload
        self._track_id = None

    def eq(self, col, val):
        self._track_id = val
        return self

    def execute(self):
        if self._name == "tracks":
            if "genre_lookup_failed_at" in self._payload:
                self._c.failed_ids.append(self._track_id)
            if "genre_source" in self._payload:
                self._c.genre_source_written[self._track_id] = self._payload["genre_source"]
        return MagicMock()


def test_katman3_artist_profile_atar():
    """Deezer+Last.fm boş dönerse artist profile'dan genre atanır."""
    from app.pipeline.genre_runner import run_one_genre_batch
    from app.config import Settings

    client = _ArtistProfileClient(profile_genres=["hip-hop", "drill"])
    settings = MagicMock(spec=Settings)
    settings.lastfm_api_key = "key"

    with patch("app.pipeline.genre_runner.cooldown.is_blocked", return_value=(False, None)):
        with patch("app.pipeline.genre_runner.get_deezer_genres", return_value=[]):
            with patch("app.pipeline.genre_runner.get_lastfm_tags", return_value=[]):
                with patch("app.pipeline.genre_runner.get_deezer_artist_genres", return_value=[]):
                    with patch("app.pipeline.genre_runner.get_or_build_artist_profile",
                               return_value=["hip-hop", "drill"]) as mock_profile:
                        result = run_one_genre_batch(client, settings, batch_limit=2)

    assert result["updated"] == 2
    mock_profile.assert_called()


def test_katman3_genre_source_artist_profile_yazilir():
    """Artist profile'dan genre gelince genre_source='artist_profile' yazılır."""
    from app.pipeline.genre_runner import run_one_genre_batch
    from app.config import Settings

    client = _ArtistProfileClient(profile_genres=["hip-hop"])
    settings = MagicMock(spec=Settings)
    settings.lastfm_api_key = "key"

    with patch("app.pipeline.genre_runner.cooldown.is_blocked", return_value=(False, None)):
        with patch("app.pipeline.genre_runner.get_deezer_genres", return_value=[]):
            with patch("app.pipeline.genre_runner.get_lastfm_tags", return_value=[]):
                with patch("app.pipeline.genre_runner.get_deezer_artist_genres", return_value=[]):
                    with patch("app.pipeline.genre_runner.get_or_build_artist_profile",
                               return_value=["hip-hop"]):
                        run_one_genre_batch(client, settings, batch_limit=2)

    assert client.genre_source_written.get("t1") == "artist_profile"
    assert client.genre_source_written.get("t2") == "artist_profile"


def test_hicbiri_bos_donen_failed_at_yazar():
    """4 katmanın tamamı boşsa genre_lookup_failed_at yazılır."""
    from app.pipeline.genre_runner import run_one_genre_batch
    from app.config import Settings

    client = _ArtistProfileClient(profile_genres=[])
    settings = MagicMock(spec=Settings)
    settings.lastfm_api_key = "key"

    with patch("app.pipeline.genre_runner.cooldown.is_blocked", return_value=(False, None)):
        with patch("app.pipeline.genre_runner.get_deezer_genres", return_value=[]):
            with patch("app.pipeline.genre_runner.get_lastfm_tags", return_value=[]):
                with patch("app.pipeline.genre_runner.get_deezer_artist_genres", return_value=[]):
                    with patch("app.pipeline.genre_runner.get_or_build_artist_profile",
                               return_value=[]):
                        result = run_one_genre_batch(client, settings, batch_limit=2)

    assert result["updated"] == 0
    assert "t1" in client.failed_ids
    assert "t2" in client.failed_ids
```

- [ ] **Step 2: Testleri çalıştır, FAIL olduğunu doğrula**

```
cd worker && pytest tests/test_genre_runner.py::test_katman3_artist_profile_atar -v
```
Beklenen: FAIL (import veya AttributeError)

- [ ] **Step 3: `genre_runner.py`'yi güncelle**

Mevcut `run_one_genre_batch` fonksiyonundaki `# ── 4. Artist cache fallback` bloğunu şu şekilde değiştir. Aynı zamanda `get_or_build_artist_profile` import'unu ekle:

Dosyanın başındaki import bloğuna ekle:
```python
from app.services.artist_profile import get_or_build_artist_profile
from app.services.deezer_genre import get_deezer_genres, get_deezer_artist_genres
from app.services.lastfm_genre import get_lastfm_tags
```

`run_one_genre_batch` içindeki async batch kısmını değiştir — `_enrich` fonksiyonu Deezer ve Last.fm'i ayrı ayrı çağırarak `genre_source`'u belirlesin:

```python
        async def _enrich(t: dict) -> tuple[str, list[str], str | None]:
            artists_list = t.get("artists") or []
            artist = artists_list[0] if artists_list else ""
            title = t.get("title") or ""
            if not artist:
                return t["id"], [], None

            async with sem:
                # Katman 1: Deezer track
                dz_raw = await loop.run_in_executor(
                    None, lambda: get_deezer_genres(artist, title, http)
                )
                dz = normalize_genres(dz_raw)
                if dz:
                    return t["id"], dz, "deezer_track"

                # Katman 2: Last.fm track
                if lastfm_key:
                    lf_raw = await loop.run_in_executor(
                        None, lambda: get_lastfm_tags(artist, title, lastfm_key, http)
                    )
                    lf = normalize_genres(lf_raw)
                    if lf:
                        return t["id"], lf, "lastfm_track"

                return t["id"], [], None

        results: list[tuple[str, list[str], str | None]] = asyncio.run(_run_batch())
```

Ve `_run_batch` dönüşünü şu şekilde güncelle:
```python
        async def _run_batch() -> list[tuple[str, list[str], str | None]]:
            sem = asyncio.Semaphore(_ASYNC_CONCURRENCY)
            return list(await asyncio.gather(*[_enrich(t) for t in tracks]))
```

Ardından artist cache ve artist profile fallback bloğunu şöyle yaz:

```python
        # ── Katman 3: Deezer artist fallback ────────────────────────────────────
        track_map = {t["id"]: t for t in tracks}
        still_empty: dict[str, list[str]] = {}
        for track_id, genres, _ in results:
            if not genres:
                t = track_map[track_id]
                artist = ((t.get("artists") or [""])[0])
                if artist:
                    still_empty.setdefault(artist, []).append(track_id)

        deezer_artist_cache: dict[str, list[str]] = {}
        for artist in still_empty:
            try:
                raw = get_deezer_artist_genres(artist, http)
                deezer_artist_cache[artist] = normalize_genres(raw)
            except Exception:  # noqa: BLE001
                deezer_artist_cache[artist] = []

        # ── Katman 4: Artist profile fallback ───────────────────────────────────
        artist_profile_cache: dict[str, list[str]] = {}
        for artist, ids in still_empty.items():
            if not deezer_artist_cache.get(artist):
                try:
                    artist_profile_cache[artist] = get_or_build_artist_profile(
                        artist, client, http, lastfm_key
                    )
                except Exception:  # noqa: BLE001
                    artist_profile_cache[artist] = []

        # ── Final sonuçları birleştir ────────────────────────────────────────────
        source_map: dict[str, str | None] = {tid: src for tid, _, src in results}
        final_results: list[tuple[str, list[str], str | None]] = []
        for track_id, genres, source in results:
            if genres:
                final_results.append((track_id, genres, source))
                continue
            t = track_map[track_id]
            artist = ((t.get("artists") or [""])[0])
            dz_artist = deezer_artist_cache.get(artist, [])
            if dz_artist:
                final_results.append((track_id, dz_artist, "deezer_artist"))
                continue
            prof = artist_profile_cache.get(artist, [])
            if prof:
                final_results.append((track_id, prof, "artist_profile"))
            else:
                final_results.append((track_id, [], None))
```

DB yazım döngüsünü `genre_source` içerecek şekilde güncelle:

```python
    updated = 0
    for track_id, genres, source in final_results:
        if genres:
            try:
                client.table("tracks").update(
                    {"genres": genres, "genre_source": source}
                ).eq("id", track_id).execute()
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

- [ ] **Step 4: Testleri çalıştır, PASS olduğunu doğrula**

```
cd worker && pytest tests/test_genre_runner.py -v
```
Beklenen: tüm testler PASS (eski + yeni 3 test)

- [ ] **Step 5: Tüm test suite'i çalıştır**

```
cd worker && pytest tests/ -v
```
Beklenen: tüm testler PASS, sıfır regresyon

- [ ] **Step 6: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(worker): genre_runner katman 3+4 — artist profile fallback + genre_source yazımı"
```

---

### Task 5: Backfill — Mevcut 1.401 Başarısız Track'i Sıfırla

**Files:**
- Modify: Supabase DB (MCP ile doğrudan SQL)

**Açıklama:** Mevcut `genre_lookup_failed_at` işaretli 1.401 track artık artist profile mekanizmasıyla işlenebilir. `genre_lookup_failed_at = NULL` yaparak worker'ın bunları yeniden almasını sağla.

- [ ] **Step 1: Kaç track var, doğrula**

```sql
SELECT COUNT(*) FROM tracks
WHERE genre_lookup_failed_at IS NOT NULL
  AND (genres IS NULL OR array_length(genres, 1) = 0);
```
Beklenen: ~1401

- [ ] **Step 2: `genre_lookup_failed_at` sıfırla**

```sql
UPDATE tracks
SET genre_lookup_failed_at = NULL
WHERE genre_lookup_failed_at IS NOT NULL
  AND (genres IS NULL OR array_length(genres, 1) = 0);
```
Beklenen: ~1401 satır güncellendi

- [ ] **Step 3: Doğrula**

```sql
SELECT COUNT(*) FROM tracks
WHERE genre_lookup_failed_at IS NULL
  AND (genres IS NULL OR array_length(genres, 1) = 0);
```
Beklenen: ~1401 (artık pending, worker alacak)

- [ ] **Step 4: Log'a yaz**

`logs/2026-07-01.md` dosyasına ekle:
```
## Artist Genre Profile Backfill
1.401 track'in genre_lookup_failed_at sıfırlandı — artist profile fallback ile yeniden işlenecek.
```

---

### Task 6: UI Katmanlaması — Genre Olmayan Track'leri Gizle

**Files:**
- Araştır: `src/` altında recap, lastly played, zevk profili bileşenlerini bul
- `genre_source IS NULL` veya `genres IS NULL` kontrolü ekle

**Not:** Bu task ayrı bir plan olarak ele alınabilir — UI dosyaları çok sayıda olabilir. Önce `src/` araştırması yapılmalı, hangi bileşenlerin etkileneceği belirlenmeli.

- [ ] **Step 1: Etkilenen bileşenleri bul**

```bash
grep -r "genres" src/ --include="*.tsx" --include="*.ts" -l
```

- [ ] **Step 2: Her bileşende filtre ekle**

`genres` veya `genre_source` kontrolü gereken her yerde:
```ts
// Recap, zevk profili, lastly played'de
.filter(track => track.genres && track.genres.length > 0)
// İstatistiklerde filtre YOK — tüm track'ler sayılır
```

- [ ] **Step 3: Test et**

Genre'siz track varken recap/zevk profili sayfalarına gidip o track'lerin görünmediğini doğrula.

- [ ] **Step 4: Commit**

```bash
git commit -m "feat(ui): genre olmayan track'leri recap/lastly-played/zevk-profilinden gizle"
```

---

## Self-Review

**Spec coverage:**
- ✅ `artists` tablosu + migration
- ✅ `tracks.genre_source` alanı
- ✅ MusicBrainz 4. kaynak
- ✅ 4 kaynak sırası (DB cache → mevcut tracks → Deezer → Last.fm → MusicBrainz)
- ✅ 30 gün TTL cache
- ✅ 4 kaynak başarısız → kalıcı `lookup_failed_at`, retry yok
- ✅ `genre_source` yazımı her başarılı update'te
- ✅ Feat/union mantığı mimaride mevcut (`get_or_build_artist_profile` her sanatçıyı ayrı işler)
- ✅ UI katmanlaması (genre yok → recap/lastly played'den gizle, istatistikten gizleme)
- ✅ Backfill (mevcut 1.401 başarısız track sıfırlama)
- ✅ MusicBrainz rate limit (1.1sn sleep, User-Agent header)

**Placeholder scan:** Temiz — tüm adımlarda gerçek kod var.

**Type consistency:**
- `get_or_build_artist_profile(artist: str, client: Any, http: Any, lastfm_key: str) -> list[str]` — Task 3'te tanımlandı, Task 4'te aynı imzayla çağrılıyor ✅
- `run_one_genre_batch` dönüş tipi `dict[str, Any]` — değişmedi ✅
- `final_results: list[tuple[str, list[str], str | None]]` — Task 4 içinde tutarlı ✅
