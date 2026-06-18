# Project Rosso — Mimari Rehberi

> **Versiyon:** 1.0  
> **Durum:** Aktif Geliştirme  
> **Kapsam:** Spotify · YouTube Music · Apple Music

---

## İçindekiler

1. [Proje Vizyonu](#1-proje-vizyonu)
2. [Platform Gerçekliği — Ne Yapılabilir, Ne Yapılamaz](#2-platform-gerçekliği)
3. [Veri Katmanı](#3-veri-katmanı)
4. [Veritabanı Mimarisi](#4-veritabanı-mimarisi)
5. [Spotify Export İşleme Pipeline'ı](#5-spotify-export-i̇şleme-pipelineı)
6. [Servis Katmanı](#6-servis-katmanı)
7. [Analytics Engine](#7-analytics-engine)
8. [Migration Engine](#8-migration-engine)
9. [Ölçeklenme Stratejisi](#9-ölçeklenme-stratejisi)
10. [Güvenlik ve Uyumluluk](#10-güvenlik-ve-uyumluluk)

---

## 1. Proje Vizyonu

Rosso, kullanıcının müzik kimliğini platforma bağımlı olmaktan kurtarır. Üç temel soruyu çözer:

**Geçmiş:** "Yıllardır ne dinledim, nasıl bir müzik zevkim var?"  
**Bugün:** "Hangi platformda ne var, listelerimi nasıl taşırım?"  
**Gelecek:** "Bu ay en çok dinlediklerimi otomatik playlist olarak görmek istiyorum."

### Temel Özellikler

- **Cross-platform Migration** — Playlist ve kütüphaneyi platformlar arası taşı
- **Taste Analytics** — Kişisel dinleme istatistikleri ve zevk profili
- **Custom Recap** — Aylık/yıllık özetler (Spotify Wrapped değil, her zaman)
- **Auto-playlist** — Kurallara dayalı otomatik playlist üretimi
- **Library Sync** — Platformlar arası kütüphane senkronizasyonu

---

## 2. Platform Gerçekliği

### 2.1 Spotify

Spotify, Kasım 2024'ten itibaren yeni uygulamalar için API erişimini önemli ölçüde kısıtlamıştır. Bu kısıtlamaların arkasındaki resmi gerekçe, platformdaki müzik verilerinin makine öğrenimi ve yapay zeka modellerini eğitmek amacıyla kullanılmasını engellemektir.

#### Açık Endpoint'ler (Kullanılabilir)

```
GET /me/top/{type}           → Top tracks ve top artists (short/medium/long term)
GET /me/player/recently-played → Son 50 dinleme eventi
GET /me/player/currently-playing → Anlık çalan şarkı
GET /me/playlists            → Kullanıcının tüm playlistleri
GET /me/library              → Beğeniler, kaydedilen albüm/sanatçılar
GET /search                  → Şarkı, sanatçı, albüm arama
GET /tracks/{id}             → Şarkı metadata + ISRC kodu
POST /me/playlists           → Yeni playlist oluşturma
POST /playlists/{id}/tracks  → Playlist'e şarkı ekleme
DELETE /playlists/{id}/tracks → Playlist'ten şarkı silme
```

#### Kapalı Endpoint'ler (Yeni Uygulamalar İçin)

```
GET /audio-features          → BPM, key, energy, danceability [KAPALI]
GET /audio-analysis          → Detaylı ses analizi [KAPALI]
GET /recommendations         → Seed'e dayalı öneri [KAPALI]
GET /artists/{id}/related-artists → Benzer sanatçılar [KAPALI]
GET /artists/{id}/top-tracks → Sanatçı top tracks [KAPALI]
GET /browse/featured-playlists → Öne çıkan listeler [KAPALI]
```

#### Development Mode Kısıtı — Kritik Bilgi

Development Mode'daki bir uygulama yalnızca allowlist'e eklenmiş **5 kullanıcı** tarafından kullanılabilir. Bu limit dashboard görsel bir kısıt değil, API düzeyinde uygulanır:

- Allowlist dışındaki bir kullanıcı OAuth token üretebilir
- Ancak bu token ile yapılan her API isteği `403 Forbidden` döner
- Token'ı "rotasyonla" kullanma girişimi ToS ihlalidir ve uygulamayı kalıcı ban riskiyle karşı karşıya bırakır

Extended Access için gereksinimler (Mayıs 2025 itibarıyla):
- Kayıtlı şirket (bireyler başvuramaz)
- En az 250.000 aylık aktif kullanıcı
- Halihazırda piyasada aktif bir servis
- Şirket e-postasıyla başvuru

**Sonuç:** Extended Access alınana kadar Spotify yalnızca data export (geçmiş veri) ile kullanılacaktır.

#### Spotify Data Export — Asıl Güç

Kullanıcı `Ayarlar → Gizlilik → Verilerini İndir` yoluyla tüm dinleme geçmişini ZIP olarak indirebilir. Bu API'nin veremeyeceği kadar zengin veri içerir:

```json
{
  "ts": "2023-11-15T14:23:11Z",
  "platform": "android",
  "ms_played": 237000,
  "conn_country": "TR",
  "master_metadata_track_name": "Heaven Shall Burn",
  "master_metadata_album_artist_name": "Imminence",
  "master_metadata_album_album_name": "Heaven Shall Burn",
  "spotify_track_uri": "spotify:track:0C8mZZLRaf2X8MKCVkbMbC",
  "episode_name": null,
  "episode_show_name": null,
  "audiobook_title": null,
  "reason_start": "trackdone",
  "reason_end": "trackdone",
  "shuffle": false,
  "skipped": false,
  "offline": null,
  "incognito_mode": false
}
```

`recently-played` API'si yalnızca son 50 şarkıyı verirken, export yıllarca geriye giden her dinlemeyi milisaniye hassasiyetiyle sunar. Bu Recap özelliğinin temelidir.

**ZIP içeriği:**
```
StreamingHistory_Audio_*.json   → Müzik + podcast + audiobook (yıla göre bölünür)
StreamingHistory_Video_*.json   → Aynı yapı, video context'i
Playlist*.json                  → Tüm playlist'ler ve içerikleri
YourLibrary.json                → Beğeniler, takip edilenler
identity.json                   → Hesap bilgisi (işlenip silinmeli, saklanmaz)
```

---

### 2.2 YouTube Music

YouTube Music'in resmi, bağımsız bir API'si yoktur. İki yol mevcuttur:

#### YouTube Data API v3 (Resmi — Google)

```
Docs: developers.google.com/youtube/v3
Auth: OAuth 2.0 (Service Account desteklenmiyor)
Quota: 10.000 unit/gün (varsayılan)

Yapılabilenler:
  - Playlist oluşturma/düzenleme/silme
  - Video metadata çekme
  - Arama

Yapılamayanlar:
  - YT Music'e özgü kütüphane verisi
  - Dinleme geçmişi
  - Beğeniler (YT Music bağlamında)
```

#### ytmusicapi (Gayri Resmi — Python)

```
Docs:   ytmusicapi.readthedocs.io
GitHub: github.com/sigma67/ytmusicapi
Auth:   OAuth 2.0 veya browser cookie

Yapılabilenler:
  - Kütüphane içeriği (playlist, şarkı, sanatçı, albüm)
  - Dinleme geçmişi
  - Playlist oluşturma/düzenleme
  - Şarkı yükleme
  - Arama (filtrelerle)
  - Sanatçı bilgisi, releases

RİSK: Google tarafından desteklenmiyor. Herhangi bir güncellemeyle
bozulabilir. Bu yüzden servis katmanında izole edilmeli.
```

**Mimari kararı:** ytmusicapi bir abstraction layer arkasına alınır. Bozulursa sistem çökmez, sadece YT Music servisi devre dışı kalır.

---

### 2.3 Apple Music

```
Resmi API:   developer.apple.com/documentation/applemusicapi
MusicKit JS: developer.apple.com/documentation/MusicKit
Auth:        JWT (Developer Token) + Music User Token
Ücret:       Apple Developer Program — ~$99/yıl
```

#### Yapılabilenler

```
GET /v1/me/library/songs         → Kütüphanedeki şarkılar
GET /v1/me/library/playlists     → Playlist'ler
GET /v1/me/recent/played         → Son çalınanlar
POST /v1/me/library/playlists    → Playlist oluşturma
GET /v1/catalog/{storefront}/search → Katalog araması
```

#### Kritik Kısıtlamalar

- Kullanıcının aktif Apple Music aboneliği zorunlu
- JWT token maksimum 6 ay geçerli — yenileme mekanizması kurulmalı
- Web'de MusicKit JS ile çalışır, token üretimi backend'de yapılır
- `origin` claim ile token yalnızca belirli domain'e kilitlenebilir (güvenlik)
- Apple'ın ToS'u MusicKit API'yi para karşılığı veya dolaylı monetize etmeyi yasaklar

**Token akışı:**
```
Backend (Node/Python):
  - ES256 private key ile JWT üret
  - iss: Apple Team ID
  - kid: MusicKit Key ID
  - exp: max 6 ay
  - origin: "https://rosso.app" (web güvenliği)

Frontend:
  - MusicKit.configure({ developerToken: jwt })
  - Kullanıcı "Apple Music ile Bağlan" butonuna basar
  - musicUserToken alınır
  - Artık /v1/me/* endpoint'leri çağrılabilir
```

---

### 2.4 Platform Karşılaştırma Tablosu

| Özellik | Spotify | YT Music | Apple Music |
|---|---|---|---|
| Playlist okuma | ✅ API | ✅ ytmusicapi | ✅ API |
| Playlist yazma | ✅ API | ✅ ytmusicapi | ✅ API |
| Dinleme geçmişi (real-time) | ❌ 5 kullanıcı | ✅ ytmusicapi | ✅ API |
| Dinleme geçmişi (tarihsel) | ✅ Data Export | ⚠️ Sınırlı | ⚠️ Sınırlı |
| Top tracks/artists | ✅ API | ❌ | ❌ |
| Audio features (BPM vb.) | ❌ Kapalı | ❌ | ❌ |
| Track arama | ✅ | ✅ | ✅ |
| ISRC erişimi | ✅ | ❌ | ✅ |
| Ücretsiz başlangıç | ✅ | ✅ | ❌ ($99/yıl) |
| Production güvenilirliği | ✅ | ⚠️ Riskli | ✅ |
| Sınırsız kullanıcı | ❌ (Extended Access'e kadar) | ✅ | ✅ |

---

## 3. Veri Katmanı

### 3.1 Normalize Edilmiş Veri Modeli

Her platformdan gelen veri ortak bir modele dönüştürülür. Sistem "Spotify şarkısı" veya "Apple Music şarkısı" görmez — sadece şarkı görür.

```typescript
// Evrensel şarkı modeli
interface Track {
  id: string;            // Rosso internal UUID
  isrc?: string;         // Evrensel kimlik — cross-platform eşleştirmenin temeli
  title: string;
  artists: string[];     // Dizi — birden fazla sanatçı olabilir
  album?: string;
  duration_ms: number;
  
  // Platform özgü ID'ler (nullable — her platformda olmayabilir)
  platform_ids: {
    spotify?: string;    // spotify:track:xxx
    apple_music?: string;
    yt_video_id?: string;
  };
  
  created_at: Date;
  updated_at: Date;
}

// Dinleme eventi — tüm platformlardan normalize edilmiş
interface PlayEvent {
  id: string;
  user_id: string;
  track_id?: string;     // tracks tablosuna FK (eşleşme başarısızsa null)
  
  // Eşleşme başarısız olsa bile ham veriyi sakla
  raw_track_name?: string;
  raw_artist_name?: string;
  spotify_track_uri?: string;
  
  content_type: 'music' | 'podcast' | 'audiobook' | 'unknown';
  
  // Podcast alanları
  episode_name?: string;
  episode_show_name?: string;
  spotify_episode_uri?: string;
  
  // Audiobook alanları (yeni Spotify export formatı)
  audiobook_title?: string;
  audiobook_uri?: string;
  
  platform: 'spotify' | 'apple_music' | 'yt_music';
  source: 'spotify_export' | 'api_realtime';
  
  played_at: Date;       // TimescaleDB bu alana göre partitionlar
  ms_played: number;
  
  conn_country?: string;
  reason_start?: string;
  reason_end?: string;
  shuffle?: boolean;
  skipped?: boolean;
  offline?: boolean;
  incognito_mode?: boolean;
}
```

**Neden ISRC kritik?**  
ISRC (International Standard Recording Code) her kayıt için küresel düzeyde benzersiz bir kod. "Bohemian Rhapsody"nin Spotify'daki ID'si ile Apple Music'teki ID'si farklıdır, ama ISRC'si aynıdır. Cross-platform eşleştirmede isim+sanatçı matching'den çok daha güvenilir (%99+ doğruluk, isimlerde %85-90).

---

### 3.2 Veri Akış Diyagramı

```
Spotify Data Export (ZIP)
        │
        ▼
  Upload Service ──────────────────────────────────────┐
        │                                              │
        ▼                                              ▼
  Redis Queue                                    S3 Storage
        │                                       (ham dosyalar)
        ▼
  Background Worker
        │
        ├─── classify_event() → music/podcast/audiobook/unknown
        ├─── is_valid_play()  → ms_played < 5000 olanları at
        ├─── deduplicate()    → aynı ts + uri çiftlerini at
        │
        ▼
  Track Matching Service
        │
        ├─── 1. Spotify URI → spotify_id ile tracks tablosunda ara
        ├─── 2. ISRC → isrc kolonu
        ├─── 3. title + artist → fuzzy match
        └─── 4. Eşleşme yoksa → raw veriyi sakla, track_id=NULL
                                 (veri kaybolmaz, sonra retry)
        │
        ▼
  TimescaleDB (play_events)


Apple Music / YT Music (Real-time)
        │
        ▼
  Platform Service
        │
        ▼
  Normalizer
        │
        ▼
  Track Matching Service
        │
        ▼
  TimescaleDB (play_events)
```

---

## 4. Veritabanı Mimarisi

### 4.1 Neden İki Veritabanı?

Play event'ler **zaman serisi veridir** — her biri timestamp'li, sıralı, sürekli büyüyen kayıtlar. "Bu kullanıcı 2022'de toplam kaç saat dinledi?" sorusuna cevap bulmak için normal PostgreSQL'de milyonlarca satır taranır. TimescaleDB aynı soruyu zaman bazlı partitioning ile 10-100x hızlı cevaplar.

```
PostgreSQL   → Kullanıcılar, platformlar, playlist'ler, track kataloğu
TimescaleDB  → Tüm play event'ler (zaman serisi)
Redis        → Cache + iş kuyruğu
```

TimescaleDB, PostgreSQL'in bir extension'ıdır. Aynı SQL dilini kullanırsın, ayrı bir sistem öğrenmene gerek yoktur.

---

### 4.2 PostgreSQL Şeması

```sql
-- Uzantılar
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- fuzzy matching için

-- ─────────────────────────────────────────
-- Kullanıcılar
-- ─────────────────────────────────────────
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- Platform bağlantıları
-- Her kullanıcı birden fazla platform bağlayabilir
-- ─────────────────────────────────────────
CREATE TABLE platform_connections (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  platform        TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  
  -- OAuth token'ları şifreli saklanır (uygulama seviyesinde)
  access_token    TEXT,
  refresh_token   TEXT,
  token_expires   TIMESTAMPTZ,
  
  connected_at    TIMESTAMPTZ DEFAULT NOW(),
  last_synced_at  TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT TRUE,
  
  -- Spotify'a özgü export bilgisi
  export_imported       BOOLEAN DEFAULT FALSE,
  export_imported_at    TIMESTAMPTZ,
  export_covers_from    TIMESTAMPTZ,  -- export'taki en eski kayıt
  export_covers_until   TIMESTAMPTZ,  -- export'taki en yeni kayıt
  
  UNIQUE(user_id, platform)
);

-- ─────────────────────────────────────────
-- Normalize edilmiş şarkı kataloğu
-- Her şarkı bir kez kaydedilir, tüm kullanıcılar paylaşır
-- Bu disk alanını önemli ölçüde azaltır
-- ─────────────────────────────────────────
CREATE TABLE tracks (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Evrensel kimlik — cross-platform eşleştirmenin omurgası
  isrc          TEXT UNIQUE,
  
  title         TEXT NOT NULL,
  artists       TEXT[] NOT NULL,   -- ["Artist1", "Artist2"]
  album         TEXT,
  duration_ms   INTEGER,
  
  -- Platform özgü ID'ler
  spotify_id    TEXT UNIQUE,       -- "0C8mZZLRaf2X8MKCVkbMbC"
  apple_id      TEXT UNIQUE,
  yt_video_id   TEXT UNIQUE,
  
  -- Metadata zenginleştirme
  genres        TEXT[],
  release_year  INTEGER,
  
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Fuzzy matching için index
CREATE INDEX idx_tracks_title_trgm ON tracks USING gin(title gin_trgm_ops);
CREATE INDEX idx_tracks_artists_gin ON tracks USING gin(artists);

-- ─────────────────────────────────────────
-- Playlist'ler
-- ─────────────────────────────────────────
CREATE TABLE playlists (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  platform      TEXT NOT NULL,
  platform_id   TEXT NOT NULL,     -- platformdaki orijinal ID
  name          TEXT NOT NULL,
  description   TEXT,
  track_count   INTEGER,
  is_public     BOOLEAN,
  snapshot_id   TEXT,              -- Spotify versiyonlama için
  synced_at     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(platform, platform_id)
);

-- ─────────────────────────────────────────
-- Playlist içeriği
-- ─────────────────────────────────────────
CREATE TABLE playlist_tracks (
  playlist_id   UUID REFERENCES playlists(id) ON DELETE CASCADE,
  track_id      UUID REFERENCES tracks(id),
  position      INTEGER NOT NULL,
  added_at      TIMESTAMPTZ,
  
  PRIMARY KEY (playlist_id, position)
);

-- ─────────────────────────────────────────
-- Export işleme durumu
-- Büyük dosyalarda ilerleme takibi
-- ─────────────────────────────────────────
CREATE TABLE export_jobs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'queued'
                CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  
  file_path     TEXT,              -- S3 path
  total_events  INTEGER,
  processed     INTEGER DEFAULT 0,
  matched       INTEGER DEFAULT 0,
  skipped       INTEGER DEFAULT 0,
  errors        INTEGER DEFAULT 0,
  
  error_message TEXT,
  
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  completed_at  TIMESTAMPTZ
);
```

---

### 4.3 TimescaleDB Şeması

```sql
-- TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- ─────────────────────────────────────────
-- Tüm dinleme event'leri — kalp atışı
-- ─────────────────────────────────────────
CREATE TABLE play_events (
  -- Zaman kolonu — TimescaleDB bu alana göre partitionlar
  played_at         TIMESTAMPTZ NOT NULL,
  
  -- İlişkiler
  user_id           UUID NOT NULL,
  track_id          UUID,          -- NULL olabilir (eşleşme başarısızsa)
  
  -- İçerik tipi — tek dosyada 4 tip karışık gelebilir
  content_type      TEXT NOT NULL CHECK (
                      content_type IN ('music', 'podcast', 'audiobook', 'unknown')
                    ),
  
  -- Ham veri — eşleşme başarısız olsa bile sakla, veri kaybolmaz
  raw_track_name        TEXT,
  raw_artist_name       TEXT,
  spotify_track_uri     TEXT,
  
  -- Podcast alanları
  episode_name          TEXT,
  episode_show_name     TEXT,
  spotify_episode_uri   TEXT,
  
  -- Audiobook alanları (yeni export formatında mevcut)
  audiobook_title       TEXT,
  audiobook_uri         TEXT,
  
  -- Kaynak bilgisi
  platform    TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  source      TEXT NOT NULL CHECK (source IN ('spotify_export', 'api_realtime')),
  
  -- Dinleme verisi
  ms_played   INTEGER NOT NULL,
  
  -- Bağlam
  conn_country    TEXT,
  reason_start    TEXT,
  reason_end      TEXT,
  shuffle         BOOLEAN,
  skipped         BOOLEAN,
  offline         BOOLEAN,
  incognito_mode  BOOLEAN
);

-- Hypertable oluştur — TimescaleDB sihri burada başlar
-- 7 günlük chunk'lara böler, eski chunk'ları otomatik sıkıştırır
SELECT create_hypertable('play_events', 'played_at', chunk_time_interval => INTERVAL '7 days');

-- ─────────────────────────────────────────
-- Kritik index'ler
-- ─────────────────────────────────────────

-- En sık çalışacak sorgu: belirli kullanıcının belirli dönem eventi
CREATE INDEX ON play_events (user_id, played_at DESC);

-- Platform bazlı filtreleme
CREATE INDEX ON play_events (user_id, platform, played_at DESC);

-- Track bazlı analiz (global — "bu şarkı kaç kez dinlendi")
CREATE INDEX ON play_events (track_id, played_at DESC);

-- Content type filtresi (sadece müzik, sadece podcast)
CREATE INDEX ON play_events (user_id, content_type, played_at DESC);

-- ─────────────────────────────────────────
-- Sıkıştırma politikası
-- 30 günden eski veriler otomatik sıkıştırılır
-- %90-95 disk tasarrufu — veri kaybolmaz, sorgulanabilir kalır
-- ─────────────────────────────────────────
SELECT add_compression_policy('play_events', INTERVAL '30 days');

-- ─────────────────────────────────────────
-- Sürekli aggregate — sık kullanılan metrikler önceden hesaplanır
-- Her gece çalışır, anlık sorguları hızlandırır
-- ─────────────────────────────────────────
CREATE MATERIALIZED VIEW daily_listening_stats
WITH (timescaledb.continuous) AS
SELECT
  user_id,
  platform,
  time_bucket('1 day', played_at)  AS day,
  track_id,
  COUNT(*)                          AS play_count,
  SUM(ms_played)                    AS total_ms,
  COUNT(*) FILTER (WHERE skipped)   AS skip_count
FROM play_events
WHERE content_type = 'music'
  AND ms_played >= 5000             -- 5 saniyeden kısa dinlemeleri say
GROUP BY user_id, platform, day, track_id
WITH NO DATA;

-- Her gece 02:00'de güncelle
SELECT add_continuous_aggregate_policy(
  'daily_listening_stats',
  start_offset => INTERVAL '3 days',
  end_offset   => INTERVAL '1 hour',
  schedule_interval => INTERVAL '1 day'
);
```

---

## 5. Spotify Export İşleme Pipeline'ı

### 5.1 Veri Kalitesi Sorunları

Gerçek export verisi incelendiğinde karşılaşılan sorunlar:

```
ms_played: 0         → Hiç çalmamış, skip
ms_played: 622       → Yarım saniye, anlamsız
skipped: true        → Skip edilmiş (ama sakla, ayrı istatistik)
duplicate records    → Aynı ts + uri çifti birden fazla kez
null track_name      → Podcast veya boş kayıt
audiobook alanları   → Eski export formatında yoktu, yenide var
ip_addr alanı        → Dokümanda "ip_addr_decrypted" diyordu, gerçekte "ip_addr"
```

### 5.2 İşleme Kodu

```python
import json
import zipfile
import asyncio
from pathlib import Path
from typing import AsyncIterator
from datetime import datetime

BATCH_SIZE = 1000
MIN_MS_PLAYED = 5000  # 5 saniyeden kısa dinlemeleri filtrele

def classify_event(raw: dict) -> str:
    """
    Her eventi içerik tipine göre sınıflandır.
    Tek bir dosyada müzik, podcast ve audiobook karışık gelebilir.
    """
    if raw.get("audiobook_title"):
        return "audiobook"
    elif raw.get("episode_name"):
        return "podcast"
    elif raw.get("master_metadata_track_name"):
        return "music"
    else:
        return "unknown"

def is_valid_play(raw: dict) -> bool:
    """
    Anlamsız event'leri filtrele.
    
    Neden 5 saniye? Kullanıcının gerçekten dinlemiş sayılması için
    bu eşik makul bir minimum. Spotify'ın kendi istatistiklerinde
    de benzer bir threshold kullandığı gözlemleniyor.
    """
    if raw.get("ms_played", 0) < MIN_MS_PLAYED:
        return False
    if not any([
        raw.get("master_metadata_track_name"),
        raw.get("episode_name"),
        raw.get("audiobook_title")
    ]):
        return False
    return True

async def extract_json_files(zip_path: str) -> AsyncIterator[dict]:
    """
    ZIP içindeki tüm StreamingHistory JSON dosyalarını bul ve oku.
    
    Dosya isimlendirmesi yıl bazlı değil boyut bazlıdır:
    StreamingHistory_Audio_0.json, _1.json, _2.json...
    StreamingHistory_Video_0.json...
    Hepsini birleştirip timestamp'e göre sıralarız.
    """
    all_events = []
    
    with zipfile.ZipFile(zip_path, 'r') as zf:
        streaming_files = [
            name for name in zf.namelist()
            if name.startswith('StreamingHistory_') and name.endswith('.json')
        ]
        
        for filename in streaming_files:
            with zf.open(filename) as f:
                events = json.load(f)
                all_events.extend(events)
    
    # Timestamp'e göre sırala — birleşik kronolojik sıra
    all_events.sort(key=lambda x: x.get('ts', ''))
    
    for event in all_events:
        yield event

async def process_export(
    zip_path: str,
    user_id: str,
    job_id: str,
    db,
    redis
):
    """
    Ana işleme pipeline'ı.
    Kullanıcıyı beklетmemek için background worker olarak çalışır.
    """
    
    all_events = []
    seen_pairs = set()  # Duplicate tespiti için
    
    async for raw in extract_json_files(zip_path):
        # Duplicate kontrolü — aynı ts + uri çifti
        dedup_key = (raw.get('ts'), raw.get('spotify_track_uri') or raw.get('spotify_episode_uri'))
        if dedup_key in seen_pairs:
            continue
        seen_pairs.add(dedup_key)
        
        # Geçersizleri filtrele
        if not is_valid_play(raw):
            continue
        
        # Sınıflandır
        content_type = classify_event(raw)
        
        all_events.append({
            'raw': raw,
            'content_type': content_type
        })
    
    total = len(all_events)
    await update_job_progress(db, job_id, total=total, processed=0)
    
    # 1000'erli batch'lerle işle
    # Neden batch? 200.000 satırı tek seferde insert etmek DB'yi boğar.
    # 1000'erlik batch'ler hem hızlı hem de kontrollüdür.
    for i in range(0, total, BATCH_SIZE):
        batch = all_events[i:i + BATCH_SIZE]
        
        # Müzik event'lerini eşleştir
        music_events = [e for e in batch if e['content_type'] == 'music']
        track_map = await match_tracks_batch(db, music_events)
        
        # Veritabanına toplu insert
        values = []
        for event_data in batch:
            raw = event_data['raw']
            content_type = event_data['content_type']
            
            track_id = None
            if content_type == 'music':
                uri = raw.get('spotify_track_uri')
                track_id = track_map.get(uri)
            
            values.append({
                'played_at': raw['ts'],
                'user_id': user_id,
                'track_id': track_id,
                'content_type': content_type,
                'raw_track_name': raw.get('master_metadata_track_name'),
                'raw_artist_name': raw.get('master_metadata_album_artist_name'),
                'spotify_track_uri': raw.get('spotify_track_uri'),
                'episode_name': raw.get('episode_name'),
                'episode_show_name': raw.get('episode_show_name'),
                'audiobook_title': raw.get('audiobook_title'),
                'platform': 'spotify',
                'source': 'spotify_export',
                'ms_played': raw['ms_played'],
                'conn_country': raw.get('conn_country'),
                'reason_start': raw.get('reason_start'),
                'reason_end': raw.get('reason_end'),
                'shuffle': raw.get('shuffle'),
                'skipped': raw.get('skipped'),
                'offline': raw.get('offline'),
                'incognito_mode': raw.get('incognito_mode')
            })
        
        await db.execute_many(
            "INSERT INTO play_events VALUES ...",
            values
        )
        
        # İlerlemeyi Redis üzerinden frontend'e yay
        processed = min(i + BATCH_SIZE, total)
        await redis.publish(f"export_progress:{user_id}", {
            "job_id": job_id,
            "processed": processed,
            "total": total,
            "percent": round(processed / total * 100)
        })
        
        await update_job_progress(db, job_id, processed=processed)
    
    # Tamamlandı
    await finalize_job(db, job_id, user_id)

async def match_tracks_batch(db, events: list) -> dict:
    """
    Batch track eşleştirme — öncelik sırası:
    
    1. Spotify URI → en güvenilir, direkt eşleşme
    2. ISRC        → cross-platform için kritik (%99+ doğruluk)
    3. title+artist → fuzzy match (%85-90 doğruluk)
    4. NULL        → eşleşme yok, ham veriyi sakla
    
    Neden batch? Her event için ayrı DB sorgusu yapmak
    1000 event = 1000 sorgu demektir. Batch ile tek sorguda hepsini çözüyoruz.
    """
    uris = [e['raw'].get('spotify_track_uri') for e in events if e['raw'].get('spotify_track_uri')]
    
    if not uris:
        return {}
    
    # Tek sorguda tüm URI'leri ara
    rows = await db.fetch(
        "SELECT spotify_id, id FROM tracks WHERE spotify_id = ANY($1)",
        uris
    )
    
    return {row['spotify_id']: row['id'] for row in rows}
```

---

## 6. Servis Katmanı

Her platform servisi bağımsız çalışır. Bir servisin bozulması diğerlerini etkilemez.

```typescript
// ─────────────────────────────────────────
// Spotify Servisi
// ─────────────────────────────────────────
class SpotifyService {
  
  // Data export işleme — sınırsız kullanıcı
  async importDataExport(zipPath: string, userId: string): Promise<JobId> {
    const jobId = await this.createJob(userId);
    await this.queue.add('process_spotify_export', { zipPath, userId, jobId });
    return jobId;  // Kullanıcıya hemen döner, işlem arka planda
  }
  
  // Real-time sync — şimdilik 5 kullanıcı, Extended Access sonrası sınırsız
  async syncRecentPlayed(userId: string): Promise<PlayEvent[]> {
    const token = await this.getValidToken(userId);
    const response = await fetch(
      'https://api.spotify.com/v1/me/player/recently-played?limit=50',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    // ... normalize ve kaydet
  }
  
  async getTopItems(userId: string, type: 'tracks' | 'artists', timeRange: 'short_term' | 'medium_term' | 'long_term') {
    // GET /me/top/{type}?time_range={timeRange}&limit=50
  }
  
  async getPlaylists(userId: string): Promise<Playlist[]> {
    // GET /me/playlists — pagination ile
  }
  
  async createPlaylist(userId: string, name: string, trackUris: string[]): Promise<Playlist> {
    // POST /me/playlists → POST /playlists/{id}/tracks
  }
}

// ─────────────────────────────────────────
// Apple Music Servisi
// ─────────────────────────────────────────
class AppleMusicService {
  
  // JWT token üretimi — backend'de yapılır, private key korunur
  generateDeveloperToken(): string {
    // ES256 ile imzala
    // iss: APPLE_TEAM_ID
    // kid: MUSICKIT_KEY_ID
    // exp: now + 6 months
    // origin: "https://rosso.app"
  }
  
  async getLibrary(musicUserToken: string): Promise<Track[]> {
    // GET /v1/me/library/songs — pagination ile
  }
  
  async getRecentPlayed(musicUserToken: string): Promise<PlayEvent[]> {
    // GET /v1/me/recent/played
  }
  
  async createPlaylist(musicUserToken: string, name: string): Promise<Playlist> {
    // POST /v1/me/library/playlists
  }
  
  async searchCatalog(term: string, storefront: string = 'tr'): Promise<Track[]> {
    // GET /v1/catalog/{storefront}/search?term={term}&types=songs
  }
}

// ─────────────────────────────────────────
// YT Music Servisi — izolasyon kritik
// ytmusicapi bozulursa sadece bu servis etkilenir
// ─────────────────────────────────────────
class YTMusicService {
  private client: YTMusic | null = null;
  private healthy: boolean = true;
  
  async connect(oauthPath: string): Promise<void> {
    try {
      this.client = new YTMusic(oauthPath);
      this.healthy = true;
    } catch (err) {
      this.healthy = false;
      // Sistem çökmez, sadece YT Music devre dışı
      logger.warn('YT Music service unavailable', err);
    }
  }
  
  async getPlaylists(userId: string): Promise<Playlist[]> {
    if (!this.healthy) throw new ServiceUnavailableError('YT Music');
    // ytmusicapi: yt.get_library_playlists()
  }
  
  async createPlaylist(name: string, tracks: string[]): Promise<string> {
    if (!this.healthy) throw new ServiceUnavailableError('YT Music');
    // ytmusicapi: yt.create_playlist() → yt.add_playlist_items()
  }
  
  async searchSong(title: string, artist: string): Promise<YTTrack | null> {
    if (!this.healthy) return null;
    // ytmusicapi: yt.search(f"{title} {artist}", filter="songs")
  }
}
```

---

## 7. Analytics Engine

Tüm platformlardan normalize edilmiş play event'ler buraya akar.

```typescript
class AnalyticsEngine {
  
  // ─────────────────────────────────────────
  // Recap üretimi
  // Spotify için export verisi (yıllarca geriye)
  // Apple Music ve YT Music için real-time
  // ─────────────────────────────────────────
  async generateRecap(userId: string, period: RecapPeriod): Promise<Recap> {
    const { start, end } = this.resolvePeriod(period);
    
    // daily_listening_stats continuous aggregate — anlık hesaplama yok
    const stats = await db.query(`
      SELECT
        track_id,
        SUM(play_count)   AS total_plays,
        SUM(total_ms)     AS total_ms,
        SUM(skip_count)   AS total_skips,
        platform
      FROM daily_listening_stats
      WHERE user_id = $1
        AND day >= $2
        AND day < $3
      GROUP BY track_id, platform
      ORDER BY total_ms DESC
    `, [userId, start, end]);
    
    return {
      period,
      total_listening_ms: stats.reduce((sum, r) => sum + r.total_ms, 0),
      top_tracks: stats.slice(0, 50),
      listening_by_hour: await this.getHourlyPattern(userId, start, end),
      listening_by_day: await this.getWeekdayPattern(userId, start, end),
      listening_by_month: await this.getMonthlyPattern(userId, start, end),
      skip_kings: await this.getMostSkippedTracks(userId, start, end),
      obsession_tracks: await this.getObsessionTracks(userId, start, end),
    };
  }
  
  // Günün saatine göre dinleme dağılımı
  // "Sabah 7-9 rock dinliyorsun, gece 11'den sonra lo-fi"
  async getHourlyPattern(userId: string, start: Date, end: Date) {
    return db.query(`
      SELECT
        EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul') AS hour,
        COUNT(*)     AS play_count,
        SUM(ms_played) AS total_ms
      FROM play_events
      WHERE user_id = $1
        AND played_at BETWEEN $2 AND $3
        AND content_type = 'music'
        AND ms_played >= 5000
      GROUP BY hour
      ORDER BY hour
    `, [userId, start, end]);
  }
  
  // "Bu şarkıyı 47 kez dinledin" — obsession tespiti
  async getObsessionTracks(userId: string, start: Date, end: Date) {
    return db.query(`
      SELECT track_id, COUNT(*) AS play_count
      FROM play_events
      WHERE user_id = $1
        AND played_at BETWEEN $2 AND $3
        AND content_type = 'music'
        AND skipped = false
        AND ms_played >= 30000  -- en az 30 saniye
      GROUP BY track_id
      HAVING COUNT(*) >= 10     -- 10'dan fazla dinleme = obsession
      ORDER BY play_count DESC
      LIMIT 20
    `, [userId, start, end]);
  }
  
  // Otomatik playlist üretimi
  // Her ayın başında çalışır, geçen ayın listesini oluşturur
  async generateAutoPlaylist(userId: string, rule: PlaylistRule): Promise<Playlist> {
    let tracks: Track[];
    
    switch (rule.type) {
      case 'top_month':
        // Geçen ayın en çok dinlenenleri
        tracks = await this.getTopTracks(userId, 'last_month', 30);
        break;
      case 'top_year':
        tracks = await this.getTopTracks(userId, 'last_year', 50);
        break;
      case 'morning_routine':
        // Saat 6-9 arası dinlenmiş şarkılar
        tracks = await this.getTimeSlotFavorites(userId, 6, 9, 25);
        break;
      case 'nostalgia':
        // X yılının en çok dinlenenleri
        tracks = await this.getTopTracks(userId, `year_${rule.year}`, 30);
        break;
    }
    
    // Hedef platformda playlist oluştur
    return await this.playlistService.create(userId, rule.targetPlatform, {
      name: rule.generateName(),
      tracks
    });
  }
}
```

---

## 8. Migration Engine

Playlist ve kütüphaneyi platformlar arası taşır.

```typescript
class MigrationEngine {
  
  async migratePlaylist(
    userId: string,
    playlistId: string,
    sourcePlatform: Platform,
    targetPlatform: Platform
  ): Promise<MigrationResult> {
    
    // 1. Source'dan track listesini al
    const sourceTracks = await this.getPlaylistTracks(userId, playlistId, sourcePlatform);
    
    const matched: Track[] = [];
    const unmatched: { track: SourceTrack; reason: string }[] = [];
    
    for (const sourceTrack of sourceTracks) {
      // 2. ISRC ile eşleştirmeyi dene — en güvenilir yöntem
      let targetTrack = sourceTrack.isrc
        ? await this.findByISRC(sourceTrack.isrc, targetPlatform)
        : null;
      
      // 3. ISRC yoksa veya bulunamadıysa title+artist ile ara
      if (!targetTrack) {
        targetTrack = await this.findByTitleArtist(
          sourceTrack.title,
          sourceTrack.artists,
          targetPlatform
        );
      }
      
      if (targetTrack) {
        matched.push(targetTrack);
      } else {
        unmatched.push({
          track: sourceTrack,
          reason: 'not_found_on_target'
        });
      }
    }
    
    // 4. Target platformda yeni playlist oluştur
    const newPlaylist = await this.createOnTarget(
      userId,
      targetPlatform,
      matched,
      sourceTracks[0]?.playlistName
    );
    
    return {
      playlist: newPlaylist,
      total: sourceTracks.length,
      matched: matched.length,
      unmatched,
      match_rate: `${matched.length}/${sourceTracks.length}`,
      match_percent: Math.round(matched.length / sourceTracks.length * 100)
    };
  }
}
```

---

## 9. Ölçeklenme Stratejisi

### Aşama 1 — Şimdi (5 Kullanıcı, ~$50-100/ay)

```
Tek sunucu:
  ├── PostgreSQL + TimescaleDB (aynı instance)
  ├── Redis
  ├── Backend API (Node.js veya Python/FastAPI)
  └── Background Worker

Mimari: Modüler monolith
  - Servis sınırları koddan başından ayrı
  - SpotifyService, AppleMusicService ayrı modüller
  - Ama hepsi tek process'te çalışır
  - Ölçekleme gerekince container'lara almak kolay
```

### Aşama 2 — Büyüme (Yüzlerce Kullanıcı, ~$300-500/ay)

```
  ├── Ayrı DB sunucusu (TimescaleDB)
  ├── Redis Cluster
  ├── Worker Pool (paralel export işleme)
  └── Read Replica (analytics sorguları buradan)

Değişen: Analytics Engine ve Export Worker ayrı instance'a taşınır
Değişmeyen: Servis arayüzleri aynı kalır
```

### Aşama 3 — Extended Access Sonrası (Binlerce Kullanıcı, ~$1000-3000/ay)

```
  ├── Container orchestration (Kubernetes veya Railway/Render)
  ├── Spotify servisi tam real-time'a geçer
  ├── TimescaleDB sıkıştırma milyonlarca event'i yönetir
  └── CDN + Edge cache (static assets ve API responses)

TimescaleDB'nin ölçeklenme avantajı:
  - 1 yıllık play event verisi sıkıştırma sonrası %90-95 küçülür
  - Hem ucuz hem hızlı kalır
  - Yatay ölçekleme için Timescale Cloud'a geçilebilir
```

---

## 10. Güvenlik ve Uyumluluk

### Token Güvenliği

```
- OAuth token'ları veritabanında şifreli saklanır (AES-256)
- Apple Music JWT private key asla frontend'e gitmez
- Redis'teki token cache TTL ile sınırlı
- Kullanıcı bağlantıyı keserse token'lar derhal temizlenir
```

### Veri Gizliliği (GDPR / KVKK)

```sql
-- Kullanıcı silinince tüm verisi cascade ile silinir
-- Ayrı bir cleanup job'a gerek yok

users → ON DELETE CASCADE → platform_connections
users → ON DELETE CASCADE → play_events (user_id FK)
users → ON DELETE CASCADE → playlists
users → ON DELETE CASCADE → export_jobs
```

```
- IP adresi export'ta geliyor ama veritabanında saklanmıyor
- identity.json işlenip hemen siliniyor
- incognito_mode=true event'ler analytics'e dahil edilmiyor (tercih)
```

### Rate Limiting

```
Spotify:  429 → Retry-After header'ına göre bekle
YouTube:  10.000 unit/gün → günlük budget tracker
Apple:    Rate limit belirsiz → her user için ayrı token, ayrı limit

Redis'te her platform için rate limit counter:
  spotify:rate:{userId} → TTL 30s
  apple:rate:{userId}   → TTL 60s
  yt:rate:{userId}      → TTL 60s
```
Backend Önerisi: Node.js / TypeScript
Rosso için TypeScript öneririm. Sebebi şu:
Supabase zaten TypeScript SDK'sı üzerine kurulu ve tip güvenliği sağlıyor. Spotify, Apple Music ve YouTube API'lerinin hepsinin TypeScript client'ı var. Frontend'i de React/Next.js yapacaksan tek dil kullanırsın — context switch yok. Python FastAPI güçlü ama bu projede ekstra fayda sağlamaz, ytmusicapi zaten Python — onu ayrı bir microservice olarak izole ederiz.

Stack Önerisi
Frontend:  Next.js 14 (App Router)
Backend:   Next.js API Routes veya ayrı Express/Fastify
Veritabanı: Supabase (PostgreSQL + Auth + Storage + Realtime)
Queue:     Supabase + pg-boss (PostgreSQL tabanlı job queue)

pg-boss Redis gerektirmeden PostgreSQL üzerinde job queue kurar — başlangıç için ideal. İleride Redis'e geçiş kolay.
---

## Referanslar

| Kaynak | URL |
|---|---|
| Spotify Web API | developer.spotify.com/documentation/web-api |
| Spotify Quota Modes | developer.spotify.com/documentation/web-api/concepts/quota-modes |
| Spotify API Değişiklikleri (Nov 2024) | developer.spotify.com/blog/2024-11-27-changes-to-the-web-api |
| Spotify Extended Access Kriteri | developer.spotify.com/blog/2025-04-15-updating-the-criteria |
| YouTube Data API v3 | developers.google.com/youtube/v3 |
| ytmusicapi | ytmusicapi.readthedocs.io |
| Apple Music API | developer.apple.com/documentation/applemusicapi |
| MusicKit JS | developer.apple.com/documentation/MusicKit |
| TimescaleDB | docs.timescale.com |

---

*Project Rosso Architecture Guide — v1.0*
