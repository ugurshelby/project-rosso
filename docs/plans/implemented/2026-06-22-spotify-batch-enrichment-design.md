# Spotify Batch Enrichment — Tasarım Dokümanı

**Tarih:** 2026-06-22
**Durum:** Onaylandı, implementasyon bekliyor
**İlgili:** [[worker-retry-after-no-cap-bug]], `docs/spotify-rate-limit-report.md`

---

## 1. Problem

`process_export`, ZIP'teki her event için yerel katalogda bulunmayan track'leri
Spotify `/v1/search` ile tek tek arıyordu. Spotify **Development Mode** kotası
(30 saniyelik rolling window) bu yüzlerce ardışık aramayla anında patladı:
- Her `/search` → `429` + `Retry-After: ~69865s` (~19.4 saat ceza)
- `matched_events = 0` (hiçbir track eşleşmiyor)
- Persistent HTTP/2 bağlantısı binlerce başarısız istekle doldu →
  `ConnectionTerminated (last_stream_id:19999)` → job `failed`

**Extended Quota Mode bize kapalı:** 15 Mayıs 2025 kurallarına göre yalnızca tüzel
kişiler + ≥250.000 MAU başvurabiliyor. Çözüm tamamen kendi mimarimizde olmalı
(kaynak fırlatma değil, verimlilik).

## 2. Kök İçgörü (veri kanıtı)

Production `play_events` (8000 satır) ölçümü:
- **`spotify_track_uri` kapsamı: %99.8** (7980/8000 dolu, 20 null = lokal dosya/podcast)
- **Eşsiz track: yalnızca 1463** (8000 event çoğu tekrar dinleme)

