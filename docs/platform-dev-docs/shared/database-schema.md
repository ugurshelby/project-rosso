# Rosso — Veritabanı Şema Rehberi

> **Güncelleme Kuralı:** Yapısal bir değişiklik (yeni tablo, kolon, view, index, RLS politikası)
> yapıldığında — yani `supabase/migrations/` altına yeni bir `.sql` dosyası eklendikten sonra —
> bu doküman güncellenir. Yalnızca veri girişi (INSERT/UPDATE) bu güncellemeyi tetiklemez.

---

## İçindekiler

1. [Genel Bakış](#1-genel-bakış)
2. [Tablolar](#2-tablolar)
3. [View'lar](#3-viewlar)
4. [Materialized View'lar](#4-materialized-viewlar)
5. [RPC Fonksiyonları](#5-rpc-fonksiyonları)
6. [Storage Bucket'ları](#6-storage-bucketları)
7. [pg_cron Zamanlamaları](#7-pgcron-zamanlamaları)
8. [Veri Akışı Diyagramı](#8-veri-akışı-diyagramı)
9. [RLS Özeti](#9-rls-özeti)

---

## 1. Genel Bakış

| Kategori | Nesne | RLS |
|---|---|---|
| Tablo | platform_connections | ✅ |
| Tablo | tracks | ✅ (herkese okuma) |
| Tablo | playlists | ✅ |
| Tablo | playlist_tracks | ✅ (playlist sahipliği) |
| Tablo | play_events | ✅ |
| Tablo | export_jobs | ✅ |
| Tablo | pipeline_events | ✅ |
| Tablo | artist_genres | ✅ (yalnızca okuma) |
| Tablo | migration_jobs | ✅ |
| Tablo | sync_rules | ✅ |
| Tablo | sync_runs | ✅ (rule sahipliği) |
| Tablo | auto_playlist_rules | ✅ |
| Tablo | auto_playlist_runs | ✅ (rule sahipliği) |
| Tablo | user_preferences | ✅ |
| Tablo | system_logs | ✅ (yalnızca okuma) |
| View | user_profiles | ✅ (security_invoker) |
| View | job_pipeline_summary | ❌ UNRESTRICTED¹ |
| Materialized View | daily_listening_stats | ❌ UNRESTRICTED¹ |

> ¹ **UNRESTRICTED neden?** PostgreSQL'de View ve Materialized View'lara RLS uygulanamaz.
> `job_pipeline_summary` güvenli çünkü üstteki `export_jobs` ve `pipeline_events` tablolarında
> zaten RLS var; bu view sadece `service_role` ve backend tarafından kullanılır.
> `daily_listening_stats` de aynı şekilde — yalnızca analytics engine'i tarafından sorgulanır,
> hiçbir zaman doğrudan client'a açılmaz.

---

## 2. Tablolar

### 2.1 `platform_connections`
Kullanıcıların bağladığı müzik platformlarının OAuth token'larını ve export durumunu tutar.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| platform | TEXT | `spotify` / `apple_music` / `yt_music` |
| access_token | TEXT | OAuth erişim token'ı |
| refresh_token | TEXT | OAuth yenileme token'ı |
| token_expires | TIMESTAMPTZ | Token sona erme zamanı |
| connected_at | TIMESTAMPTZ | İlk bağlantı |
| last_synced_at | TIMESTAMPTZ | Son başarılı sync |
| is_active | BOOLEAN | Bağlantı aktif mi |
| export_imported | BOOLEAN | ZIP export işlendi mi |
| export_imported_at | TIMESTAMPTZ | ZIP import tarihi |
| export_covers_from | TIMESTAMPTZ | Export'un kapsadığı başlangıç |
| export_covers_until | TIMESTAMPTZ | Export'un kapsadığı bitiş |

**RLS:** Kullanıcı yalnızca kendi satırlarını okur/yazar/siler (SELECT, INSERT, UPDATE, DELETE).  
**Unique:** `(user_id, platform)` — aynı kullanıcının aynı platforma birden fazla bağlantısı olamaz.

---

### 2.2 `tracks`
Cross-platform normalize edilmiş şarkı kataloğu. ISRC tek doğru kaynak.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| isrc | TEXT UNIQUE | ISRC kodu — cross-platform eşleştirme anahtarı |
| title | TEXT | Şarkı adı |
| artists | TEXT[] | Sanatçı listesi |
| album | TEXT | Albüm adı |
| duration_ms | INTEGER | Süre (ms) |
| spotify_id | TEXT UNIQUE | Spotify track ID |
| apple_id | TEXT UNIQUE | Apple Music ID |
| yt_video_id | TEXT UNIQUE | YouTube video ID |
| genres | TEXT[] | Genre listesi |
| release_year | INTEGER | Yayın yılı |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | Trigger ile otomatik |

**RLS:** Authenticated kullanıcılar herkesçe okuyabilir (`USING (true)`). Yazma yalnızca `service_role`.  
**Indexler:** GIN (title fuzzy), GIN (artists), B-tree (spotify_id, apple_id, isrc — partial, NOT NULL).

---

### 2.3 `playlists`
Kullanıcının sahip olduğu veya senkronize ettiği playlist'ler.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| platform | TEXT | `spotify` / `apple_music` / `yt_music` / `rosso` |
| platform_id | TEXT | Platform'daki playlist ID |
| name | TEXT | Playlist adı |
| description | TEXT | Açıklama |
| track_count | INTEGER | Şarkı sayısı |
| is_public | BOOLEAN | |
| snapshot_id | TEXT | Spotify snapshot (değişiklik takibi) |
| cover_url | TEXT | Kapak görseli URL |
| synced_at | TIMESTAMPTZ | Son sync zamanı |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | Trigger ile otomatik |

**RLS:** Kullanıcı yalnızca kendi playlist'lerini yönetir.  
**Unique:** `(user_id, platform, platform_id)`.

---

### 2.4 `playlist_tracks`
Playlist–track ilişki tablosu (M×N junction).

| Kolon | Tip | Açıklama |
|---|---|---|
| playlist_id | UUID FK→playlists | CASCADE DELETE |
| track_id | UUID FK→tracks | CASCADE DELETE |
| position | INTEGER | Playlist içindeki sıra |
| added_at | TIMESTAMPTZ | |

**PK:** `(playlist_id, track_id)`  
**RLS:** Playlist'e sahip kullanıcı kendi track'lerini yönetebilir (JOIN üzerinden kontrol).

---

### 2.5 `play_events`
Ham dinleme geçmişi. Her satır bir dinleme olayı.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| played_at | TIMESTAMPTZ | Dinleme zamanı |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| track_id | UUID FK→tracks (nullable) | Eşleşme başarısızsa NULL kalır |
| content_type | TEXT | `music` / `podcast` / `audiobook` / `unknown` |
| raw_track_name | TEXT | Orijinal şarkı adı (ZIP'ten) |
| raw_artist_name | TEXT | Orijinal sanatçı adı |
| spotify_track_uri | TEXT | Spotify URI |
| episode_name | TEXT | Podcast bölümü adı |
| episode_show_name | TEXT | Podcast show adı |
| spotify_episode_uri | TEXT | Spotify episode URI |
| audiobook_title | TEXT | Sesli kitap başlığı |
| audiobook_uri | TEXT | |
| platform | TEXT | `spotify` / `apple_music` / `yt_music` |
| source | TEXT | `spotify_export` / `api_realtime` |
| ms_played | INTEGER | Dinleme süresi (ms) |
| conn_country | TEXT | Bağlantı ülkesi |
| reason_start | TEXT | Dinleme başlama sebebi |
| reason_end | TEXT | Dinleme bitiş sebebi |
| shuffle | BOOLEAN | Karışık mod |
| skipped | BOOLEAN | Atlanan şarkı — silinmez, `true` işaretlenir |
| offline | BOOLEAN | Çevrimdışı dinleme |
| incognito_mode | BOOLEAN | Gizli mod |

**RLS:** Kullanıcı yalnızca kendi eventlerini okur/ekler.  
**Önemli kurallar:**
- `ms_played < 5000` olan eventler import sırasında discard edilir (worker filtresi).
- `skipped = true` eventler silinmez; istatistiksel bütünlük için korunur.
- `ip_addr` gibi hassas alanlar hiçbir zaman yazılmaz (KVKK — veri en aza indirme).
- `track_id = NULL` eşleşme başarısızlığı — retry için `raw_track_name` saklanır.

**Deduplication:** `0014_play_events_dedup_unique_index.sql` migration'ı ile `(user_id, played_at, spotify_track_uri)` üzerinde unique index eklendi.

---

### 2.6 `export_jobs`
Spotify ZIP export işleme durumu.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| status | TEXT | `queued` / `processing` / `completed` / `failed` |
| pipeline_step | TEXT | Anlık adım (0017 ile eklendi) |
| file_name | TEXT | Yüklenen dosya adı |
| file_path | TEXT | Storage path |
| file_size | BIGINT | Dosya boyutu (byte) |
| total_events | INTEGER | Toplam event sayısı |
| processed_events | INTEGER | İşlenen event sayısı |
| matched_events | INTEGER | Track'e eşleşen event sayısı |
| skipped_events | INTEGER | Atlanan (dedup + kısa) event sayısı |
| error_count | INTEGER | Hata sayısı |
| error_message | TEXT | Son hata mesajı |
| created_at | TIMESTAMPTZ | |
| started_at | TIMESTAMPTZ | Worker başladığında |
| completed_at | TIMESTAMPTZ | Tamamlandığında |
| updated_at | TIMESTAMPTZ | (0011 ile eklendi) |

**pipeline_step değerleri:**
`queued → parsing → inserting_tracks → matching_events → completed | isrc_backfill → genre_enrichment → enrichment_done | failed`

**RLS:** Kullanıcı kendi job'larını okur/ekler.

---

### 2.7 `pipeline_events`
Export pipeline'ının her adımının başlangıç/bitiş kaydı. Debug ve monitoring için.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| job_id | UUID FK→export_jobs | CASCADE DELETE |
| user_id | UUID | |
| step | TEXT | Pipeline adımı |
| status | TEXT | `started` / `completed` / `failed` / `skipped` |
| started_at | TIMESTAMPTZ | |
| completed_at | TIMESTAMPTZ | |
| duration_ms | INTEGER | Adım süresi |
| counts | JSONB | `{"inserted": 42, "matched": 1500, ...}` |
| error | TEXT | Hata mesajı |
| created_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı kendi job'larının event'lerini okur (`user_id = auth.uid()`).  
`service_role` tam erişime sahip (worker için).

---

### 2.8 `artist_genres`
Genre verisi cache tablosu. Spotify sanatçı bazında genre döner (track bazında değil).

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| artist_name | TEXT UNIQUE | Sanatçı adı (büyük/küçük harf duyarlı) |
| spotify_artist_id | TEXT | Spotify sanatçı ID |
| genres | TEXT[] | Genre listesi |
| fetched_at | TIMESTAMPTZ | Son güncelleme zamanı |

**RLS:** Authenticated kullanıcılar okuyabilir (`USING (true)`). Yazma yalnızca `service_role` worker.  
**Enrichment zinciri:** Deezer ISRC → Deezer album genres → Last.fm fallback.

---

### 2.9 `migration_jobs`
Playlist'lerin platformlar arası taşınma işini takip eder.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| source | TEXT | Kaynak platform |
| target | TEXT | Hedef platform |
| playlist_id | UUID FK→playlists | SET NULL (playlist silinse de job kalır) |
| status | TEXT | `pending` / `running` / `completed` / `failed` / `partial` |
| matched | INTEGER | Eşleşen şarkı sayısı |
| total | INTEGER | Toplam şarkı sayısı |
| unmatched | JSONB | Eşleşemeyen şarkılar listesi |
| error_message | TEXT | |
| created_at | TIMESTAMPTZ | |
| started_at | TIMESTAMPTZ | |
| completed_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı kendi migration job'larını okur/ekler/günceller.

---

### 2.10 `sync_rules`
Playlist'lerin platformlar arası otomatik senkronizasyon kuralları.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| playlist_id | UUID FK→playlists | CASCADE DELETE |
| target_platforms | TEXT[] | Senkronize edilecek platformlar |
| conflict_policy | TEXT | `source_wins` / `union` / `manual` |
| enabled | BOOLEAN | Kural aktif mi |
| last_synced_at | TIMESTAMPTZ | Son başarılı sync |
| created_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı kendi kurallarını yönetir (SELECT, INSERT, UPDATE, DELETE).  
**Unique:** `(user_id, playlist_id)`.

---

### 2.11 `sync_runs`
Her nightly sync çalışmasının logu.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| rule_id | UUID FK→sync_rules | CASCADE DELETE |
| status | TEXT | `running` / `completed` / `partial` / `failed` |
| added | INTEGER | Eklenen track sayısı |
| removed | INTEGER | Kaldırılan track sayısı |
| skipped_removals | INTEGER | Apple Music'te silinemeyen track'ler |
| errors | INTEGER | Hata sayısı |
| ran_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı, kendi `sync_rules`'una ait run'ları okuyabilir (JOIN üzerinden kontrol).

---

### 2.12 `auto_playlist_rules`
Aylık Top 50 gibi otomatik playlist oluşturma kuralları.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users | CASCADE DELETE |
| rule_type | TEXT | `top_month` / `top_year` / `morning_routine` / `nostalgia` / `most_skipped` / `obsession` |
| track_count | INTEGER | 20 / 50 / 100 |
| target_platforms | TEXT[] | Playlist oluşturulacak platformlar |
| name_format | TEXT | Örn: `{month} {year} — Top {n}` |
| enabled | BOOLEAN | |
| last_run_at | TIMESTAMPTZ | |
| created_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı kendi kurallarını yönetir (FOR ALL).

---

### 2.13 `auto_playlist_runs`
Her `auto_playlist_rules` çalışmasının platform bazlı kaydı.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| rule_id | UUID FK→auto_playlist_rules | CASCADE DELETE |
| generated_playlist_id | TEXT | Platform'daki playlist ID |
| platform | TEXT | `spotify` / `apple_music` / `yt_music` |
| status | TEXT | `pending` / `completed` / `partial` / `failed` |
| track_count | INTEGER | |
| error_message | TEXT | |
| ran_at | TIMESTAMPTZ | |

**RLS:** Kural sahibi kendi run'larını görebilir (rule JOIN üzerinden).

---

### 2.14 `user_preferences`
Kullanıcı başına gizlilik ve UX tercihleri.

| Kolon | Tip | Açıklama |
|---|---|---|
| user_id | UUID PK FK→auth.users | CASCADE DELETE |
| include_incognito | BOOLEAN | İstatistiklere gizli mod dahil edilsin mi |
| collaborative_sync | BOOLEAN | Collaborative sync aktif mi |
| updated_at | TIMESTAMPTZ | Trigger ile otomatik |

**RLS:** Kullanıcı kendi satırını yönetir (FOR ALL).

---

### 2.15 `system_logs`
Uygulama genelinde operasyonel log tablosu.

| Kolon | Tip | Açıklama |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK→auth.users (nullable) | CASCADE DELETE |
| operation | TEXT | Log operasyon adı |
| platform | TEXT | İlgili platform |
| error_code | TEXT | Hata kodu |
| error_message | TEXT | Hata mesajı |
| severity | TEXT | `info` / `warn` / `error` / `critical` |
| related_id | TEXT | İlgili entity ID |
| metadata | JSONB | Ek veri |
| created_at | TIMESTAMPTZ | |

**RLS:** Kullanıcı kendi log'larını okuyabilir (`auth.uid() = user_id`).  
Yazma yalnızca `service_role` (worker + API route'ları).  
**Not:** `ip_addr` hiçbir zaman bu tabloya yazılmaz (KVKK — veri en aza indirme).

---

## 3. View'lar

### 3.1 `user_profiles`
`auth.users` tablosunu expose eden güvenli view.

```sql
SELECT id, email,
  raw_user_meta_data->>'display_name' AS display_name,
  raw_user_meta_data->>'avatar_url'   AS avatar_url,
  created_at
FROM auth.users;
```

**Güvenlik:** `WITH (security_invoker = true)` — view, çağıran kullanıcının izinleriyle çalışır.  
Sonuç: Kullanıcı yalnızca kendi profilini görebilir.

---

### 3.2 `job_pipeline_summary` ⚠️ UNRESTRICTED
Her export job'unun pipeline adımlarını tek sorguda özetler.

```
export_jobs ─── pipeline_events (LEFT JOIN)
              → steps[] (jsonb_agg)
```

Döndürdüğü alanlar: `job_id`, `user_id`, `job_status`, `current_step`, `total_events`,
`processed_events`, `matched_events`, `job_created_at`, `job_completed_at`, `steps[]`.

**Neden UNRESTRICTED:** View'larda RLS uygulanamaz. Güvenlik, altta yatan `export_jobs` ve
`pipeline_events` tablolarındaki RLS ile sağlanıyor.  
**Kullanım:** Yalnızca `service_role` (backend `/health/pipeline` endpoint'i).  
Client'a doğrudan expose edilmez.

---

## 4. Materialized View'lar

### 4.1 `daily_listening_stats` ⚠️ UNRESTRICTED
Kullanıcı/gün/içerik tipi bazında dinleme istatistiklerini önceden hesaplar.
Gizli mod eventleri dahil edilmez.

```
Aggregate: user_id + play_date + content_type → play_count, total_ms, skip_count
```

| Kolon | Tip | Açıklama |
|---|---|---|
| user_id | UUID | |
| play_date | DATE | |
| content_type | TEXT | |
| play_count | BIGINT | |
| total_ms | BIGINT | |
| skip_count | BIGINT | Atlanan event sayısı |

**Refresh:** Her gece 03:00 UTC'de `pg_cron` ile `REFRESH MATERIALIZED VIEW CONCURRENTLY`.  
**Neden UNRESTRICTED:** Materialized View'lara RLS uygulanamaz.  
**Kullanım:** Analytics engine (`engine.ts`) — hiçbir zaman doğrudan client'a açılmaz.

---

## 5. RPC Fonksiyonları

| Fonksiyon | Açıklama |
|---|---|
| `pipeline_step_update(job_id, user_id, step, status, counts, error, started_at)` | Worker'ın pipeline adımını güncellemesi için — hem `export_jobs.pipeline_step`'i hem `pipeline_events`'i tek round-trip'te yazar. |
| `get_top_tracks_for_rule(user_id, from, to, ...)` | Auto-playlist worker'ı için — belirtilen tarih aralığında en çok çalınan track'leri döner. |
| `cleanup_old_export_jobs(older_than_days)` | 30 günden eski tamamlanmış/başarısız job'ları siler. pg_cron ile her gece 03:00 UTC çalışır. |

---

## 6. Storage Bucket'ları

| Bucket | Public | Boyut Limiti | İzin Verilen Tipler |
|---|---|---|---|
| `spotify-exports` | ❌ | 500 MB | `application/zip` |
| `avatars` | ✅ | 2 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif` |

**spotify-exports RLS:** Kullanıcı yalnızca kendi klasörüne (`{user_id}/...`) dosya yükleyebilir/görebilir/silebilir.  
**avatars:** Public bucket. Dosya path'i `avatars/{user_id}.{ext}`. URL auth.users.raw_user_meta_data.avatar_url'e yazılır.

---

## 7. pg_cron Zamanlamaları

| Cron Job | Zamanlama | Açıklama |
|---|---|---|
| `daily-stats-mv-refresh` | Her gece 03:00 UTC | `daily_listening_stats` MV'yi CONCURRENTLY refresh eder |
| `rosso-monthly-auto-playlist` | Her ayın 1'i 01:00 UTC | `auto_playlist_queue`'ya mesaj gönderir; worker playlist oluşturur |
| `cleanup-export-jobs` | Her gece 03:00 UTC | 30+ günlük tamamlanmış job'ları temizler |

---

## 8. Veri Akışı Diyagramı

```
Kullanıcı → Spotify ZIP yükler
    ↓
[Storage: spotify-exports/{user_id}/...]
    ↓
[export_jobs: queued]
    ↓
Worker ZIP'i parse eder
    ↓
[play_events: content_type=music, track_id=NULL]
    ↓
Worker track eşleştirir (ISRC veya isim)
    ↓
[tracks: upsert by ISRC]  →  [play_events: track_id doldurulur]
    ↓
Arka plan: Deezer/Last.fm genre enrichment
    ↓
[artist_genres: upsert by artist_name]
    ↓
Analytics engine sorgular
    ↓  ↘
[play_events]  [daily_listening_stats MV]
    ↓
Recap / Dashboard / Taste sayfaları
```

---

## 9. RLS Özeti

| Nesne | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| platform_connections | Sahibi | Sahibi | Sahibi | Sahibi |
| tracks | Authenticated herkesi | — | — | — |
| playlists | Sahibi | Sahibi | Sahibi | Sahibi |
| playlist_tracks | Playlist sahibi | Playlist sahibi | Playlist sahibi | Playlist sahibi |
| play_events | Sahibi | Sahibi | — | — |
| export_jobs | Sahibi | Sahibi | — | — |
| pipeline_events | Sahibi | — | — | — |
| artist_genres | Authenticated herkesi | — | — | — |
| migration_jobs | Sahibi | Sahibi | Sahibi | — |
| sync_rules | Sahibi | Sahibi | Sahibi | Sahibi |
| sync_runs | Rule sahibi | — | — | — |
| auto_playlist_rules | Sahibi | Sahibi | Sahibi | Sahibi |
| auto_playlist_runs | Rule sahibi | Rule sahibi | Rule sahibi | Rule sahibi |
| user_preferences | Sahibi | Sahibi | Sahibi | Sahibi |
| system_logs | Sahibi | — | — | — |
| user_profiles | Invoker izinleri | — | — | — |
| job_pipeline_summary | ⚠️ UNRESTRICTED | — | — | — |
| daily_listening_stats | ⚠️ UNRESTRICTED | — | — | — |
