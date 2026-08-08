# Enrichment Pipeline Refaktörü — Tasarım Dokümanı

> ⚠️ **TARİHSEL — 2026-06-28 ISRC/pgmq tabanlı spec.**
> Bu spec'in büyük kısmı 2026-06-30 Worker Yeniden Kurgu oturumunda aşıldı:
> - pgmq → DB-kuyruk (export_jobs.status)
> - ISRC backfill → Spotify lookup → **Deezer+Last.fm** (Spotify terk edildi)
> - enrichment_checkpoints/cursor → ihtiyaç kalmadı (genres IS NULL idempotent)
> - Mevcut mimari: `docs/reference/export-zip-sistemi.md` + `docs/archive/superpowers-gecmis/2026-06-30-*.md`
>
> Bu dosya yalnızca tarihsel bağlam için korunuyor.

> **Bu dosya ne için?**
> Export → enrichment pipeline'ındaki 5 kırılgan noktayı kalıcı çözen tasarım.
> Kod okunarak doğrulanmış sorun tespitleri + onaylanmış çözüm kararları içerir.
> Brownfield ilkesi: **sıfır regresyon** — çalışan kod korunur, yalnızca kırılgan noktalar düzeltilir.

**Tarih:** 2026-06-28
**Kapsam:** worker (Python) + tek DB migration. Frontend'e dokunulmaz.
**Strateji:** 5 katman tek spec, tek implementasyon.

---

## 0. Sorun Tespitleri (kod üzerinden doğrulanmış)

