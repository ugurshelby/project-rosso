# Railway Kurulum — Worker (Cron-Tabanlı)

> Mimari: spec `docs/superpowers/specs/2026-06-29-worker-yeniden-kurgu-design.md`
> Worker artık sürekli ayakta durmaz; cron'lar iş yapıp çıkar. Durum DB'de.

Ayrı Railway servisleri (hepsi aynı repo `worker/` dizininden):

## 1. Health servisi (web)
- Start command: `uvicorn app.health:app --host 0.0.0.0 --port $PORT`
- Healthcheck path: `/health`
- Bu servis sadece izleme + YT Music OAuth router'ı barındırır; iş yapmaz.

## 2. Export cron
- Cron schedule: `*/2 * * * *` (her 2 dk)
- Start command: `python -m app.cron.export`
- "Bekleyen ZIP var mı? Varsa 1 tane işle, çık."

## 3. Enrichment cron
- Cron schedule: `*/5 * * * *` (her 5 dk)
- Start command: `python -m app.cron.enrichment`
- "Cooldown bitti mi? Genre eksik var mı? 150 track batch işle, çık."

## 4. Spotify recently-played cron
- Cron schedule: `0 * * * *` (saatlik)
- Start command: `python -m app.cron.spotify_recently_played`
- Spotify yeni dinlemeleri `play_events`'e yazar, ISRC toplar.

## 5. Playlist tazeleme cron
- Cron schedule: `0 */12 * * *` (günde 2 kez)
- Start command: `python -m app.cron.playlist_refresh`
- Spotify playlist'lerini `snapshot_id` diff ile tazeler (değişmemişse item
  fetch yapmaz); değiştiyse `playlist_tracks`'ı sil + sırayla yeniden ekler.

## 6. Nightly sync cron
- Cron schedule: `0 2 * * *` (günde 1, 02:00)
- Start command: `python -m app.cron.nightly_sync_cron`
- `sync_rules`'daki platformlar-arası playlist senkron kurallarını işler
  (Spotify/Apple Music/YT Music arası A→B kopyalama). Cooldown aktifse
  DB sorgusuna hiç gitmeden atlar.

## 7. YT Music beğeni cron
- Cron schedule: `0 3 * * *` (günde 1, 03:00)
- Start command: `python -m app.cron.ytmusic_liked`
- Resmi YouTube Data API v3 ile "Beğenilen Videolar" tazeler (sıfır ban
  riski, 1 kota birimi/çağrı). `liked_songs_events` tablosuna
  `platform='yt_music'` + `external_id` (video_id) ile yazar (migration
  0022 ile platform-agnostik hale getirildi).

