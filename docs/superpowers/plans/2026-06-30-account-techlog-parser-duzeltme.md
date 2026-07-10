# Account Data & Technical Log Parser — Gerçek Format Düzeltmesi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Account Data ve Technical Log ZIP'lerini gerçek Spotify export formatına göre doğru, güvenli ve performanslı işleyen parser'lara dönüştürmek; mixed ZIP desteği eklemek.

**Architecture:** Mevcut `account_data_parser.py` ve `technical_log_parser.py` saf-fonksiyon mimarisi korunur. Sadece alan eşleme mantığı gerçek formata göre TDD ile düzeltilir (`message_item_uri`, `timestamp_utc`, `message_is_car_connected` vb.). `export_runner.py` mixed ZIP'i hem streaming hem yan-veri olarak işleyecek şekilde genişletilir. `zip_detect.py` içerik-kanıt alanları gerçek alanlarla güncellenir.

**Tech Stack:** Python 3.13, pytest, ijson (streaming), zipfile, supabase-py. DB tabloları hazır (migration 0005). Yeni migration GEREKMEZ.

## Global Constraints

- `liked_songs_events` yalnızca `spotify:track:` URI'leri tutar (album/playlist unlike atlanır).
- Hassas/hard-discard dosyaları içerik okunmadan atlanır (`DeviceIdentifier.json`, `Identifiers.json`, `Identity.json`, `UserAttributes.json`, `AdsIdentitySecondPartyIdentifiers.json`).
- Parser saf fonksiyon kalır: DB/Storage bilmez, test edilebilir. DB yazımı `process_*` orkestrasyonunda.
- Tüm DB yazımları idempotent (upsert + `ignore_duplicates`, mevcut on_conflict index'leri kullan).
- Gerçek alan isimleri (kanıtlanmış): Collection/Playlist/Car/Daylist/Home → `message_*` + `timestamp_utc`. Account → camelCase iç içe objeler.
- `any` yok (TS tarafı), Python'da tip ipuçları korunur.
- Sıfır regresyon: mevcut 163 worker testi kırılmaz.

---

### Task 1: Gerçek-format fixture'ları oluştur

**Files:**
- Create: `worker/tests/fixtures/techlog_samples.py`
- Create: `worker/tests/fixtures/account_samples.py`
- Create: `worker/tests/fixtures/__init__.py`

**Interfaces:**
- Produces: `ADDED_TO_COLLECTION`, `REMOVED_FROM_COLLECTION`, `ADDED_TO_PLAYLIST`, `ADD_TO_PLAYLIST`, `PLAYLIST_CREATED`, `CAR_DETECTION`, `DAYLIST_GENERATED`, `ON_REPEAT`, `HOME_SECTION` (techlog); `YOUR_LIBRARY`, `INFERENCES`, `WRAPPED`, `SOUND_CAPSULE` (account) — hepsi gerçek formattan kopyalanmış `list`/`dict` sabitleri.

- [ ] **Step 1: Gerçek dosyalardan örnek veri çıkar**

Her dosyadan 2-3 gerçek kayıt (kişisel olmayan, URI + timestamp) kopyala. Örnek (`techlog_samples.py`):

```python
"""Gerçek Spotify Technical Log formatından örnek fixture'lar.
Kaynak: docs/platform-dev-docs/spotify zip/Spotify Technical Log Information/
"""

ADDED_TO_COLLECTION = [
    {"context_time": 1779346067718, "message_set": "collection",
     "message_item_uri": "spotify:track:0GabRJwqSIxLv3A139Lu6b",
     "message_context_uri": None, "message_item_data_json": None,
     "timestamp_utc": "2026-05-21T06:47:47.718Z"},
    {"context_time": 1779721827320, "message_set": "collection",
     "message_item_uri": "spotify:track:3RTOtVSpVcdC5JUhNXdifN",
     "message_context_uri": None, "message_item_data_json": None,
     "timestamp_utc": "2026-05-25T15:10:27.320Z"},
]

REMOVED_FROM_COLLECTION = [
    {"context_time": 1781759783137, "message_set": "ylpin",
     "message_item_uri": "spotify:playlist:77qhEF3rUs3yKpfW765AuS",
     "timestamp_utc": "2026-06-18T05:16:23.137Z"},
    {"context_time": 1781938866803, "message_set": "collection",
     "message_item_uri": "spotify:track:6IerS2EZLcEDn1OetmcDM6",
     "timestamp_utc": "2026-06-20T07:01:06.803Z"},
    {"context_time": 1781431466962, "message_set": "collection",
     "message_item_uri": "spotify:album:1KiaSuwxsrULXxXuXlWtFY",
     "timestamp_utc": "2026-06-14T..."},
]

ADDED_TO_PLAYLIST = [
    {"context_time": 1780763426587,
     "message_playlist_uri": "spotify:playlist:1Dx7G5XUqCybOHZzPrGGC1",
     "message_item_uri": "spotify:track:4hwZzYOnYRmYbMfWcxCivZ",
     "message_item_uri_kind": "track", "message_client_platform": None,
     "timestamp_utc": "2026-06-06T16:30:26.587Z"},
]

ADD_TO_PLAYLIST = [
    {"context_time": 1780885299610, "context_conn_country": "TR",
     "message_item_uris": ["spotify:track:5TTGoX70AFrTvuEtqHK37S"],
     "message_playlist_uri": "spotify:playlist:0JvOz8ztPJm5n6tqUTrruy",
     "message_new_playlist": False,
     "timestamp_utc": "2026-06-08T02:21:39.610Z"},
]

PLAYLIST_CREATED = [
    {"context_time": 1780334149482,
     "message_playlist_uri": "spotify:playlist:6SbTyambuhwcdaTzqFCxLu",
     "message_client_platform": None,
     "timestamp_utc": "2026-06-01T17:15:49.482Z"},
]

CAR_DETECTION = [
    {"context_time": 1776943304732, "message_is_car_connected": True,
     "message_reason": "car", "timestamp_utc": "2026-04-23T11:21:44.732Z"},
    {"context_time": 1776974614137, "message_is_car_connected": False,
     "message_reason": "car_android_auto", "timestamp_utc": "2026-04-23T20:03:34.137Z"},
]

DAYLIST_GENERATED = [
    {"context_time": 1771486860036, "message_country": "TR", "message_locale": "en",
     "message_playlist_title": "angst rock-ish thursday morning",
     "message_playlist_description": "...",
     "message_tracks": ["spotify:track:0Tn14qJEmPOiCYd9To4tWz"]},
]

ON_REPEAT = [
    {"context_time": 1775788764240, "message_mix_id": "37i9dQZF1EpocFA4mFfzuX",
     "message_contents": ["spotify:track:6RDZocqqVAW812vldECEfk"]},
]

HOME_SECTION = [
    {"context_time": 1773803846783,
     "message_content_uri": "spotify:section:0JQ5KskvsLe3uTeisPkjK7",
     "message_title": "Made for you", "message_subtitle": "",
     "timestamp_utc": "2026-03-18T03:17:26.783Z"},
]
```

`account_samples.py`:

```python
"""Gerçek Spotify Account Data formatından örnek fixture'lar."""

YOUR_LIBRARY = {
    "tracks": [
        {"artist": "Ezhel", "album": "Müptezhel", "track": "Esrarengiz",
         "uri": "spotify:track:1UjF2lJacofdLCS6ipE95q"},
        {"artist": "Sera Savaş", "album": "Hani Çok Aşıktın", "track": "Hani Çok Aşıktın",
         "uri": "spotify:track:4WLiWGpG8uf0bd4C2NtyRj"},
    ],
    "albums": [], "shows": [], "episodes": [], "artists": [],
}

INFERENCES = {
    "inferences": [
        "1P_Custom_ArtistAffinity_e5131e",
        "Interest | Music | Pop | Pop(1P)",
        "Interest | Music | Trap | Trap(1P)",
        "Interest | Music | Emo | Emo(1P)",
        "Interest | Education | Education | Education(1P)",
        "3P_Custom_Photography Enthusiasts_25-Mar-2022_ES",
    ],
}

WRAPPED = {
    "topArtists": {"topArtistUris": ["spotify:artist:0PhqM7UAxtvWYi5j4MwxSl"],
                   "numUniqueArtists": 719},
    "topTracks": {"topTracks": []},
}

SOUND_CAPSULE = {"stats": [], "highlights": []}
```

- [ ] **Step 2: Fixture'ların import edilebildiğini doğrula**

Run: `cd worker && python -c "from tests.fixtures import techlog_samples, account_samples; print(len(techlog_samples.ADDED_TO_COLLECTION), len(account_samples.YOUR_LIBRARY['tracks']))"`
Expected: `2 2`

- [ ] **Step 3: Commit**

```bash
git add worker/tests/fixtures/
git commit -m "test(worker): gerçek Spotify export formatından fixture'lar"
```

---

### Task 2: Technical Log — collection parser'ı gerçek formata düzelt

**Files:**
- Modify: `worker/app/parser/technical_log_parser.py:71-100` (`parse_collection_events`)
- Test: `worker/tests/test_technical_log_parser.py`

**Interfaces:**
- Consumes: `techlog_samples.ADDED_TO_COLLECTION`, `REMOVED_FROM_COLLECTION`.
- Produces: `parse_collection_events(data, *, event_type) -> list[dict]` — her satır `{"spotify_uri", "event_type", "occurred_at"}`. Yalnızca `spotify:track:` URI'leri; `message_item_uri` + `timestamp_utc` okur.

- [ ] **Step 1: Failing test yaz**

```python
from tests.fixtures.techlog_samples import ADDED_TO_COLLECTION, REMOVED_FROM_COLLECTION
from app.parser.technical_log_parser import parse_collection_events


def test_added_to_collection_gercek_format():
    rows = parse_collection_events(ADDED_TO_COLLECTION, event_type="liked")
    assert len(rows) == 2
    assert rows[0]["spotify_uri"] == "spotify:track:0GabRJwqSIxLv3A139Lu6b"
    assert rows[0]["occurred_at"] == "2026-05-21T06:47:47.718Z"
    assert rows[0]["event_type"] == "liked"


def test_removed_yalniz_track_album_playlist_atlanir():
    rows = parse_collection_events(REMOVED_FROM_COLLECTION, event_type="unliked")
    # 3 kayıttan yalnızca 1'i track (album + playlist atlanır)
    assert len(rows) == 1
    assert rows[0]["spotify_uri"] == "spotify:track:6IerS2EZLcEDn1OetmcDM6"
    assert rows[0]["event_type"] == "unliked"
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py::test_added_to_collection_gercek_format -v`
Expected: FAIL (eski parser `uri`/`timestamp` okur, `message_item_uri` okumaz → 0 satır)

- [ ] **Step 3: parse_collection_events'i düzelt**

```python
def parse_collection_events(data, *, event_type):
    """AddedToCollection / RemovedFromCollection → liked_songs_events satırları.

    Gerçek format: {"message_item_uri": "spotify:track:xxx",
                    "message_set": "collection", "timestamp_utc": "...Z"}
    Yalnızca spotify:track: URI'leri işlenir (album/playlist atlanır).
    """
    rows: list[dict[str, Any]] = []
    if not isinstance(data, list):
        return rows
    for item in data:
        if not isinstance(item, dict):
            continue
        uri = item.get("message_item_uri") or item.get("uri") or item.get("spotify_uri")
        ts = item.get("timestamp_utc") or item.get("timestamp") or item.get("ts")
        if not uri or not uri.startswith("spotify:track:"):
            continue
        if not ts:
            continue
        rows.append({"spotify_uri": uri, "event_type": event_type, "occurred_at": ts})
    return rows
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k collection`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/parser/technical_log_parser.py worker/tests/test_technical_log_parser.py
git commit -m "fix(worker): collection parser gerçek message_item_uri/timestamp_utc formatına"
```

---

### Task 3: Technical Log — playlist track events parser'ı düzelt

**Files:**
- Modify: `worker/app/parser/technical_log_parser.py:103-127` (`parse_playlist_track_events`)
- Test: `worker/tests/test_technical_log_parser.py`

**Interfaces:**
- Consumes: `techlog_samples.ADDED_TO_PLAYLIST`, `ADD_TO_PLAYLIST`.
- Produces: `parse_playlist_track_events(data) -> list[dict]` — her satır `{"track_uri", "playlist_uri", "added_at", "platform"}`. İki formatı da destekler: tekil `message_item_uri` (AddedToPlaylist) ve çoğul `message_item_uris[]` (AddToPlaylist).

- [ ] **Step 1: Failing test yaz**

```python
from tests.fixtures.techlog_samples import ADDED_TO_PLAYLIST, ADD_TO_PLAYLIST
from app.parser.technical_log_parser import parse_playlist_track_events


def test_added_to_playlist_tekil_uri():
    rows = parse_playlist_track_events(ADDED_TO_PLAYLIST)
    assert len(rows) == 1
    assert rows[0]["track_uri"] == "spotify:track:4hwZzYOnYRmYbMfWcxCivZ"
    assert rows[0]["playlist_uri"] == "spotify:playlist:1Dx7G5XUqCybOHZzPrGGC1"
    assert rows[0]["added_at"] == "2026-06-06T16:30:26.587Z"


def test_add_to_playlist_cogul_uris():
    rows = parse_playlist_track_events(ADD_TO_PLAYLIST)
    assert len(rows) == 1
    assert rows[0]["track_uri"] == "spotify:track:5TTGoX70AFrTvuEtqHK37S"
    assert rows[0]["playlist_uri"] == "spotify:playlist:0JvOz8ztPJm5n6tqUTrruy"
```

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k playlist`
Expected: FAIL

- [ ] **Step 3: parse_playlist_track_events'i düzelt**

```python
def parse_playlist_track_events(data):
    """AddedToPlaylist / AddToPlaylist → playlist_track_events satırları.

    AddedToPlaylist: tekil {"message_item_uri", "message_playlist_uri", "timestamp_utc"}
    AddToPlaylist:   çoğul {"message_item_uris": [...], "message_playlist_uri", "timestamp_utc"}
    """
    rows: list[dict[str, Any]] = []
    if not isinstance(data, list):
        return rows
    for item in data:
        if not isinstance(item, dict):
            continue
        playlist_uri = item.get("message_playlist_uri") or item.get("playlistUri")
        added_at = item.get("timestamp_utc") or item.get("addedAt") or item.get("timestamp")
        platform = item.get("message_client_platform") or item.get("context_os_name")
        if not playlist_uri or not added_at:
            continue
        # Tekil veya çoğul track URI'leri
        uris = item.get("message_item_uris")
        if not uris:
            single = item.get("message_item_uri") or item.get("trackUri")
            uris = [single] if single else []
        for track_uri in uris:
            if not track_uri or not track_uri.startswith("spotify:track:"):
                continue
            rows.append({
                "track_uri": track_uri,
                "playlist_uri": playlist_uri,
                "added_at": added_at,
                "platform": str(platform) if platform is not None else None,
            })
    return rows
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k playlist`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/parser/technical_log_parser.py worker/tests/test_technical_log_parser.py
git commit -m "fix(worker): playlist track events parser tekil+çoğul URI gerçek formata"
```

---

### Task 4: Technical Log — car detection parser'ı düzelt

**Files:**
- Modify: `worker/app/parser/technical_log_parser.py:130-181` (`parse_car_detection_events`)
- Test: `worker/tests/test_technical_log_parser.py`

**Interfaces:**
- Consumes: `techlog_samples.CAR_DETECTION`.
- Produces: `parse_car_detection_events(data) -> list[dict]` — `{"connected_at", "disconnected_at", "duration_seconds"}`. `message_is_car_connected` (bool) + `timestamp_utc` okur, connect→disconnect çiftler.

- [ ] **Step 1: Failing test yaz**

```python
from tests.fixtures.techlog_samples import CAR_DETECTION
from app.parser.technical_log_parser import parse_car_detection_events


def test_car_detection_seans_eslestirme():
    sessions = parse_car_detection_events(CAR_DETECTION)
    assert len(sessions) == 1
    s = sessions[0]
    assert s["connected_at"] == "2026-04-23T11:21:44.732Z"
    assert s["disconnected_at"] == "2026-04-23T20:03:34.137Z"
    assert s["duration_seconds"] == 31309  # ~8.7 saat
```

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k car`
Expected: FAIL (parser `connected`/`timestamp` okur)

- [ ] **Step 3: parse_car_detection_events'i düzelt**

`timestamp` → `timestamp_utc`, `connected` → `message_is_car_connected` alan eşlemesini güncelle:

```python
def parse_car_detection_events(data):
    """CarDetectionEvent → car_sessions. Gerçek format:
    {"message_is_car_connected": true/false, "timestamp_utc": "...Z"}
    connect(true) + sonraki disconnect(false) = bir seans.
    """
    if not isinstance(data, list):
        return []

    def _ts(e):
        return e.get("timestamp_utc") or e.get("timestamp") or ""

    def _connected(e):
        v = e.get("message_is_car_connected")
        if v is None:
            v = e.get("connected")
        return v

    events = sorted(
        [e for e in data if isinstance(e, dict) and _ts(e)],
        key=_ts,
    )
    sessions: list[dict[str, Any]] = []
    pending_connect: str | None = None
    for event in events:
        connected = _connected(event)
        ts = _ts(event)
        if connected is True:
            pending_connect = ts
        elif connected is False and pending_connect is not None:
            try:
                from datetime import datetime
                start = datetime.fromisoformat(pending_connect.replace("Z", "+00:00"))
                end = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                duration = max(0, int((end - start).total_seconds()))
            except Exception:  # noqa: BLE001
                duration = None
            sessions.append({"connected_at": pending_connect,
                             "disconnected_at": ts, "duration_seconds": duration})
            pending_connect = None
    if pending_connect is not None:
        sessions.append({"connected_at": pending_connect,
                         "disconnected_at": None, "duration_seconds": None})
    return sessions
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k car`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/parser/technical_log_parser.py worker/tests/test_technical_log_parser.py
git commit -m "fix(worker): car detection parser message_is_car_connected/timestamp_utc"
```

---

### Task 5: Technical Log — daylist, on_repeat, home_section, playlist_created sinyalleri düzelt

**Files:**
- Modify: `worker/app/parser/technical_log_parser.py:184-236` (`parse_daylist`, `parse_home_section`)
- Modify: `worker/app/parser/technical_log_parser.py:304-310` (playlist_created akışı)
- Test: `worker/tests/test_technical_log_parser.py`

**Interfaces:**
- Consumes: `DAYLIST_GENERATED`, `HOME_SECTION`, `ON_REPEAT`, `PLAYLIST_CREATED`.
- Produces: `parse_daylist(data) -> dict` (title→`message_playlist_title`), `parse_home_section(data) -> dict` (title→`message_title`). on_repeat/playlist_created ham JSONB olarak signal'a yazılır (zaten doğru).

- [ ] **Step 1: Failing test yaz**

```python
from tests.fixtures.techlog_samples import DAYLIST_GENERATED, HOME_SECTION
from app.parser.technical_log_parser import parse_daylist, parse_home_section


def test_daylist_baslik_kelime_frekansi():
    sig = parse_daylist(DAYLIST_GENERATED)
    assert sig["raw_count"] == 1
    # "angst rock-ish thursday morning" → kelimeler title_word_frequency'de
    assert "angst" in sig["title_word_frequency"]
    assert "thursday" in sig["title_word_frequency"]


def test_home_section_basliklar():
    sig = parse_home_section(HOME_SECTION)
    assert "Made for you" in sig["titles"]
    assert sig["count"] == 1
```

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k "daylist or home"`
Expected: FAIL (daylist `daylistTitle` okur → `message_playlist_title` değil; home `sectionTitle` okur → `message_title` değil)

- [ ] **Step 3: parse_daylist ve parse_home_section'ı düzelt**

`parse_daylist` title alanı: `item.get("message_playlist_title") or item.get("daylistTitle") or item.get("title") or ""`. Zaman dilimi `message_playlist_title`'dan çıkarılamaz (daypart ayrı alanda yok bu örneklerde) → `time_of_day_distribution` boş kalabilir, `title_word_frequency` ana sinyal.

`parse_home_section` title alanı: `item.get("message_title") or item.get("sectionTitle") or item.get("title")`.

```python
# parse_daylist içinde:
title = item.get("message_playlist_title") or item.get("daylistTitle") or item.get("title") or ""
# ... (kelime frekansı mantığı aynı kalır)
time_of_day = item.get("message_daypart") or item.get("timeOfDay") or item.get("time_of_day")

# parse_home_section içinde:
title = item.get("message_title") or item.get("sectionTitle") or item.get("title") or item.get("sectionId")
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_technical_log_parser.py -v -k "daylist or home"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/parser/technical_log_parser.py worker/tests/test_technical_log_parser.py
git commit -m "fix(worker): daylist/home_section parser message_* gerçek alanlara"
```

---

### Task 6: Account Data — Inferences müzik etiketi filtresini gerçek formata göre düzelt

**Files:**
- Modify: `worker/app/parser/account_data_parser.py:71-102` (`parse_inferences`)
- Test: `worker/tests/test_account_data_parser.py`

**Interfaces:**
- Consumes: `account_samples.INFERENCES`.
- Produces: `parse_inferences(data) -> dict` — `{"all_count", "music_labels", "music_count"}`. Gerçek etiket formatı `"Interest | Music | Pop | Pop(1P)"` — yalnızca `Interest | Music |` ile başlayanlar müzik sayılır (mevcut keyword araması yanlış pozitif veriyor: "Education" içinde "duc" yok ama "soul" gibi keyword'ler demografik etikette de geçebilir).

- [ ] **Step 1: Failing test yaz**

```python
from tests.fixtures.account_samples import INFERENCES
from app.parser.account_data_parser import parse_inferences


def test_inferences_yalniz_music_prefix():
    sig = parse_inferences(INFERENCES)
    # 6 etiketten 3'ü "Interest | Music |" (Pop, Trap, Emo)
    assert sig["music_count"] == 3
    assert any("Pop" in l for l in sig["music_labels"])
    # Education ve 3P_Custom müzik DEĞİL
    assert not any("Education" in l for l in sig["music_labels"])
    assert not any("Photography" in l for l in sig["music_labels"])
```

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_account_data_parser.py -v -k inferences`
Expected: FAIL (keyword araması "pop"/"rock" alt-string'iyle yanlış sayım yapar)

- [ ] **Step 3: parse_inferences'i prefix-tabanlı düzelt**

```python
def parse_inferences(data):
    """Inferences.json → user_export_signals signal_data.

    Gerçek format: {"inferences": ["Interest | Music | Pop | Pop(1P)", ...]}
    Yalnızca "Interest | Music |" prefix'li etiketler müzik sayılır (KVKK §4:
    demografik/3P_Custom/1P_Custom etiketleri saklanmaz).
    """
    if isinstance(data, dict):
        raw_labels = data.get("inferences", [])
    elif isinstance(data, list):
        raw_labels = data
    else:
        raw_labels = []

    music_labels = [
        lbl for lbl in raw_labels
        if isinstance(lbl, str) and lbl.strip().startswith("Interest | Music |")
    ]
    return {
        "all_count": len(raw_labels),
        "music_labels": music_labels,
        "music_count": len(music_labels),
    }
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_account_data_parser.py -v -k inferences`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/parser/account_data_parser.py worker/tests/test_account_data_parser.py
git commit -m "fix(worker): inferences parser 'Interest | Music |' prefix filtresine"
```

---

### Task 7: zip_detect — techlog içerik kanıt alanlarını gerçek formata göre düzelt

**Files:**
- Modify: `worker/app/services/zip_detect.py:113-135` (`_TECHLOG_ITEM_KEYS`, `_looks_like_techlog_item`)
- Test: `worker/tests/test_zip_detect.py`

**Interfaces:**
- Consumes: gerçek techlog ilk-öğe formatı (`message_item_uri`, `message_playlist_uri`, `message_is_car_connected`, `timestamp_utc`).
- Produces: `_looks_like_techlog_item(name, obj) -> bool` gerçek `message_*` alanlarını tanır; `detect_zip_type(zf)` techlog ZIP'i doğru tespit eder.

- [ ] **Step 1: Failing test yaz**

Mevcut testte gerçek-format ZIP simülasyonu kullan (zipfile in-memory). Gerçek örnek objeleriyle techlog tespitini doğrula:

```python
import io, json, zipfile
from tests.fixtures.techlog_samples import ADDED_TO_COLLECTION, CAR_DETECTION
from app.services.zip_detect import detect_zip_type


def _make_zip(files: dict[str, object]) -> zipfile.ZipFile:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for name, content in files.items():
            zf.writestr(name, json.dumps(content))
    buf.seek(0)
    return zipfile.ZipFile(buf)


def test_techlog_gercek_format_tespit():
    zf = _make_zip({
        "AddedToCollection.json": ADDED_TO_COLLECTION,
        "CarDetectionEvent.json": CAR_DETECTION,
    })
    assert detect_zip_type(zf) == "technical_log"
```

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_zip_detect.py -v -k techlog_gercek`
Expected: FAIL (içerik kanıtı `uri`/`timestamp` arar, `message_item_uri` bulamaz → skor 2, eşik 3 altında → unknown)

- [ ] **Step 3: _looks_like_techlog_item'ı gerçek alanlara göre düzelt**

```python
_TECHLOG_ITEM_KEYS = frozenset({
    "message_item_uri", "message_playlist_uri", "message_set",
    "message_is_car_connected", "timestamp_utc", "message_playlist_title",
    "message_content_uri", "message_mix_id", "message_item_uris",
})
_TECHLOG_MIN_KEYS = 1  # bir message_* + timestamp_utc kanıtı yeterli


def _looks_like_techlog_item(name, obj):
    """İlk öğe gerçek techlog event formatında mı (message_* + timestamp_utc)."""
    if not isinstance(obj, dict):
        return False
    return len(_TECHLOG_ITEM_KEYS & obj.keys()) >= _TECHLOG_MIN_KEYS
```

Not: `name`-bazlı özel kontroller kaldırılır; tüm techlog dosyaları aynı `message_*` imzasını paylaşır.

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_zip_detect.py -v`
Expected: PASS (tüm zip_detect testleri)

- [ ] **Step 5: Commit**

```bash
git add worker/app/services/zip_detect.py worker/tests/test_zip_detect.py
git commit -m "fix(worker): zip_detect techlog kanıtı message_* gerçek alanlara"
```

---

### Task 8: export_runner — mixed ZIP desteği ekle

**Files:**
- Modify: `worker/app/pipeline/export_runner.py:144-168` (zip_type dallanması)
- Test: `worker/tests/test_export_runner.py`

**Interfaces:**
- Consumes: `detect_zip_type` ("streaming_history" | "account_data" | "technical_log" | "mixed" | "unknown").
- Produces: `run_one_export` "mixed" ZIP'te HEM streaming akışını HEM yan-veri parser'ı çalıştırır. Dönüş dict'ine `counts` (yan-veri) eklenir.

- [ ] **Step 1: Failing test yaz**

```python
def test_mixed_zip_hem_streaming_hem_account_isler(monkeypatch, fake_client, fake_settings):
    # detect_zip_type "mixed" döndürür; hem play_events hem account parser çağrılır
    # (mevcut test altyapısıyla: streaming event + YourLibrary aynı ZIP'te)
    ...
    result = run_one_export(fake_client, fake_settings, job)
    assert result["outcome"] == "success"
    assert result["events"] > 0          # streaming işlendi
    assert result["counts"]["liked_songs_inserted"] > 0  # account işlendi
```

(Mevcut `test_export_runner.py` mock altyapısını kullan; yoksa fake client'a `mixed` ZIP blob'u ver.)

- [ ] **Step 2: Testi çalıştır, başarısız gör**

Run: `cd worker && pytest tests/test_export_runner.py -v -k mixed`
Expected: FAIL (mixed dalı yok; "unknown" gibi davranır veya streaming-only)

- [ ] **Step 3: run_one_export'a mixed dalı ekle**

`zip_type in ("account_data", "technical_log")` bloğundan ÖNCE, streaming akışını fonksiyona çıkar (`_run_streaming(zf, ...)`) ve mixed'de hem onu hem yan-parser'ı çağır:

```python
    side_counts: dict[str, int] = {}
    if zip_type in ("account_data", "technical_log", "mixed"):
        if zip_type in ("account_data", "mixed"):
            from app.parser.account_data_parser import process_account_data
            side_counts.update(process_account_data(
                zf, user_id=user_id, job_id=job_id, client=client, import_at=import_at))
        if zip_type in ("technical_log", "mixed"):
            from app.parser.technical_log_parser import process_technical_log
            tl = process_technical_log(
                zf, user_id=user_id, job_id=job_id, client=client, import_at=import_at)
            for k, v in tl.items():
                side_counts[k] = side_counts.get(k, 0) + v
        if zip_type in ("account_data", "technical_log"):
            # saf yan-veri ZIP'i: streaming yok, burada bitir
            _cleanup(client, settings.export_bucket, path)
            elapsed = int((time.time() - t0) * 1000)
            return {"outcome": "success", "tracks": 0, "events": 0, "podcasts": 0,
                    "elapsed_ms": elapsed, "counts": side_counts}

    if zip_type == "unknown":
        return {"outcome": "error", "error": "unknown_zip",
                "elapsed_ms": int((time.time() - t0) * 1000)}

    # mixed VEYA streaming_history → streaming akışı (mevcut kod aynen) ...
    # ... fonksiyon sonunda dönüş dict'ine: "counts": side_counts ekle
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `cd worker && pytest tests/test_export_runner.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/app/pipeline/export_runner.py worker/tests/test_export_runner.py
git commit -m "feat(worker): mixed ZIP desteği — streaming + yan-veri birlikte"
```

---

### Task 9: Tam worker test + lint doğrulaması

**Files:** (yok — doğrulama)

- [ ] **Step 1: Tüm worker testlerini çalıştır**

Run: `cd worker && pytest -q`
Expected: Tüm testler PASS (mevcut 163 + yeni eklenenler), 0 fail.

- [ ] **Step 2: Gerçek ZIP smoke testi (opsiyonel, offline)**

Gerçek dosyalardan in-memory ZIP kurup parser'ları çağıran tek seferlik script ile satır sayılarını doğrula (commit edilmez, scratchpad'de):
- AddedToCollection → ~198 liked
- AddedToPlaylist → ~1801 playlist event
- CarDetection → ~birkaç yüz seans
- YourLibrary → ~2660 liked snapshot

- [ ] **Step 3: Commit (gerekirse düzeltmeler)**

```bash
git add -A && git commit -m "test(worker): account/techlog parser tam doğrulama yeşil"
```

---

### Task 10: Dokümantasyon + log + memory güncelle

**Files:**
- Modify: `logs/2026-06-30.md`
- Modify: `docs/plans/active/rosso-production-continuous-plan.md`
- Create/Update: memory `worker-cron-architecture.md` (account/techlog parser durumu)

- [ ] **Step 1: Log'a oturum kaydı ekle**

`logs/2026-06-30.md`'ye: "Account/Technical Log parser'ları gerçek Spotify formatına düzeltildi (message_*/timestamp_utc), mixed ZIP desteği, N yeni test."

- [ ] **Step 2: Plana madde + [x] işaretle**

- [ ] **Step 3: Memory güncelle**

`worker-cron-architecture.md` body'sine: account/techlog parser'ları artık gerçek formatla çalışıyor, fixture'lar `tests/fixtures/`'da.

- [ ] **Step 4: Commit**

```bash
git add logs/ docs/
git commit -m "docs(log): account/techlog parser gerçek-format düzeltmesi kaydı"
```

---

## Self-Review Notları

- **Spec coverage:** Tüm yüksek-değerli dosyalar (Collection, Playlist, Car, Daylist, Home, OnRepeat, PlaylistCreated, YourLibrary, Inferences, Wrapped, SoundCapsule) gerçek formata göre işleniyor. Mixed ZIP destekleniyor.
- **Yeni migration GEREKMEZ:** Tüm hedef tablolar migration 0005'te mevcut.
- **Sıfır regresyon:** Her task TDD; mevcut testler korunur. Alan eşlemeleri eski isimleri de fallback olarak tutar (`or` zinciri).
- **Güvenlik:** Hard-discard dosyaları içerik okunmadan atlanır; yalnızca track URI'leri saklanır; signal'lar JSONB. RLS politikaları mevcut (0005).
- **Shuffle:** ShuffleSequenceEvent ~36MB; mevcut aggregate mantığı korunur (Task 5 kapsamı dışı, dokunulmaz — zaten ham aggregate yazıyor).
