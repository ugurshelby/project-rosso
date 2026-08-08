# Rosso Worker — Yeniden Kurgu (Cron-Tabanlı, Durumsuz, Kendini İdare Eden)

> Tasarım tarihi: 2026-06-29 · Branch: `feature/phase-5`
> Karar: Brownfield baştan kurgu — yeni Supabase (`jcnkhyqxvufctjzvxrcp`), 9 migration uygulanmış
> Onay: Efendim, bölüm bölüm onayladı (Bölüm 1–4)

---

## 1. Amaç & Felsefe

Worker'ı **bir kez kurulup unutulan**, kendi sınırlarını bilen, sessiz ama izlenebilir,
kendini onaran bir sisteme dönüştürmek. Mevcut worker (`main.py` 840 satır) iç içe geçmiş
23 farklı recovery/quota/retry mekanizmasıyla izlenemez hale gelmiş. Çözüm: karmaşayı
**eklemek değil, silmek**.

### Tasarım ilkeleri

| İlke | Sonuç |
|---|---|
| **Durumsuzluk** | Bellekte kritik state TUTULMAZ. Her şey DB'de. Process restart bilgi kaybetmez. |
| **Sus, ama uyuma** | Limit dolunca beklemez; DB'ye damga vurup çıkar. Sleep yok, amansız retry yok. |
| **Kuyruk yok** | `export_jobs.status` zaten kuyruk. pgmq kaldırılır → kuyruk şişmesi imkânsız. |
| **Bağımsız modüller** | Export ve enrichment birbirini tetiklemez; biri çökse diğeri çalışır. |
| **İki katmanlı log** | Railway stdout kısa (1-3 satır/çalıştırma) + DB `pipeline_runs` detaylı/sorgulanabilir. |
| **Kullanıcıyı bekletme** | Export biter bitmez recap hazır; genre arka planda dolar. |

---

## 2. Mimari Değişim

### Eski (kaldırılıyor)
- `uvicorn` 7/24 ayakta, iki sonsuz loop (`_worker_loop` 5sn, `_metadata_loop` 30sn)
- Kota durumu Python belleğinde (`_spotify_quota_retry_at`) → restart'ta kayıp
- `_probe_spotify_quota`, `_recover_stale_jobs`, `_auto_trigger_pending_backfill` (600+ satır)
- pgmq iki kuyruk (`export_processing`, `metadata_enrichment_queue`)

### Yeni
```
Railway Cron #1 (her 2 dk)   → python -m app.cron.export
   "Bekleyen ZIP var mı? Varsa 1 tane işle, çık."

Railway Cron #2 (her 15 dk)  → python -m app.cron.enrichment
   "Cooldown bitti mi? Genre eksik var mı? 1 batch işle, çık."

Hafif FastAPI servisi (ayrı, opsiyonel) → /health (Railway healthcheck)
```

Cron job işi biter bitmez **process tamamen kapanır**. Bir sonraki tetiklemede her şey
DB'den okunur. Kaybolacak bellek state'i yoktur.

---

## 3. DB Tabanlı Kota & Cooldown (Amansız Retry'ın Kökten Çözümü)

### Yeni tablo: `api_cooldowns`
```sql
CREATE TABLE api_cooldowns (
  provider      TEXT PRIMARY KEY,    -- 'spotify' | 'deezer' | 'lastfm' | 'musicbrainz'
  blocked_until TIMESTAMPTZ,         -- bu ana kadar API'ye DOKUNMA
  reason        TEXT,                -- '429_quota' | 'auth_fail' | ...
  hit_count     INTEGER DEFAULT 0,   -- üst üste limit sayısı (gözlem)
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
-- RLS ON, yalnızca service_role
```

### Akış
```
enrichment cron tetiklenir
  1. cooldown.is_blocked('spotify')?
       EVET → "Kota kapalı, X dk kaldı" tek satır log, ÇIK (0 API çağrısı)
       HAYIR → devam
  2. Genre eksik track al → Spotify /artists/{id} çağır
  3a. 429 → blocked_until = now() + min(Retry-After, 6 saat); işlenenleri kaydet; ÇIK
  3b. Başarılı → genres yaz, cursor ilerlet; ÇIK
```

