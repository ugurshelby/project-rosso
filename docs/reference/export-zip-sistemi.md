# Export Sistemi — Referans Notu

> **Amaç:** Bu doküman, Rosso'nun Spotify ZIP export sistemini — Next.js upload
> katmanını ve Python worker servisini — tek bir yerden belgeler.
> Her export sistemi değişikliğinde bu dosya güncellenir.
> Claude Code ve diğer agentlar için bağlam dosyasıdır.
>
> **Son güncelleme:** 2026-07-28 (ZIP-sonrası anında recap+taste tetikleme).
> Önceki: 2026-07-19 (FAZ EXPORT-V2 kapanışı — karne + export_type +
> gerçek-veri doğrulaması)

---

## Upload Mimarisi (2026-06-30 itibarıyla)

### Akış

```
Browser
  │
  ├─ POST /api/export/upload  {fileName, fileSize, fileType}
  │    └─ export_jobs kaydı aç (status: queued)
  │    └─ createSignedUploadUrl → {jobId, signedUrl, path, token}
  │
  ├─ supabase.storage.uploadToSignedUrl(path, token, file)
  │    └─ ZIP doğrudan Supabase Storage'a gider (Vercel'den GEÇMEZ)
  │
  └─ POST /api/export/queue  {jobId}
       └─ export_jobs.status = 'queued' → Railway cron tarafından işlenir
```

### Neden bu mimari?

Vercel App Router route'larında **4.5 MB body limiti** var. ZIP dosyaları
bunu aşıyor. Çözüm: browser ZIP'i Supabase Storage'a **signed URL** üzerinden
direkt yükler, Vercel'den geçmez.

### Kritik: pgmq KALDIRILDI (2026-06-30)

Kuyruk artık `export_jobs.status = 'queued'` DB alanıdır. pgmq / `export_queue_send`
RPC'si yoktur. Worker 2 dk'da bir tabloyu poll eder: `status='queued'` olan ilk
işi alır, işler, `completed`/`failed` yapar.

### ZIP-sonrası ANINDA recap+taste tetikleme (2026-07-28)

Bir ZIP `completed` olduğunda `cron/export.py`, o kullanıcının recap+taste'ini
HEMEN üretir (`post_import_refresh.refresh_after_import`). Böylece yeni kullanıcı
(ör. Yankı, 3. organik) ZIP yükleyip **hemen dolu dashboard** görür — günlük
`recap_refresh`/`taste_refresh` cron'unu beklemez. İzole: tetikleme hatası
export'u BOZMAZ (export zaten bitti, veri DB'de; gece cron yedek katman).
Tek-kullanıcı fonksiyonları: `refresh_user_taste(p_user_id)` RPC + Python
`refresh_user_recaps(client, user_id)`. (Genre vektörü `log(0)` bug'ı bu tetikleme
sırasında açığa çıktı → migration 0142 ile düzeltildi.)

---

## Worker Nerede Çalışıyor (2026-06-30 itibarıyla — Cron-Tabanlı Mimari)

Python worker servisi Railway'de **3 ayrı servis** olarak çalışıyor:

| Servis | Komut | Frekans | Görev |
|--------|-------|---------|-------|
| `health-web` | `uvicorn app.health:app` | 7/24 sürekli | `GET /health` 200 döner |
| `export-cron` | `python -m app.cron.export` | Her 2 dk | 1 queued export işler |
| `enrichment-cron` | `python -m app.cron.enrichment` | Her 15 dk | 50 track'e genre yazar |