## 8. YT Music history cron
- Cron schedule: `0 4 * * *` (günde 1, 04:00)
- Start command: `python -m app.cron.ytmusic_history`
- ytmusicapi ile dinleme geçmişi (throttle'lı, okuma-only, düşük risk).
  **`played_at` netleştirmesi (2026-07-03):** ytmusicapi'nin `get_history()`
  gerçek saat vermiyor, kaba tarih grubu ("Today" gibi) döner — günlük
  12:00 UTC sabit çapa kullanılır (track başına günde max 1 play_events
  satırı, mevcut UNIQUE index bunu doğal olarak sağlar).

## 9. ISRC dolgu cron'u (FAZ ISRC-D, 2026-07-20)
- Cron schedule: `*/10 * * * *` (10 dakikada bir)
- Start command: `python -m app.cron.isrc_backfill`
- Deezer-öncelikli ISRC + duration_ms + album + release_year dolgusu
  (canlı ölçüm: ~%90 isabet, yanlış şarkı 0). Tur başına ≤400 track /
  240 sn bütçe; kuyruk boşalınca `empty` döner ve HİÇ istek atmaz.
- Env: **yalnız** `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
  (Deezer API anahtarı istemez; Spotify/YouTube/şifreleme anahtarları gerekmez).
- Koruma: 429/kota → `cooldown` (provider=deezer) DB'ye yazılır, sonraki
  turlar devre kesiciyle atlar. Migration 0121 (`pipeline_runs.run_type`).

## 10. Kapak dolgu cron'u (FAZ DİNLEME-GEÇMİŞİ Katman 0, 2026-07-26)
- Cron schedule: `*/15 * * * *` (15 dakikada bir)
- Start command: `python -m app.cron.cover_backfill`
- `tracks.image_url`'i boş, `spotify_id`'si dolu track'lere Spotify'dan kapak
  doldurur. `/gecmis` ve mood/playlist grid'lerinin kapak doluluğunu artırır.
- **ÖNCELİK (Efendim: "Rosso'da göremeyeceği görseli çekme"):** aday RPC'si
  (`cover_backfill_candidates`, migration 0135) sıralar: 1) kullanıcı
  playlist'lerindeki şarkılar, 2) en çok dinlenenler, 3) diğerleri.
- **KOTA GÜVENLİĞİ (§1.6):** ortak Spotify Client Credentials havuzunu genre
  fallback + katalog ile PAYLAŞIR. Tur başı `is_blocked(spotify)` kontrolü →
  bloklu ise token bile almadan çıkar (düşük öncelikli, diğerlerine yol açar).
  İstekler arası 250ms geçit (~4 istek/sn). 429 → ortak cooldown'a 1 saat
  damga (diğer Spotify işleri de durur). Tur başına ≤100 track / 200 sn bütçe.
  Kuyruk boşalınca `empty` döner, HİÇ istek atmaz (sürekli bakım modu).
- Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SPOTIFY_CLIENT_ID`,
  `SPOTIFY_CLIENT_SECRET` (kullanıcı token'ı YOK → `TOKEN_ENCRYPTION_KEY`
  gerekmez; app-wide Client Credentials havuzu kullanır).
- ⚠ İlk gün gözetimle izle: `pipeline_runs` (run_type='cover_backfill')
  outcome'larına ve `api_cooldowns`'a bak — `quota_hit=true` sık geliyorsa
  schedule'ı seyrelt (`*/30`).

## 11. Sanatçı görseli ön-doldurma cron'u (bug-error P1, 2026-07-28)
- Cron schedule: `7 1,13 * * *` (günde 2 tur — 01:07 + 13:07 UTC)
- Start command: `python -m app.cron.artist_image_backfill`
- `artists.image_url`'i boş sanatçılara Spotify köprüsüyle görsel doldurur.
  Recap/Taste/Geçmiş/dashboard'daki sanatçı kartlarının görselini artırır.
  **Efendim'in isteği:** görsel eskiden YALNIZ kullanıcı ekranda görünce
  çekiliyordu ("lazy cache on view") → yalnız görüntülenen sanatçılar doluydu
  (canlı ölçüm %2,5). Bu cron ÖNDEN, görüntüleme beklemeden doldurur.
- **KÖPRÜ (spotify_artist_ids %0 dolu, /api/images/artist ile aynı mantık):**
  sanatçı adını taşıyan TEK-SANATÇILI bir track'in `spotify_id`'si →
  `/v1/tracks/{id}` → yanıttaki artists[] içinden ADA eşleşen artist.id →
  `/v1/artists/{id}` → görsel. Ad kesin eşleşmezse YAZMA (yanlış görsel
  koruması, FAZ İ1). Aday RPC: `artist_image_backfill_candidates` (0143/0144).
- **KOTA GÜVENLİĞİ (§1.6):** cover_backfill (§10) ile AYNI ortak Spotify Client
  Credentials havuzunu paylaşır. Sanatçı başına 2 istek (/tracks + /artists) →
  cover'dan 2× ağır, o yüzden tur başına ≤60 sanatçı / 200 sn bütçe, batch küçük.
  **Zamanlama GECE + günde 2 tur (`7 1,13`) — bilinçli, Efendim: "yavaş ama
  emniyetli, ceza yemeyelim" (2026-07-28):** canlı ölçümde ortak Spotify havuzu
  cover_backfill'in KENDİ yüküyle bile sürekli 429 yiyordu (24 turun 11'i kota,
  7'si bloklu). İkinci bir tüketici havuzu daha da açlığa iter. Çözüm: sanatçı
  cron'u günde yalnız 2 kez, cover'ın en sakin olduğu GECE saatlerinde koşar →
  çakışma pratikte SIFIR. ~120 sanatçı/gün, 6.178 sanatçı ~1,5 ayda dolar.
  Tur başı `is_blocked(spotify)` → bloklu ise token bile almadan çıkar. 250ms
  geçit. 429 → ortak cooldown'a 1 saat damga. Kuyruk boşalınca `empty` döner.
  **Ceza-üstüne-ceza koruması (kod okumasıyla doğrulandı 2026-07-28):**
  `_with_retry` 429'da Retry-After>60sn ise HEMEN durur + 1 saat damga vurur,
  daha fazla istek atmaz; sonraki tur `is_blocked` görüp Spotify'a HİÇ dokunmaz.
  İki cron aynı havuza damga vurduğu için biri ceza yerse diğeri de otomatik
  susar — ceza paylaşılır, çoğalmaz.
- Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SPOTIFY_CLIENT_ID`,
  `SPOTIFY_CLIENT_SECRET` (kullanıcı token'ı YOK → `TOKEN_ENCRYPTION_KEY` gerekmez).
- ⚠ İlk gün gözetimle izle: `pipeline_runs` (run_type='artist_image_backfill')
  outcome'ları + `api_cooldowns`. `quota_hit=true` sık geliyorsa schedule'ı
  seyrelt (`7 */4` gibi) VEYA cover_backfill ile aynı anda çalışmadıklarından
  emin ol. `updated` artıyorsa sanatçı doluluğu tırmanır (canlı: %2,5'ten başladı).

## Ortak env değişkenleri (tüm cron servislerinde)
- `SUPABASE_URL` = yeni proje URL (`jcnkhyqxvufctjzvxrcp`)
- `SUPABASE_SERVICE_ROLE_KEY` = yeni service_role key
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`
- `TOKEN_ENCRYPTION_KEY` — worker'ın `platform_connections`'daki şifreli
  token'ları çözebilmesi için (recently-played cron'u ile eklendi, TS
  tarafıyla aynı değer).