Yani Spotify track ID'sini **zaten biliyoruz** (`spotify:track:ID` → ID). `/search`
("ismi ara, ID bul") tamamen gereksiz. Bunun yerine Spotify'ın toplu endpoint'i
**`GET /v1/tracks?ids=` (50'li batch)** kullanılır:
- 1463 eşsiz ÷ 50 = **~30 istek** (binlerce yerine) → 30sn pencereye rahat sığar
- `/tracks` yanıtı ISRC + title + artists + album + duration_ms döndürür

Bu, klasik **N+1 → batch** optimizasyonudur.

## 3. Yeni Veri Akışı

```
process_export (tek job, hızlı, senkron):
  1. ZIP parse → play_events satırları (track_id=None)        [DEĞİŞMİYOR]
  2. play_events batch insert                                  [DEĞİŞMİYOR]
  3. [YENİ] spotify_track_uri'lerden EŞSİZ spotify_id seti çıkar
  4. [YENİ] spotify_batch.get_tracks_by_ids() → 50'li /tracks?ids=
            → tracks tablosuna upsert (spotify_id, isrc, title, artists,
              album, duration_ms)
  5. [YENİ] backfill RPC: play_events.track_id = tracks.id
            (spotify_track_uri → spotify_id eşleşmesiyle, set-based UPDATE)
  6. metadata_queue'ya mesaj (genre enrichment)                [DEĞİŞMİYOR]

metadata_enrichment (arka plan, ZATEN ÇALIŞIYOR):
  - genres=NULL + isrc dolu track'leri Apple Music ISRC-batch ile doldurur
  - (genre dış kaynağı zaten bağlı — yeni entegrasyon GEREKMEZ)
```

**Sonuç:** ~30 Spotify isteği, kota patlamaz, `matched_events > 0`, genre'ler
arka planda dolar.

## 4. Bileşenler

### 4.1 `worker/app/services/spotify_batch.py` (YENİ — servis izolasyonu)

Tek sorumluluk: Spotify ID listesinden toplu track metadata çekmek.

```
get_tracks_by_ids(spotify_ids: list[str], client_id, client_secret, http_client)
  -> dict[str, dict]   # {spotify_id: {isrc, title, artists, album, duration_ms}}
```

- `_get_access_token`, `_with_retry`, `SpotifyQuotaExhausted` → `spotify_lookup.py`'tan
  **yeniden kullanılır** (kod tekrarı yok).
- spotify_ids 50'li gruplara bölünür; her grup `GET /v1/tracks?ids=...` (`_with_retry` sarılı).
- `SpotifyQuotaExhausted` yakalanırsa → o ana dek toplanan sonuç döndürülür
  (circuit-breaker; kalan gruplar atlanır, job çökmez — project rules §2/§3).
- Bağımlılıklar: `httpx` (enjekte edilen client), Spotify credentials.
- Servis yalnızca metadata dict döndürür; DB yazımı (`tracks` upsert) çağıranın
  sorumluluğudur (`process_export`, mevcut `upsert_track` yardımcısını kullanır) —
  böylece batch servisi DB'den bağımsız, saf I/O olarak test edilebilir kalır.

### 4.2 `worker/app/jobs/process_export.py` (DEĞİŞİKLİK)

- Batch döngüsündeki per-track `/search` lookup mantığı **kaldırılır**.
- Event insert'ten sonra: eşsiz `spotify_id` seti toplanır (uri parse),
  `spotify_batch.get_tracks_by_ids()` çağrılır, dönen metadata `tracks`'e upsert edilir.
- Ardından backfill RPC çağrılır.
- `matched_events` = backfill sonrası track_id'si dolan event sayısı.

### 4.3 Backfill RPC (YENİ migration)

```
backfill_play_events_track_ids(p_user_id uuid) -> integer  -- güncellenen satır sayısı
```
- Set-based tek `UPDATE`: `play_events.track_id = t.id`
  `FROM tracks t WHERE t.spotify_id = split_part(play_events.spotify_track_uri, ':', 3)`
  `AND play_events.user_id = p_user_id AND play_events.track_id IS NULL`.
- `SECURITY DEFINER`, sadece `service_role`'a EXECUTE (worker çağırır; anon/authenticated REVOKE).
- Migration: `0013_backfill_play_events_track_ids.sql`.

### 4.4 Silinen ölü kod

- `spotify_lookup.py`: `search_track`, `lookup_and_upsert` **silinir**
  (artık çağrılmıyor; `/search` tamamen terk edildi).
- KORUNUR: `_get_access_token`, `_with_retry`, `SpotifyQuotaExhausted`,
  `upsert_track` (batch tarafından yeniden kullanılabilir) + 429 cap mantığı.
- `process_export.py`'daki `_lookup_cache` ve ilgili circuit flag artık batch akışına uyarlanır.

## 5. Hata Yönetimi

- **Spotify 429 (kota):** `SpotifyQuotaExhausted` → circuit açılır, batch durur, o ana
  dek çekilen track'ler yine de upsert + backfill edilir (kısmi başarı, veri kaybı yok).
- **URI'siz event (~%0.2):** `spotify_track_uri` NULL → batch'e dahil edilmez,
  `track_id=None` kalır (project rules §3, raw saklanır, ileride retry).
- **`/tracks` kısmi yanıt:** Spotify geçersiz ID'leri `null` döndürür → atlanır.
- **Backfill 0 döndürürse:** log uyarısı, job yine `completed` (event'ler yazılı).

## 6. Test Stratejisi (TDD)

- `spotify_batch.get_tracks_by_ids`: 50'li gruplama, çoklu batch, kısmi yanıt,
  `SpotifyQuotaExhausted` → kısmi sonuç (mock httpx).
- Backfill RPC: SQL testi (eşleşen/eşleşmeyen URI, NULL uri, idempotency).
- `process_export` entegrasyon mantığı: uri→id parse + batch çağrısı (mock'lı).
- Regression: mevcut 128 worker testi yeşil kalmalı; silinen `search_track`
  testleri kaldırılır.

## 7. Kapsam Dışı (YAGNI)

- Ayrı kuyruk/Celery (inline batch ~30 istek yeterli — kuyruk gereksiz karmaşıklık).
- Genre için yeni dış kaynak (Apple Music metadata_enrichment zaten çalışıyor).
- `/search` fallback (URI kapsamı %99.8 — %0.2 için iki yol bakımı gereksiz).
- Token-bucket throttle (30 istek kotayı zaten patlatmıyor; circuit-breaker yeterli güvenlik ağı).

## 8. Açık Notlar

- Genre için dış kaynak (MusicBrainz vb.) kullanıcı ayrıca araştırıyor; gerekirse
  metadata_enrichment'a ikinci kaynak olarak eklenebilir (bu tasarımın dışında).
- 1463 eşsiz / 8000 event oranı tek kullanıcı verisi; çok kullanıcıda eşsiz sayısı
  artar ama batch yine 50'li gruplarla ölçeklenir.
