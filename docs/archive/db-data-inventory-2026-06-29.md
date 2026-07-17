# Rosso — DB Envanteri & Worker Sistemi Analizi

> Oluşturulma: 2026-06-29 | Güncelleme: 2026-06-29 akşamı
> Kaynak: Supabase MCP sorguları + worker kaynak kodu incelemesi

---

## Bölüm 1: DB Veri Envanteri

### Tablo Doluluk Tablosu

| Tablo | Toplam Boyut | Satır | Durum |
|---|---|---|---|
| **play_events** | **119 MB** | **123.657** | Ana veri — sağlam ✓ |
| tracks | 9.6 MB | 11.227 | spotify_id tam, genre/ISRC eksik ⚠️ |
| liked_songs_events | 1.1 MB | 2.660 | Account Data'dan geldi ✓ |
| user_export_signals | 184 KB | 7 sinyal | ✓ |
| system_logs | 136 KB | — | Sistem logu |
| pipeline_events | 96 KB | — | Pipeline izleme |
| export_jobs | 80 KB | 7 job | ✓ |
| enrichment_checkpoints | 32 KB | 1 kayıt | ISRC cursor 600'de donmuş ⚠️ |
| **artist_genres** | 32 KB | **0** | **Tamamen boş** ✗ |
| car_sessions | 24 KB | 0 | Araç session yok |
| playlist_track_events | 40 KB | 0 | Boş |

### play_events Neden 119 MB?

play_events satırı başına **420 byte** — bu çok yüksek. Neden?

```
raw_track_name    TEXT  → "And This Is Another Dri:m"   (~30 byte)
raw_artist_name   TEXT  → "Crows in the Rain"           (~20 byte)
spotify_track_uri TEXT  → "spotify:track:2oW85y..."     (~40 byte)
```

"Crows in the Rain" bir kullanıcıda 123 kez çalınmışsa bu metin DB'de **123 kez** yazılı duruyor. `tracks` tablosunda bu bilgi **bir kez** var — ama `play_events` bunu her satırda tekrarlıyor. Bu mimari hatanın somut maliyeti:

- 50 MB tablo verisi + **70 MB index** = 119 MB
- `play_events_dedup_idx` tek başına **19 MB** — çünkü `spotify_track_uri` TEXT'i index içinde de tekrar tutuyor

Yeni tasarımda `play_events` sadece `track_id` (UUID, 16 byte) tutacak. Satır başı maliyet 420 → **~100 byte** olur. 4× küçülme.

### Hangi ZIP'ten Ne Geldi

| ZIP | Yüklenme | Gelen Veri | Durum |
|---|---|---|---|
| Streaming History (1. yükleme) | 23 Haz 07:57 | 123.657 play event, 11.227 track | `completed` ✓ |
| Streaming History (2. yükleme) | 25 Haz 07:30 | 12.122 event zaten vardı — dedup devreye girdi | `completed` ✓ |
| **Account Data** | 29 Haz 09:18 | 2.660 liked şarkı, inferences, wrapped_2025, sound_capsule | `completed` ✓ |
| Technical Log #1 | 29 Haz 09:43 | 4 sinyal yazıldı, shuffle_behavior'da takıldı | `failed / manually_stopped` |
| Technical Log #2 | 29 Haz 09:53 | Tekrar yükleme | `completed` ✓ |
| Technical Log #3 | 29 Haz 10:04 | Tekrar yükleme | `completed` ✓ |

### user_export_signals İçeriği

| Sinyal | Kaynak | Ne var |
|---|---|---|
| `inferences` | Account Data | 200+ Spotify reklam etiketi (müzik filtreli) |
| `wrapped_2025` | Account Data | 2025 dinleme özeti: süre, mood, aylık rank |
| `sound_capsule` | Account Data | Haftalık kapsüller, Türkiye ortalaması |
| `daylist_aggregate` | Technical Log | Zaman × ruh hali × tür dağılımı |
| `home_section_categories` | Technical Log | Spotify'ın bu kullanıcıya sunduğu kategoriler |
| `on_repeat` | Technical Log | Tekrar dinleme örüntüleri |
| `playlist_created` | Technical Log | Playlist oluşturma tarihleri (7 kayıt) |

---

## Bölüm 2: Worker Sistemi — Tam Akış Analizi

### Genel Mimari

Worker bir Python uygulaması, Railway'de çalışıyor. Supabase DB'ye bağlı. İki kuyruk var:

- **export_queue** — kullanıcı ZIP yüklediğinde buraya mesaj düşer
- **metadata_enrichment_queue** — export bittikten sonra ISRC/genre işleri buraya gider

Worker sürekli döngüde bu kuyruklara bakar. Mesaj gelince işler, biter, tekrar bakar.

---

### ZIP Tipi 1: Streaming History

**Tetikleyici:** Kullanıcı Spotify Extended Streaming History ZIP'ini yükler.

```
Kullanıcı ZIP yükler (tarayıcı → Supabase Storage)
        ↓
Frontend → export_queue'ya mesaj gönderir:
  {"jobId": "...", "userId": "...", "path": "user_id/job_id.zip"}
        ↓
Worker mesajı alır → process_export() başlar
```

**Aşama 1 — İdempotency kontrolü**
Worker önce DB'ye sorar: "Bu job daha önce tamamlandı mı?" Evet ise mesajı siler ve devam etmez. Eğer `processing` durumundaysa ama 15 dakikadan eski ise "stale" sayar ve yeniden işler. Bu sayede aynı ZIP iki kez gönderilse bile çift kayıt olmaz.

**Aşama 2 — ZIP indir ve ZIP tipini tespit et**
```
Railway → Supabase Storage → ZIP indirir (egress maliyeti burada)
ZIP açılır → zip_detect.py devreye girer
```

`zip_detect.py` içerik tabanlı güven skoru sistemi kullanır:
- Dosya adında `StreamingHistory_` görürse +2 puan
- Dosya içinde `ts`, `ms_played`, `spotify_track_uri` alanlarını görürse +3 puan
- Eşik: 3 puan → "streaming_history" tipi doğrulandı
- Bu sayede ZIP'in adı değiştirilmiş olsa bile (`music_data.zip` gibi) doğru tespit edilir

**Aşama 3 — JSON'ları akış halinde oku**
```python
ijson.items(fp, "item")  # satır satır okur, tümünü belleğe almaz
```
130 MB ZIP'in tüm JSON'larını tek seferde belleğe çekmez. Her event birer birer gelir. Bu bellek açısından doğru yapılmış.

**Aşama 4 — Her event için filtreler**

Ham JSON kaydı şöyle gelir:
```json
{
  "ts": "2024-12-10T14:29:24Z",
  "platform": "windows",
  "ms_played": 311976,
  "ip_addr": "88.240.177.244",
  "master_metadata_track_name": "And This Is Another Dri:m",
  "master_metadata_album_artist_name": "Crows in the Rain",
  "spotify_track_uri": "spotify:track:2oW85yhpothUAoY4DbtWFh",
  "reason_start": "trackdone",
  "reason_end": "logout",
  "shuffle": true,
  "skipped": false,
  "offline": false,
  "incognito_mode": false,
  ...
}
```

Sırasıyla şunlar yapılır:

1. **`strip_sensitive()`** — `ip_addr` kaldırılır, asla DB'ye gitmez
2. **`is_valid_play()`** — `ms_played < 5000` ise (5 saniyeden kısa) atılır
3. **`deduplicate()`** — aynı `(ts, uri)` çifti tekrar gelirse atılır
4. **`normalize_event()`** — 25 alanlı ham kayıt 17 alanlı play_events formatına dönüştürülür

Ham kayıtta 25 alan var, bunlardan **atılanlar:**
| Alan | Neden atıldı |
|---|---|
| `ip_addr` | Hassas kişisel veri, KVKK |
| `platform` (cihaz: "windows") | Yerine sabit `"spotify"` yazılıyor |
| `offline_timestamp` | `offline` boolean yeterli |
| `master_metadata_album_album_name` | Albüm adı tutulmuyor (⚠️ ileride lazım olabilir) |
| `audiobook_chapter_uri/title` | Şimdilik kullanılmıyor |

**Asıl sorun burada:** `raw_track_name`, `raw_artist_name`, `spotify_track_uri` her satıra yazılıyor. Aynı şarkının 123 farklı çalınması → bu 3 TEXT alanı 123 kez DB'ye gidiyor.