### Sadece Health, YT Music Beğeni ve YT Music History servislerinde
- `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET` — hem `ytmusicapi`'nin
  OAuth custom client kurulumu (Health, `/yt/*` endpoint'leri) hem de
  `get_valid_youtube_token()`'ın (YT Music Beğeni cron'u) Google token
  refresh çağrısı için zorunlu (2026-07-03 canlı keşif: eksikliği hem
  401 hem "oauth_credentials not provided" hatasına yol açtı).
- `WORKER_URL` — YT Music History ve Nightly Sync cron'larının Health
  servisinin gerçek public domain'ine (`.../yt/history` vb.) HTTP
  atabilmesi için (`https://` önekli, sonda `/` olmadan).

### Sadece health servisinde
- `INTERNAL_API_TOKEN` (varsa korumalı endpoint'ler için)

### Opsiyonel ayar override'ları
- `SPOTIFY_ARTIST_DELAY_S` (varsayılan 1.5) — tekil /tracks ve /artists çağrıları arası bekleme
- `SPOTIFY_LOOKUP_MAX_RETRY_AFTER` (varsayılan 60) — 429 Retry-After cap'i (saniye)

## Önemli notlar
- Cron servisleri çalışıp çıkar; sürekli ayakta durmaz → Railway maliyeti düşük.
- Kota durumu DB'de (`api_cooldowns`); restart bilgi kaybetmez, amansız retry yok.
- Detaylı çalıştırma kaydı DB'de (`pipeline_runs`); Railway stdout kısa tutulur.
- ISRC backfill, Apple Music, MusicBrainz, pgmq KALDIRILDI.
- Genre kaynağı: **Deezer + Last.fm** (Spotify terk edildi — Dev Mode 23 saat kota).
- Last.fm key: `LAST_FM_API_KEY` (Railway'de bu isimle eklenmiş olmalı).