**Mimari ilkesi:** Sonsuz loop yok. Her cron iş yapıp **çıkar**. Bellekte kritik state
tutulmaz — kota durumu `api_cooldowns` tablosunda yaşar. Stale job recovery export cron
başında otomatik çalışır (`processing` + 15 dk → `queued`'a döner).

**Railway servis bilgisi:**
- Proje: `project-rosso`
- Builder: Dockerfile (Root Directory: `/worker`)
- Branch: `feature/phase-5` (auto-deploy aktif)
- Kurulum detayı: `worker/RAILWAY.md`

**Bunun anlamı:** `worker/` altında kod değişikliği yapıp `git push`
yapıldığında Railway otomatik olarak yeni image build edip deploy ediyor.
Lokal test hâlâ mümkün ve faydalı (hızlı iterasyon için), ama production
davranışı her zaman Railway loglarından doğrulanmalı.

---

## Genişletilmiş Export Mimarisi — 3 ZIP Tipi (2026-06-28)

### Neden 3 ZIP?

Spotify GDPR export talebi açıldığında 3 ayrı ZIP gelir, farklı gecikmelerde:

| ZIP Tipi | Gelme Süresi | İçerik |
|---|---|---|
| `streaming_history` | ~1 gün | StreamingHistory_music_*.json |
| `account_data` | ~4-5 gün | Library, Playlist, Wrapped, SoundCapsule, Inferences |
| `technical_log` | ~4-5 gün | AddedToCollection, DaylistGenerated, CarDetection vb. |

### Akıllı Tip Tespiti (Yol C)

Kullanıcı aynı drop zone'a herhangi bir ZIP atar. Worker, ZIP içindeki dosya isimlerini tarayarak tipi otomatik belirler:

```python
def detect_zip_type(namelist):
    basenames = {n.rsplit("/", 1)[-1] for n in namelist}

    if any(b.startswith("StreamingHistory_music") for b in basenames):
        return "streaming_history"

    if basenames & {"Inferences.json", "YourLibrary.json", "Wrapped2025.json"}:
        return "account_data"

    if basenames & {"AddedToCollection.json", "DaylistGenerated.json",
                    "CarDetectionEvent.json"}:
        return "technical_log"

    return "unknown"
```

`export_jobs.export_type` alanına yazılır; tip bazlı parser seçilir.

### Whitelist — İşlenecek Dosyalar (Tip Bazında)

**streaming_history:**
- `StreamingHistory_music_*.json` (mevcut pipeline)

**account_data:**
- İşle: `Inferences.json`, `YourLibrary.json`, `Playlist1.json`, `Wrapped2025.json`, `YourSoundCapsule.json`
- Hard-discard: `Identifiers.json`, `Identity.json`, `UserAttributes.json`, `AdsIdentitySecondPartyIdentifiers.json`
- Geri kalan: ATLA

**technical_log:**
- İşle: `AddedToCollection.json`, `RemovedFromCollection.json`, `AddedToPlaylist.json`, `AddToPlaylist.json`, `PlaylistCreated.json`, `DaylistGenerated.json`, `OnRepeatContents.json`, `ShuffleSequenceEvent*.json`, `CarDetectionEvent.json`, `HomeSectionResponse.json`
- Hard-discard: `DeviceIdentifier.json`
- Geri kalan (~160 dosya): ATLA

**unknown:** Job `failed` statüsüne geçer, kullanıcıya bildirim gösterilir.

### Yeni DB Tabloları

```sql
liked_songs_events    -- AddedToCollection + RemovedFromCollection
  (id, user_id, spotify_uri, event_type: 'liked'|'unliked', occurred_at, import_job_id)

playlist_track_events -- AddedToPlaylist + AddToPlaylist
  (id, user_id, track_uri, playlist_uri, added_at, platform, import_job_id)

car_sessions          -- CarDetectionEvent (connect/disconnect çifti)
  (id, user_id, connected_at, disconnected_at, duration_seconds, import_job_id)

user_export_signals   -- Wrapped2025, SoundCapsule, Inferences, Daylist, OnRepeat vb.
  (id, user_id, signal_source, signal_data JSONB, imported_at, export_job_id)
  -- Upsert: aynı user_id + signal_source için yeni import eskiyi override eder
```

```sql
-- export_jobs tablosuna ekleme:
ALTER TABLE export_jobs ADD COLUMN export_type TEXT;
-- 'streaming_history' | 'account_data' | 'technical_log' | 'unknown'
```

### Güvenlik Kapısı

Hard-discard dosyaları içerik okunmadan silinir. Log'a yalnızca `"discarded: {filename}"` yazılır. Bu dosyaların listesi worker kodunda sabit (env/config ile değiştirilemez).

### İçe Aktarım Karnesi + export_type (2026-07-19, FAZ EXPORT-V2 kapanışı)

`run_one_export` artık her job'da şunları döndürür ve `cron/export.py` bunları
`export_jobs`'a yazar:

| Kolon | Anlam |
|---|---|
| `export_type` | `detect_zip_type` sonucu (`streaming_history`/`account_data`/`technical_log`/`mixed`; reddedilen `unknown` da failed job'a yazılır) |
| `matched_events` | DB'ye gerçekten yazılan kayıt sayısı — play_events + podcast_events + yan-veri tabloları (liked/playlist-event/car-session/signal) |
| `skipped_events` | Okunup YAZILMAYAN event sayısı (geçersiz/duplicate/track eşleşmeyen) + yan-veri parse hataları |
| `total_events`/`processed_events` | Streaming'de play event sayısı (eski davranış); saf yan-veri ZIP'lerinde yazılan kayıt toplamı — UI başarılı hesap-verisi işini "0 olay" diye göstermesin |
| `genre_pending` | Artık yalnız gerçekten yeni track yazıldıysa `true` — yan-veri ZIP'i tür kuyruğuna girmez |

ZIP Storage'dan silindikten sonra "ZIP'te ne vardı?" sorusunun kanıtı bu
kolonlardır (FAZ RECAP-DAKIKA'nın son açık maddesi bununla kapandı).

### Gerçek-veri doğrulaması + basit-format kararı (2026-07-19)

Parser'lar Efendim'in GERÇEK Account Data + Technical Log dosyalarıyla kuru
çalıştırıldı (DB'siz): Account 2.660 beğeni + 5.653 playlist olayı + 3 sinyal,
Techlog 202 beğeni + 1.965 playlist olayı + 114 araba seansı + 5 sinyal —
**sıfır hata**; tüm `on_conflict` hedefleri canlı DB unique index'leriyle birebir.

**Bilinçli tasarım kararı:** Gerçek Account Data ZIP'i içinde `StreamingHistory_music_*`
dosyaları da gelir ama bunlar **basit formattadır** (`artistName/endTime/msPlayed/trackName`
— `spotify_track_uri` YOK). URI'siz kayıt track kataloğuna hiçbir zaman
eşleşemez; asıl dinleme kaynağı Extended Streaming History ZIP'idir. Bu yüzden
`detect_zip_type` içerik-kanıt eşiği bu dosyaları streaming saymaz → ZIP
`account_data` olarak işlenir, basit-format geçmiş bilinçli olarak yok sayılır
(çöp "eşleşmedi" kayıtları üretmek yerine). Spotify günün birinde account
ZIP'ine extended format koyarsa tespit otomatik `mixed`'e döner ve iki akış da
işlenir — ek kod gerekmez.

### Özellik Kilidi

Account Data ve Technical Log ZIP'leri geç geldiği için UI'da özellik kilidi sistemi devrededir. Kaynak: `src/lib/phase/read.ts` (`ROUTE_CAPABILITY`, `isRouteUnlocked`, `shouldShowPhasePanel`) — ayrı bir harita dosyası yok, kilit mantığı doğrudan bu modülde.

### Ürüne bağlanmış olan yüzeyler (2026-08-12 ölçümü)

FAZ EXPORT-ENTEGRASYON planında uzun süre "hangi ekranda kullanılacağı
bağlayıcı karara bağlanmadı" notu vardı — ölçüldü, bu artık **doğru değil**,
veri zaten iki koldan tüketiliyor:

- **KVKK "verilerimi indir" API'si:** `/api/account/export-data` →
  `src/lib/account/data-export.ts` (`DIRECT_TABLES`: `liked_songs_events`,
  `playlist_track_events`, `car_sessions`, `user_export_signals`,
  `podcast_events`) — GDPR Art. 20 / KVKK m.11 veri taşınabilirliği paketi.
- **Ürün ekranları:** `car_sessions` → recap Manifesto kartı
  (`manifesto-card.tsx`); `liked_songs_events`/`playlist_track_events` →
  `/playlists/liked` ve `/playlists/[id]` sayfaları.

Kalan gerçek boşluk varsa (ör. `technical_log` verisinin hiç UI'ye
çıkmaması) yeni bir ölçümle ayrıca doğrulanmalı — bu not "tamamen bitti"
demiyor, yalnız "sıfırdan başlanacak" varsayımının yanlış olduğunu belgeliyor.

---

## ZIP Doğrulama ve Dayanıklı Parser (2026-06-25)

### Felsefe

ZIP'in dosya adı veya alt klasör yapısı ne olursa olsun, **içerik formatı
geçerliyse işlenir; geçerli değilse sessizce atlanır, sistem patlamaz.**

### Nasıl çalışıyor?

`classify_zip_entry(name)` → dosya adına göre hızlı sınıflandırma:
- `Streaming_History_*` veya `StreamingHistory_*` → `"streaming"` (doğrudan işle)
- Adı bilinmeyen `.json` → `"unknown_json"` (içerik taramasına gönder)
- `identity.json` → `"identity"` (işlenmez, güvenlik)
- Diğer → `"ignore"`

`_iter_streaming_events(zf)`:
- `"streaming"` dosyalar → direkt parse
- `"unknown_json"` dosyalar → ilk JSON item okunur; `ts`, `ms_played`,
  `master_metadata_track_name`, `spotify_track_uri` vb. alanlardan
  **herhangi biri** varsa streaming kabul edilip işlenir
- Bozuk veya parse edilemeyen dosyalar `try/except` ile atlanır

### Ne zaman güncellenir?

Spotify yeni bir export format veya alan ekleyince `_STREAMING_SIGNAL_KEYS`
setine yeni alanlar eklenir. Minimum 1 alan eşleşmesi yeterli — set genişletmek
güvenli (false-positive riski düşük, false-negative riski sıfıra yakın).

---

## Geçmişte Çözülen Sorunlar (Bağlam İçin)

Bu bölüm "ne oldu, neden oldu" bağlamı için — agentlar yeni bir worker
sorunuyla karşılaştığında burada benzer bir desen olup olmadığını
kontrol edebilir.

### 1. Export timeout → Spotify lookup export'tan kaldırıldı (2026-06-30)
Büyük ZIP (~11K track) yüklenince cron SIGKILL'le ölüyordu. Kök neden:
`run_one_export` içinde her track için Spotify API çağrısı (11K × 1.5sn ≈
4.5 saat). Çözüm: lookup export'tan çıkarıldı; `spotify_artist_ids = None`
doğrudan yazılır. Genre enrichment Deezer + Last.fm'e geçildi (Spotify
23 saatlik 429 kotası). **Stale-job recovery** export cron başına eklendi
(15 dk `processing` → `queued`'a döner).

### 2. `insert_tracks_batch` RPC — kolon referansı belirsizliği (42702) (2026-06-30)
`RETURNS TABLE(spotify_id TEXT, ...)` OUT-değişkeni fonksiyon gövdesindeki
`spotify_id` kolon referanslarını gölgeliyordu. Migration 0016 `#variable_conflict use_column`
pragma'sıyla çözüldü.

### 3. Last.fm env var isim uyuşmazlığı (2026-06-30)
`.env.local` / Railway'de `LAST_FM_API_KEY`, config `LASTFM_API_KEY` okuyordu.
Sessizce boş kalıyordu. `config.py` artık her iki ismi de deniyor.

### 4. Railway başlangıçta yanlış build edildi (tarihsel)
Root Directory boş bırakılmıştı; Railway Next.js olarak build etti.
`/worker` set edilince düzeldi. Yeni Railway servisi kurulurken ilk kontrol.

---

## Şu An Bilinen Sınırlamalar

- **Worker tek instance.** Railway'de şu an bir replica. Birden fazla kullanıcı
  aynı anda ZIP yüklerse sıraya girerler. Mevcut kullanıcı sayısında sorun yok.

- **Genre enrichment devam ediyor.** 15 dk'da 50 track işleniyor. ~11K track için
  ~2.3 gün bekleniyor. Kota duvarı yok.

- **`.env` ile Railway env değişkenleri arasında tutarlılık.** Yeni değişken
  eklenince her iki yerde güncellenmesi şart. `LAST_FM_API_KEY` örneği bunu gösterdi.

---

## Worker'a Dokunurken Genel Dikkat Noktaları

- **Cron'lar iş yapıp çıkar.** Sonsuz loop yok. Her `python -m app.cron.*` tek bir
  batch işler ve çıkar. Loop mantığı Railway'de (her N dakika tetikler).

- **Kota durumu DB'de.** `api_cooldowns` tablosuna bak. 429 gelirse `blocked_until`
  yazılır; bir sonraki cron cooldown'ı görünce API'ye dokunmaz. Sleep yok.

- **`pipeline_runs` tablosu detaylı log.** Railway stdout kısa (1-3 satır).
  Ayrıntı için `pipeline_runs` sorgula: `outcome`, `processed`, `error`, `details`.

- **Railway log "error" severity yanıltıcı.** stdout/stderr karışımı — içeriğe bak,
  etikete değil.

---

## İlgili Dokümanlar

| Dosya | İçerik |
|---|---|
| `docs/reference/spotify-veri-yonergesi.md` | Tüm ZIP dosyaları, seçim kararları, API açıklamaları, DB yapısı |
| `docs/reference/veri-ozellik-kilit-haritasi.md` | Hangi veri → hangi özelliği açar, özellik kilidi tabloları |
| `docs/reference/2026-06-28-spotify-export-veri-rehberi.md` | Tam dosya dizini ve damgalar (Bölüm 5) |

---

## Bu Dosyanın Kullanım Amacı

Bu doküman bir görev listesi değil, bir hafıza notu. Worker ile ilgili
yeni bir konuşma başladığında veya yeni bir agent worker koduna
dokunacağında, "bugün buraya nasıl gelindi" sorusuna hızlı cevap vermek
için var. Yeni bulgular veya çözülen noktalar oldukça bu dosyanın
güncellenmesi, ileride aynı hataların tekrar keşfedilmesini önleyebilir.
