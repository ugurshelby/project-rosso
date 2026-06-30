# Railway Kurulum — Worker (Cron-Tabanlı)

> Mimari: spec `docs/superpowers/specs/2026-06-29-worker-yeniden-kurgu-design.md`
> Worker artık sürekli ayakta durmaz; cron'lar iş yapıp çıkar. Durum DB'de.

Üç ayrı Railway servisi (hepsi aynı repo `worker/` dizininden):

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

## Ortak env değişkenleri (üç serviste de)
- `SUPABASE_URL` = yeni proje URL (`jcnkhyqxvufctjzvxrcp`)
- `SUPABASE_SERVICE_ROLE_KEY` = yeni service_role key
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`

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