**Aşama 5 — Batch insert (500'lük gruplar)**
```
123.657 event ÷ 500 = ~248 HTTP çağrısı (Railway → Supabase)
Her 5.000 event'te bir export_jobs ilerleme güncellemesi
```
Her HTTP çağrısı egress. Bu fazla.

**Aşama 6 — DB içi RPC'ler (iyi tasarlanmış)**
```sql
-- insert_tracks_from_play_events():
-- play_events'teki benzersiz spotify_track_uri'lerden tracks oluştur
-- 11.227 URI → 11.227 satır tracks tablosuna (bir kez, dedup'lı)

-- match_play_events_to_tracks():
-- play_events.track_id = NULL olanları tracks.spotify_id ile eşleştir
-- 122.996 event track_id aldı
```
Bu iki adım tamamen DB içinde çalışır, Railway'e veri gitmez. Doğru yaklaşım.

**Aşama 7 — Temizlik + enrichment kuyruğu**
ZIP Storage'dan silinir. metadata_enrichment_queue'ya `isrc_backfill` mesajı atılır.

---

### ZIP Tipi 2: Account Data

**Tetikleyici:** Kullanıcı Spotify Account Data ZIP'ini yükler.

ZIP tipi tespitinden sonra `_process_non_streaming_export()` → `process_account_data()` çağrılır.

**Hangi dosyalar işlenir:**

| Dosya | İşlem | Hedef tablo |
|---|---|---|
| `YourLibrary.json` | Beğenilen şarkıları al | `liked_songs_events` |
| `Inferences.json` | Müzik etiketlerini filtrele, demografi at | `user_export_signals` |
| `Wrapped2025.json` | JSONB olarak sakla | `user_export_signals` |
| `YourSoundCapsule.json` | JSONB olarak sakla | `user_export_signals` |

**Hard-discard (parse bile edilmez):**
- `Identifiers.json` — e-posta, telefon
- `UserAttributes.json` — doğum tarihi, cinsiyet
- `AdsIdentitySecondPartyIdentifiers.json` — reklam kimlikleri
- `Identity.json` — kullanıcı tanımlayıcılar

Bu dosyalar ZIP içinde görülür görülmez sessizce atlanır, içerik okunmaz.

**Hata mekanizması:**
Bir dosya başarısız olursa diğerleri işlenmeye devam eder. Tüm sayımlar toplandıktan sonra export_jobs güncellenir. ZIP hata durumunda silinmez — yeniden yükleme yapılabilir.

---

### ZIP Tipi 3: Technical Log

**Tetikleyici:** Kullanıcı Spotify Technical Log ZIP'ini yükler. (~213 dosya, ama çoğu telemetri çöpü)

ZIP tipi tespiti için `_TECHLOG_NAMES` listesi kullanılır (9 dosya adı). Güven skoru eşiği geçilmezse `unknown` → `failed`.

**Bilinen sorun:** Bazı Spotify versiyonlarında `DaylistGenerated.json` top-level obje olarak geliyor (`{}`), parser sadece dizi bekliyordu → skor 2'de kalıyor → `unknown` → `failed`. `469eac5` commit'i ile düzeltildi.

**Hangi dosyalar işlenir:**

| Dosya | İşlem | Hedef tablo |
|---|---|---|
| `AddedToCollection.json` | Beğeni ekleme event'leri | `liked_songs_events` |
| `RemovedFromCollection.json` | Beğeni kaldırma event'leri | `liked_songs_events` |
| `DaylistGenerated.json` | Aggregate: zaman×ruh hali dağılımı | `user_export_signals` |
| `OnRepeatContents.json` | Tekrar örüntüsü | `user_export_signals` |
| `CarDetectionEvent.json` | Connect/disconnect çiftleri → süre hesapla | `car_sessions` |
| `HomeSectionResponse.json` | Spotify kategori başlıkları | `user_export_signals` |
| `ShuffleSequenceEvent*.json` | Aggregate shuffle davranışı | `user_export_signals` |
| `AddedToPlaylist.json` | Playlist ekleme event'leri | `playlist_track_events` |

**Hard-discard:** `DeviceIdentifier.json` — Google Advertising ID, Android ID

**~185 dosya otomatik atlanır** (Supabase iç cache, audio engine, auth, Bluetooth, DRM telemetrisi — Rosso için sıfır değer).

---

### Enrichment Pipeline (export sonrası)

Export tamamlandıktan sonra metadata_enrichment_queue devreye girer. Akış:

```
export tamamlandı
        ↓
metadata kuyruğuna "isrc_backfill" mesajı atılır
        ↓
ISRC Backfill (run_isrc_backfill):
  - Checkpoint'ten kaldığı yerden devam eder (cursor tabanlı)
  - tracks WHERE isrc IS NULL AND spotify_id IS NOT NULL
  - Spotify GET /v1/tracks/{id} — tekil çağrı (batch endpoint Dev Mode'da 403)
  - ISRC bulunursa tracks tablosu güncellenir
  - Bulunamazsa isrc_lookup_failed_at işaretlenir (bir daha denenmez)
  - Kota tükenirse son başarılı track'e kadar checkpoint ilerler, kalan atlanmaz
        ↓
Kota tükenmemişse ve yeni ISRC üretildiyse:
  metadata kuyruğuna "enrich_genres" mesajı atılır
        ↓
Genre Enrichment:
  - ISRC'si olan, genres=NULL track'leri al
  - Apple Music API → 25'lik batch ISRC sorgusu
  - genres alanı doldurulur
```

**Mevcut sorun:** 9.348 track'in ISRC'si yok. Spotify günlük limiti dolunca Retry-After ~47.677 saniye (~13 saat) dönüyor. Her yeniden başlamada kuyruğa yeni mesaj ekleniyor → kuyruk şişiyor. 29 Haziran 12:05'te bir dakikada 14 mesaj eklendi. Kuyruk 29 Haziran akşamı manuel temizlendi.

---

### Güvenlik ve Hata Mekanizmaları

**İdempotency (çift işleme önleme):**
- Export job kontrolü: `completed/failed` ise tekrar işleme
- Stale detection: 15 dakikadan eski `processing` → yeniden işlenir
- DB unique index: `(user_id, played_at, spotify_track_uri)` — aynı kayıt iki kez insert edilemez
- Recovery guard: `recovery_queued_at` damgası — 30 dk içinde kurtarılmış job tekrar kurtarılmaz

**Kişisel veri koruması:**
- `ip_addr` kod içinde `_SENSITIVE_KEYS` ile kalıcı olarak filtrelendi — hiçbir zaman DB'ye gitmiyor
- `Identifiers.json`, `UserAttributes.json`, `DeviceIdentifier.json` — parse bile edilmiyor
- `Inferences.json`'da demografik etiketler (yaş, cinsiyet hedeflemesi) filtreleniyor, yalnızca müzik etiketleri saklanıyor
- İşlenen ZIP Storage'dan siliniyor — ham kişisel veri sunucuda tutulmuyor

**Batch hata toleransı:**
- Bir batch başarısız olursa diğerleri devam eder
- `ConnectionTerminated` gelirse HTTP client yenilenir ve aynı batch tekrar denenir
- Her hata `error_count` sayacına eklenir ama işi durdurmaz

**Heartbeat:**
- Uzun batch'lerde her 5.000 event'te `updated_at` yenilenir
- Böylece stale detection yanlışlıkla aktif bir job'ı durdurmaz

---

## Bölüm 3: Mevcut Sorunlar ve Verimlilik Analizi

### Sorun 1 — play_events Normalizasyon Eksikliği (kritik)

Tablo 119 MB, bunun büyük kısmı text tekrarı. Şu an `track_id` dolu olan 122.996 satırda `raw_track_name` + `raw_artist_name` + `spotify_track_uri` gereksiz yere tutuluyor — bu bilgiler `tracks` tablosunda zaten var.

**Rakamsal etki:** 3 TEXT alan × 122.996 satır ≈ **18-20 MB gereksiz veri**

### Sorun 2 — Index Şişkinliği

7 index, toplamda 70 MB (tablo verisinden büyük):

| Index | Boyut | Gerekli mi? |
|---|---|---|
| `play_events_dedup_idx` (uri TEXT dahil) | 19 MB | Gerekli ama URI kaldırılınca küçülür |
| `idx_play_events_user_platform_time` | 11 MB | Platform tek değer (spotify) — neredeyse işlevsiz |
| `idx_play_events_user_time` | 8.8 MB | Gerekli |
| `idx_play_events_music` | 8.8 MB | user_time ile %99 örtüşüyor — gereksiz |
| `idx_play_events_unmatched` | 8.8 MB | Enrichment bittikten sonra değersiz |
| `play_events_pkey` | 8.2 MB | Zorunlu |
| `idx_play_events_track_time` | 6.5 MB | Gerekli |

Kaldırılabilecek: `user_platform_time` + `idx_music` ≈ **~20 MB**

### Sorun 3 — Podcast Verisinin Karışıklığı

661 podcast event `play_events` tablosunda duruyor. `episode_name`, `episode_show_name`, `spotify_episode_uri` kolonları 122.996 müzik kaydında NULL. Ayrı tabloya taşınması düzgün olur.

### Sorun 4 — ISRC Döngüsü

9.348 track ISRC bekliyor. Spotify günlük limit → 13 saat bekleme → worker her restart'ta yeni kuyruk mesajı → sonsuz döngü. Kota tamamen tükenmiş durumda.

**Çözüm yolu:** Spotify `GET /artists/{id}` endpoint'i ISRC gerektirmeden genre döndürüyor. Tüm 11.227 track'in `spotify_id`'si var, artist ID'si üzerinden genre çekilebilir. ISRC backfill tamamen devre dışı bırakılabilir.

### Sorun 5 — Aşırı Egress

Her ZIP yüklemesinde:
- ZIP: Railway → Storage indirme (egress)
- Batch insert: ~248 HTTP çağrısı (Railway → Supabase, her biri 500 satır)
- İşlem sırasında her 5.000 event'te progress update (fazladan HTTP)

Yeni tasarımda önce `tracks` upsert (URI → tek satır), sonra `play_events`'e sadece UUID yazılırsa batch boyutu küçülür, satır başı veri azalır.

---

## Bölüm 4: Önerilen Yeni DB Tasarımı

### play_events (yeni — tam yalın)

```
played_at     TIMESTAMPTZ NOT NULL
user_id       UUID NOT NULL
track_id      UUID NOT NULL  ← zorunlu, raw alanlar yok
ms_played     INTEGER NOT NULL
skipped       BOOLEAN
shuffle       BOOLEAN
offline       BOOLEAN
incognito     BOOLEAN
reason_start  TEXT
reason_end    TEXT
conn_country  TEXT
```

`raw_track_name`, `raw_artist_name`, `spotify_track_uri` — tamamen kaldırılıyor.

Dedup index yeni haliyle: `UNIQUE(user_id, played_at, track_id)` → UUID+timestamp+UUID = **~40 byte** (şu an 19 MB olan index 1-2 MB'a iner).

### podcast_events (yeni tablo)

```
played_at           TIMESTAMPTZ NOT NULL
user_id             UUID NOT NULL
ms_played           INTEGER NOT NULL
episode_name        TEXT
episode_show_name   TEXT
spotify_episode_uri TEXT
skipped             BOOLEAN
offline             BOOLEAN
```

### Worker akışı değişikliği

Şu an: JSON oku → play_events'e raw_track_name ile yaz → sonra tracks oluştur → sonra track_id doldur (3 adım)

Yeni: JSON oku → önce tracks'e URI+isim upsert et → ID al → play_events'e sadece track_id yaz (2 adım, daha az veri taşınır)

### Migration Planı

```
supabase/migrations_old/   ← mevcut 25 migration (dokunulmaz, tarihsel)
supabase/migrations/       ← yeni, temiz 8 migration
  0001_core_schema.sql     — tracks, play_events (yalın), export_jobs, playlists
  0002_queues.sql          — pgmq kuyrukları + RPC wrapper'ları
  0003_rpc_pipeline.sql    — insert_tracks + match_events RPC'leri (güncellenmiş)
  0004_analytics_rpc.sql   — tüm analytics RPC'leri (track_id bazlı)
  0005_export_v2_tables.sql — liked_songs_events, user_export_signals, podcast_events, car_sessions
  0006_enrichment.sql      — enrichment_checkpoints, cron job'ları
  0007_security.sql        — RLS politikaları
  0008_storage.sql         — bucket + storage politikaları
```

---

## Bölüm 5: Temizlik Geçmişi (29 Haziran)

- 1 adet sıkışmış `processing` job → `failed/manually_stopped` yapıldı
- 20 adet birikmiş `isrc_backfill` mesajı (msg_id 150015–150040) silindi
- Her iki kuyruk **0 mesaj** — Railway idle, kota tüketmiyor

### ISRC Durumu

| Metrik | Değer |
|---|---|
| Toplam track | 11.227 |
| ISRC var | 1.879 (%16.7) |
| ISRC eksik | 9.348 (%83.3) |
| Cursor son konumu | 600 track (25 Haziran 11:00'de dondu) |

Öneri: ISRC backfill tamamen kaldırılsın, genre için `artists/{id}` yolu kullanılsın.