### Garantiler
- **Retry-After 13 saat dese bile** worker uyumaz — `blocked_until`'e cap'li tarih yazıp çıkar.
  6 saat sonra cron tekrar bakar; kota doluysa yine 6 saatlik damga. Worker hiçbir zaman
  sleep etmez, sadece "şimdi değil" der.
- Bu, `worker-retry-after-no-cap-bug` hafızasındaki kritik bug'ın kalıcı çözümüdür.
- pgmq kalktığı için "kota skip → yeniden kuyruğa mesaj" döngüsü (kuyruk şişmesi) imkânsız.

---

## 4. Modül Yapısı

```
worker/app/
├── cron/
│   ├── export.py          → ENTRY: bekleyen 1 ZIP'i işle, çık
│   └── enrichment.py      → ENTRY: cooldown bak → 1 genre batch, çık
├── pipeline/              (YENİ)
│   ├── export_runner.py   → ZIP → tracks → play_events (tüm akış)
│   └── genre_runner.py    → Spotify /artists → genres (cooldown-aware)
├── parser/                (mevcut çekirdek; normalize_event yeni şemaya güncellenir)
│   ├── spotify_export.py
│   ├── account_data_parser.py
│   └── technical_log_parser.py
├── services/
│   ├── cooldown.py        → YENİ: api_cooldowns oku/yaz (tek otorite)
│   ├── spotify_artist.py  → YENİ: /artists/{id} genre çekimi
│   ├── spotify_lookup.py  → mevcut, sadeleştirilir
│   └── logger.py          → mevcut structured logging
├── db.py                  → service_role client (dokunulmaz)
└── health.py              → YENİ: hafif FastAPI /health
```

**Silinecekler:** `isrc_backfill.py`, `jobs/metadata_enrichment.py` (Apple),
`services/checkpoint.py` (ISRC kısmı), `queue.py` (pgmq), `main.py`'deki recovery/probe/quota.

---

## 5. Veri Akışları

### Export (2 adım — eski 3 adımdı)
```
export cron:
  export_jobs WHERE status='queued' ORDER BY created_at LIMIT 1
    yok → "bekleyen iş yok" log, ÇIK
    var → ZIP indir → tip tespit → parse
  STREAMING HISTORY:
    1. Event'leri normalize et (bellekte, ijson akış)
    2. Benzersiz (spotify_id,title,artists) → insert_tracks_batch RPC → {spotify_id: track_id}
    3. play_events'e SADECE track_id yaz (raw_* YOK, ~%75 daha az veri)
    4. Podcast event'leri → podcast_events tablosu
  ZIP'i Storage API ile sil (supabase.storage.remove — trigger yok)
  status='completed', genre_pending=true
  ÇIK  (enrichment TETİKLENMEZ — enrichment cron kendi bakar)
```

### Genre (ISRC tamamen devre dışı)
```
enrichment cron:
  cooldown.is_blocked('spotify')? → evet ise ÇIK
  tracks WHERE genres IS NULL AND spotify_artist_ids IS NOT NULL
    ORDER BY (cursor) LIMIT 50
  Spotify GET /artists/{id}  ← ISRC GEREKMEZ, artist genre doğrudan döner
  429 → cooldown yaz, çık  |  başarılı → genres yaz, cursor ilerlet
  ÇIK
```

**tracks şema eklemesi:** `spotify_artist_ids TEXT[]` — export sırasında Spotify track
lookup'ında artist ID'leri alınıp yazılır (genre için gerekli; şu an sadece artist *adı* var).

**Kota edge-case:** Export sırasında Spotify lookup kota yerse `spotify_artist_ids` boş kalır.
Bu track'ler genre alamaz ama sistem kilitlenmez — enrichment cron önce
`spotify_artist_ids IS NULL AND spotify_id IS NOT NULL` track'leri için artist ID toplar
(yine `/tracks/{id}` ile, cooldown-aware), sonra `/artists/{id}` ile genre çeker. İki adım da
aynı cooldown kapısından geçer; kota doluysa ikisi de o tur atlanır, bir sonraki cron'da devam.

**Bağımsızlık:** Export, enrichment'ı tetiklemez; sadece `genre_pending` damgası vurur.
Enrichment cron kendi takviminde "genre eksik var mı?" diye DB'ye sorar. İki sistem mesaj
alışverişi yapmaz → kuyruk şişmesi imkânsız, biri çökse diğeri çalışır.

---

## 6. Loglama Disiplini