| # | Sorun | Kanıt | Durum |
|---|-------|-------|-------|
| 1 | account_data/technical_log için içerik tabanlı ZIP doğrulaması yok; yalnızca dosya adına bakılıyor | `process_export.py::detect_zip_type` sadece `namelist` ile karar veriyor (streaming için içerik taraması `_iter_streaming_events`'te zaten var) | Kısmen var |
| 2 | ISRC backfill cursor'sız: her tur `isrc IS NULL` ilk N'i çekiyor, hep baştan | `isrc_backfill.py:47-53` | Doğrulandı |
| 3 | ISRC biten genre'a aynı çevrimde zincirliyor; Spotify kotası bitince genre da duruyor | `isrc_backfill.py:116-136` | Doğrulandı |
| 4 | Recovery duplicate mesaj üretiyor; iki ayrı kaynak (`_recover_stale_jobs` + `_auto_trigger_pending_backfill`), idempotency key yok | `main.py:187-217` ve `main.py:308-353` | Doğrulandı |
| 5 | Kota tespiti `len(fetched) < len(spotify_ids)` tahminiyle yapılıyor; silinmiş track 404'ü gerçek kotayla karışıyor | `spotify_batch.py:83-88` çağrılış: `isrc_backfill.py:83` | Doğrulandı |

---

## 1. Genel Mimari

### Dokunulacak / yeni dosyalar

| Dosya | Tip | Sorumluluk |
|-------|-----|-----------|
| `supabase/migrations/0025_enrichment_checkpoints.sql` | YENİ | `enrichment_checkpoints` tablosu + `export_jobs.recovery_queued_at` + `tracks.isrc_lookup_failed_at` |
| `worker/app/services/zip_detect.py` | YENİ | Güven-skoru tabanlı ZIP tipi tespiti (process_export'tan ayrıştırılır) |
| `worker/app/services/checkpoint.py` | YENİ | `enrichment_checkpoints` oku/yaz helper'ı (tek sorumluluk) |
| `worker/app/services/isrc_backfill.py` | DÜZENLE | cursor okuma/yazma; genre zincirini kaldır; açık `quota_hit` kullan |
| `worker/app/services/spotify_batch.py` | DÜZENLE | `(results, quota_hit)` tuple döndür |
| `worker/app/jobs/process_export.py` | DÜZENLE | `detect_zip_type` çağrısını `zip_detect`'e devret |
| `worker/main.py` | DÜZENLE | recovery idempotency (`recovery_queued_at`); genre'ı ayrı action olarak ata; iki recovery kaynağını tekilleştir |
| `worker/tests/...` | YENİ/DÜZENLE | her katman için TDD testleri |

### Veri akışının yeni hali

```
ZIP upload → detect (güven skoru) → parse → play_events
  → insert_tracks → match
  → metadata_queue: {action: "isrc_backfill"}              ← Adım 3 (kota yönetimli, cursor'lı)
        ISRC turu biter, yeni ISRC üretildiyse →
        metadata_queue: {action: "enrich_genres"}          ← Adım 4 (BAĞIMSIZ mesaj, cursor'lı)
```

### Mimari ilke
ZIP tespiti ve checkpoint mantığı `process_export.py` / `isrc_backfill.py` içinden ayrı modüllere çıkarılır. İkisi de büyümüş dosyalar; ayrı, bağımsız test edilebilir birimler olmalı.

---

## 2. Katman 1 — İçerik Tabanlı ZIP Doğrulama (Güven Skoru)

**Yeni dosya:** `worker/app/services/zip_detect.py`. `detect_zip_type` buraya taşınır, güven skoru eklenir.

**İlke:** Dosya adı bir *sinyal*, içerik *kanıt*. Sadece isim asla yeterli değildir — en az bir içerik kanıtı şart.

### Skorlama

```
streaming_history:
  +2  dosya adı StreamingHistory_music* ile başlıyor
  +3  herhangi bir .json'ın ilk objesinde
      {ts, ms_played, master_metadata_track_name, spotify_track_uri} alanlarından ≥3'ü var

account_data:
  +2  YourLibrary.json / Inferences.json / Wrapped2025.json adı var
  +3  YourLibrary.json içinde tracks[].uri  VEYA  Inferences içinde inferences[] yapısı

technical_log:
  +2  AddedToCollection.json / CarDetectionEvent.json adı var
  +3  AddedToCollection ilk objesinde {addedAt / track / collectionType} alanlarından biri
```

### Karar kuralı
- Bir tipin skoru **≥3** → o tip doğrulanmış (içerik kanıtı zorunlu, salt isim yetmez).
- Hem streaming hem account/techlog ≥3 → `mixed`.
- Hiçbiri ≥3 → `unknown` → mevcut davranış: uyar + ZIP sil + job `failed`.

### İçerik okuma maliyeti
Her aday `.json`'ın yalnızca **ilk objesi** `ijson` ile akış halinde okunur (tüm dosya değil). Bu, "ilk 100 byte" fikrinin sağlam hali: byte değil, ilk **tam JSON objesi** (kısmi byte bozuk parse verir).

### Regresyon koruması
`_iter_streaming_events` içindeki mevcut `unknown_json` içerik taraması **aynen korunur**. Bu katman yalnızca `detect_zip_type`'a kanıt katmanı ekler; streaming akışını değiştirmez.

---

## 3. Katman 2 — Cursor/Checkpoint'li ISRC Backfill

### Yeni tablo: `enrichment_checkpoints` (GLOBAL)

> **Uygulama bulgusu (2026-06-29):** `tracks` tablosu **global/paylaşımlı bir katalogdur
> — `user_id` kolonu yoktur** (bkz. 0001_initial_schema.sql). Bir track tüm kullanıcılar
> için ortaktır; ISRC/genre enrichment tüm sistem için tek sefer çalışır. Bu yüzden
> checkpoint de **kullanıcı bazlı olamaz, global tutulur** — anahtar yalnızca
> `checkpoint_type`. (Spec'in ilk taslağındaki `user_id` bazlı PK terk edildi.)

```sql
CREATE TABLE enrichment_checkpoints (
  checkpoint_type   TEXT PRIMARY KEY,     -- 'isrc' | 'genre' (CHECK ile sınırlı)
  last_processed_id    UUID,              -- en son işlenen tracks.id
  last_processed_at    TIMESTAMPTZ,       -- en son işlenen tracks.created_at (stabil cursor anahtarı)
  processed_count   INTEGER NOT NULL DEFAULT 0,
  total_count       INTEGER NOT NULL DEFAULT 0,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

> RLS: tablo yalnızca `service_role` tarafından yazılır/okunur; RLS açık, policy yok.
> `run_isrc_backfill`'e geçen `job_id`/`user_id` yalnızca `pipeline_events` loglaması
> içindir, cursor için kullanılmaz.

### Cursor neden `(created_at, id)`?
`tracks.id` UUID'dir, sıralaması anlamsız. Stabil ilerleme için `ORDER BY created_at, id`. Checkpoint son işlenen `created_at`'i tutar; sorgu `WHERE created_at > cursor` (eşitlikte `id` ile tie-break) der.

### Yeni `isrc_backfill.py` akışı

```
1. checkpoint oku (yoksa baştan: cursor = NULL)
2. SELECT tracks
     WHERE isrc IS NULL
       AND spotify_id IS NOT NULL
       AND isrc_lookup_failed_at IS NULL              -- kalıcı başarısızları atla
       AND (created_at, id) > (cursor_at, cursor_id)  -- cursor'dan sonrası
     ORDER BY created_at, id
     LIMIT batch_limit
3. Spotify lookup → upsert
4. quota_hit (açık bayrak) → checkpoint'i SON BAŞARILI track'e yaz, dur
5. Tur tamamlandı → checkpoint ilerlet, processed_count/total_count güncelle
6. pending=0 VE cursor sona ulaştı VE yeni ISRC üretildi → enrich_genres mesajı at (Katman 3)
```

### `tracks.isrc_lookup_failed_at`
Spotify'da gerçekten bulunamayan (404 / ISRC'siz) track'ler sonsuza dek tekrar denenmesin diye işaretlenir. Cursor + bu kolon birlikte "hiç baştan başlama" garantisi verir.

### Yeni export edge-case
Yeni export yeni track ekler; bunlar cursor'ın *gerisinde* kalmaz çünkü `created_at` daha yenidir. Cursor sona ulaşıp yeni track gelince checkpoint "tamamlandı" der, ama yeni `created_at > cursor` olduğu için bir sonraki tur onları doğal olarak yakalar.

---

## 4. Katman 5 — Kota Tespiti Düzeltmesi

**Sorun:** `get_tracks_by_ids` kota tükenince `break` + kısmi sonuç; çağıran `len` farkıyla tahmin ediyor → 404 ile kota karışıyor.

**Çözüm — sinyali kaynaktan taşı:**

```python
def get_tracks_by_ids(...) -> tuple[dict[str, dict], bool]:
    # (results, quota_hit)
    # quota_hit = True YALNIZCA SpotifyQuotaExhausted yakalandığında.
    # 404 / parse hatası → o track 'failed' sayılır, quota_hit'i TETİKLEMEZ.
```

`isrc_backfill.py` artık `len` farkına değil açık `quota_hit`'e bakar:
- `quota_hit=True` → checkpoint son başarılıda durur, gecikmeli retry planlanır (mevcut `main.py` kota mantığı korunur).
- 404'ler → yalnızca `isrc_lookup_failed_at` ile işaretlenir, cursor yanlış yere kaymaz.

**Geriye uyumluluk:** `get_tracks_by_ids` çağrısı tek yerde (`isrc_backfill.py`). Tuple dönüşe geçiş test'le doğrulanır.

---

## 5. Katman 3 — Bağımsız Pipeline Adımları

**Karar:** Aynı `metadata_queue`, ayrı `action`. Yeni kuyruk/RPC yok.

**Değişiklik:** `isrc_backfill.py:116-136`'daki `run_genre_enrichment_batch`'i doğrudan çağıran zincir **kaldırılır**. Yerine: ISRC turu, cursor sona ulaşıp yeni ISRC üretildiğinde `metadata_queue`'ya `{action: "enrich_genres"}` mesajı atar.

**Sonuç:**
- Spotify kotası tükenip ISRC dururken genre kendi ayrı mesajıyla **çalışmaya devam eder** (Deezer/MB/LastFM Spotify'dan bağımsız).
- `enrich_genres` action'ı `main.py`'da zaten destekleniyor — yalnızca tetikleme noktası değişir; genre bitince `pipeline_step=enrichment_done` işaretlenir.

> **Uygulama bulgusu (2026-06-29) — genre'de cursor YOK (YAGNI):** Genre enrichment
> `genres IS NULL` filtresiyle **doğal olarak idempotenttir** — işlenen track `genres`
> dolunca filtreden düşer, ISRC'deki gibi sonsuz-döngü riski yoktur. Bu yüzden genre
> için cursor/checkpoint **uygulanmadı**. `enrichment_checkpoints` tablosu
> `checkpoint_type='genre'` değerini şema olarak destekler ama şu an kullanılmaz.
> (Spec ilk taslağındaki "genre da cursor kullanır" kararı, kod gerçeğiyle gereksiz
> bulunduğu için terk edildi.)

---

## 6. Katman 4 — Recovery İdempotency

**Sorun:** İki kaynak (`_recover_stale_jobs` + `_auto_trigger_pending_backfill`) aynı restart'ta aynı iş için 2 mesaj atabiliyor; idempotency key yok.

### Çözüm — `export_jobs.recovery_queued_at` sütunu

```
mesaj atmadan önce:
  WHERE recovery_queued_at IS NULL
     OR recovery_queued_at < NOW() - INTERVAL '30 min'
mesaj attıktan sonra:
  SET recovery_queued_at = NOW()
```

### İki kaynağı tekilleştirme
- `_recover_stale_jobs` → export_job kaydı olan işleri yakalar (recovery_queued_at guard'lı).
- `_auto_trigger_pending_backfill` → **yalnızca hiç export_job kaydı olmayan** orphan track'ler için çalışır (güvenlik ağı). Recovery'nin işine karışmaz.

**Sonuç:** Bir restart'ta bir job için **en fazla bir** enrichment mesajı. 30 dk içinde tekrar restart olursa guard atlar.

---

## 7. DB Migration (0025) — Özet

Tek dosya, üç değişiklik:
1. `CREATE TABLE enrichment_checkpoints` (+ RLS: service_role-only, son kullanıcıya kapalı).
2. `ALTER TABLE export_jobs ADD COLUMN recovery_queued_at TIMESTAMPTZ`.
3. `ALTER TABLE tracks ADD COLUMN isrc_lookup_failed_at TIMESTAMPTZ` (+ partial index: `WHERE isrc IS NULL AND isrc_lookup_failed_at IS NULL` — backfill sorgusunu hızlandırır).

Tüm `ADD COLUMN`/`CREATE` ifadeleri `IF NOT EXISTS` ile idempotent yazılır (mevcut migration konvansiyonu).

---

## 8. Test Stratejisi (TDD)

| Katman | Test |
|--------|------|
| 1 | `zip_detect`: salt-isim ZIP'i `unknown` döner; içerik kanıtlı ZIP doğru tip döner; mixed; bozuk JSON atlanır |
| 2 | checkpoint oku/yaz; cursor ilerlemesi; `isrc_lookup_failed_at` filtreleniyor; yeni track cursor sonrası yakalanıyor |
| 4 | `get_tracks_by_ids` 404 → quota_hit=False; SpotifyQuotaExhausted → quota_hit=True |
| 3 | ISRC turu bitince `enrich_genres` mesajı atılıyor; zincirleme kaldırıldı |
| 6 | recovery_queued_at guard: 30 dk içinde ikinci mesaj atılmıyor; iki kaynak çakışmıyor |

---

## 9. Doğrulama (Definition of Done)

- `npm run type-check`, `npm run lint`, `npm run test` (frontend) — yeşil, regresyon yok.
- `worker/` pytest — yeni testler dahil yeşil.
- Migration lokalde uygulanıyor (`supabase db reset` veya push), şema doğrulanıyor.
- Brownfield kontrolü: mevcut streaming export akışı bozulmadı (smoke).

---

## 10. Kapsam Dışı (YAGNI)

- Frontend ZIP içerik okuma / erken uyarı (jszip) — bu iterasyonda yok.
- Tamamen ayrı genre kuyruğu / yeni pgmq + RPC — aynı kuyruk + action yeterli.
- Global/orphan checkpoint tarama (user_id'siz) — gerekmiyor.
