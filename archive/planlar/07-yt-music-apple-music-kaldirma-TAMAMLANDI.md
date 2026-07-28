# Plan 07 — YT Music + Apple Music'i Kaldır, Rosso Saf Spotify Olsun

> **Karar (Efendim, 2026-07-28):** *"YT Music'i egale edelim, komple Rosso'dan
> ayıralım, Apple Music de öyle. Belki ilerde playlist taşıma için başka bir web
> sitesi yaparız ama Rosso'da buna gerek yok. Tamamen Spotify ile devam edelim."*
>
> Taşıma özelliği de kaldırılıyor (hedefi YT/Apple'dı; Spotify→Spotify anlamsız).

## Neden — ölçülmüş gerçek (§1.5, 2026-07-28)

| Kanıt | Değer |
|---|---|
| platform_connections | spotify 3 aktif · yt_music **1** (test, token ölü) · apple_music **0** |
| sync_rules | 2 kural, **ikisi de hedef yt_music** |
| migration_jobs | 17 iş, **hepsi spotify→yt_music** |
| YT cron sağlığı | ytmusic_liked "token yenilenemedi" · ytmusic_history 500 — her gün hata |

→ Silme **sıfır gerçek kullanıcı verisi kaybı** (hepsi test verisi). YT/Apple bakım
yükü + hata kaynağı; kullanılmıyor.

## Kapsam — katman katman (her adım kendi commit'i + type-check/lint/test)

### Katman 1 — Worker (Python)
- **Sil:** `cron/ytmusic_history.py`, `cron/ytmusic_liked.py`, `pipeline/ytmusic_history_runner.py`,
  `pipeline/ytmusic_liked_runner.py`, `services/ytmusic*.py`, `services/youtube_token.py`,
  `services/apple_jwt.py`, `services/yt_throttle.py`, `routers/ytmusic_router.py`
  + ilgili testler.
- **Düzenle (Spotify dalı KALIR):** `jobs/nightly_sync.py`, `jobs/auto_playlist_generator.py`,
  `sync/diff.py`, `sync/strategy.py`, `health.py`, `routers/internal_router.py`,
  `recently_played_runner.py` (yalnız yt/apple referansları).
- **Bonus temizlik:** `cron/catalog_backfill.py` + `pipeline/catalog_backfill.py`
  (ölü — isrc_backfill devraldı, Railway'de servisi yoktu). `migration_queue` cron da.

### Katman 2 — Next.js API
- **Sil:** `src/app/api/yt-music/*`, `src/app/api/apple-music/*`, `src/app/api/migrate/*`
  + testleri.
- **Düzenle (Spotify kalır):** `api/auth/token-status`, `api/automations/playlist-rule`,
  `api/playlists/generate`, `api/mood/create-playlist`, `api/playlists/[id]/sync-rule`.

### Katman 3 — Taşıma özelliği (tümü)
- **Sil:** `src/lib/migration/` (engine, queue, normalize, fetch-retry), `/migrate` sayfası
  (zaten /playlists'e redirect'ti), `components/migrate/*`, `components/playlists/migrate-panel*`,
  `manual-playlist-creator`'daki taşıma kısmı.

### Katman 4 — UI temizliği (Spotify KALIR)
- **Düzenle:** ayarlar (platforms, automations), dashboard, landing (`(marketing)/page`),
  blog/posts, help, privacy, `charts/donut-chart` (platform listesi),
  `sync-rules-list`, `sync-toggle`, `auto-playlist-rule`, `PinnedPlaylist`,
  `layout.tsx`, `globals.css`. YT/Apple ikon/buton/metin çıkar.

### Katman 5 — DB (forward-fix migration, §1.8)
- `platform` CHECK'inden yt_music + apple_music çıkar (yeni değer eklenmesin).
- Test verisi temizle: yt_music platform_connections, yt hedefli sync_rules,
  spotify→yt_music migration_jobs.
- ⚠ Geri alınamaz veri silme → migration'da açıkça, sadece TEST verisi (canlı ölçüldü).

### Katman 6 — Railway (Efendim)
- ✅ **YAPILDI (2026-07-28):** "Beğenilen Videolar Cron" + "YT Music History Cron" silindi.
- Kalan: catalog_backfill/migration_queue Railway'de zaten servisi yok — ek iş yok.

## Korunacaklar (DOKUNULMAZ)
Spotify bağlantı/senkron/recently-played · 3 kullanıcı · recap/taste/mood ·
playlist OLUŞTURMA (Spotify) · nightly_sync + auto_playlist'in **Spotify** kısmı.

## Doğrulama
Her katman: `npm run type-check` + `lint` + `test` (web) / `pytest` (worker).
Kapanışta: tam web test + tam worker test, sıfır regresyon.