### Katman 1 — Railway stdout (insan, kısa: 1-3 satır/çalıştırma)
```json
{"run":"enrichment","status":"blocked","provider":"spotify","until":"14:32","msg":"Kota kapalı, 47dk kaldı"}
{"run":"export","status":"done","job":"a3f","tracks":11227,"events":123657,"elapsed":"42s"}
{"run":"enrichment","status":"done","processed":50,"updated":48,"remaining":1840}
```

### Katman 2 — DB `pipeline_runs` (makine, detaylı, sorgulanabilir)
```sql
CREATE TABLE pipeline_runs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_type    TEXT NOT NULL,        -- 'export' | 'enrichment'
  job_id      UUID,
  outcome     TEXT NOT NULL,        -- 'success' | 'blocked' | 'empty' | 'error'
  stats       JSONB,                -- {processed, updated, errors, elapsed_ms, remaining}
  error       TEXT,                 -- anlamlı mesaj (stack değil)
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
-- RLS ON, yalnızca service_role
```
`pipeline_events` + `system_logs` ikilisi bununla birleşip sadeleşir.

### Seviye disiplini
- `INFO` → cron başladı/bitti özeti (az)
- `WARNING` → cooldown'a girdik, batch hatası (nadir, anlamlı)
- `ERROR` → gerçek müdahale gerektiren (RPC eksik, auth bozuk) — aksiyona çağıran
- `httpx`/`httpcore` → WARNING'e bastırılmış (korunuyor)

---

## 7. Güvenlik

| Önlem | Uygulama |
|---|---|
| Service-role izolasyonu | Worker `service_role` (RLS bypass); key yalnızca Railway env |
| RPC SECURITY DEFINER + revoke | Tüm worker RPC'leri `REVOKE FROM PUBLIC, anon` |
| IDOR | Worker global katalog (tracks) yazar; user-data RPC'leri `auth.uid()` guard'lı (0008) |
| Hassas veri | `strip_sensitive()` ip_addr filtresi; Identifiers/UserAttributes hard-discard (KVKK) |
| Cooldown/runs tabloları | RLS ON, yalnızca service_role |
| /health | shallow (DB'ye gitmez); /health/pipeline `INTERNAL_API_TOKEN` ile korunur |
| ZIP silme | Storage API ile; ham kişisel veri işlem sonrası sunucuda kalmaz |

---

## 8. UI Davranışı (kullanıcıyı üzmeme)

| export_jobs durumu | UI |
|---|---|
| `queued` | "Sıraya alındı, birazdan başlıyoruz" (cron max 2 dk) |
| `processing` | Matrix bekleme animasyonu (`export-processing-ux-matrix-loader`) |
| `completed` + `genre_pending=true` | "Hazır! Tür bilgileri arka planda zenginleşiyor" — recap görülebilir |
| `failed` | ZIP silinmez, "Tekrar dene", veri kaybı yok |

Genre eksikliği kullanıcıyı bekletmez; export biter bitmez recap hazır.

---

## 9. Veri Geçişi

Eski 123.657 play_event + 11.227 track ESKİ Supabase'de kalır (zaten sıfırlandı).
Yeni DB boş. **Kullanıcı Spotify ZIP'ini yeni worker'a tekrar yükler** → temiz başlangıç.
Memory: `spotify-full-data-request` notundaki ZIP test için kullanılabilir.

---

## 10. Migration Etkisi

| Migration | Değişiklik |
|---|---|
| 0002_tracks | `spotify_artist_ids TEXT[]` kolonu ekle; ISRC partial index kalabilir (zararsız) |
| 0006_queues | pgmq kaldır VEYA kullanılmaz bırak (yeni migration ile drop) |
| YENİ migration | `api_cooldowns`, `pipeline_runs` tabloları + RLS |
| 0007_pipeline | `insert_tracks_batch` korunur; ISRC ilgili RPC'ler sadeleşir |

`pipeline_events` ve `system_logs` → `pipeline_runs` ile birleşir (yeni migration'da drop opsiyonel).

---

## 11. Kapsam Dışı (YAGNI)

- ISRC backfill, Apple Music, Deezer/MusicBrainz/Last.fm zincirleri (genre artık tek kaynak: Spotify artist)
- pgmq, bellek bayrakları, startup probe, stale recovery (cron + DB state ile gereksiz)
- YT Music sync, playlist rules → bu kurgunun kapsamı dışında, ayrı çalışma
