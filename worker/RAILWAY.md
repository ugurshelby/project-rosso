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
- **Albüm kapağını da yazar (plan 08, 2026-08-05).** Kapak `/me/player/
  recently-played` yanıtında ZATEN geliyordu ve atılıyordu; kör dolgu cron'u
  sonra aynı görseli AYRI istekle topluyordu. Artık okunup `tracks.image_url`'e
  yazılır → **ek Spotify isteği yok**, Dashboard'un "Son Dinlenenler" bölümü
  DB'den hazır gelir.
  ⚠ Mevcut kapağı EZMEZ (`.is_("image_url","null")`): kendi Storage kopyamız
  geçici Spotify CDN linkinden değerlidir.

## 5. Playlist tazeleme cron
- Cron schedule: `0 */12 * * *` (günde 2 kez)
- Start command: `python -m app.cron.playlist_refresh`
- Spotify playlist'lerini `snapshot_id` diff ile tazeler (değişmemişse item
  fetch yapmaz); değiştiyse `playlist_tracks`'ı sil + sırayla yeniden ekler.

## 6. ⛔ Nightly sync cron — KALDIRILDI (2026-08-26)

> Servis Railway panelinden kaldırılmalı. Kod dosyaları (`app/jobs/nightly_sync.py`,
> `app/sync/`, `app/cron/nightly_sync_cron.py`) silindi.

**Neden kaldırıldı:** `sync_rules`'daki platformlar-arası (Spotify/Apple
Music/YT Music arası A→B kopyalama) playlist senkron kurallarını işliyordu.
Rosso plan 07'den beri (2026-07-28) saf Spotify — kod hem kaynak hem hedefi
aynı Spotify playlistinden okuyordu, fark HER ZAMAN boş çıkıyordu. Cron her
gece hiçbir şey yapmadan "başarılı" logluyordu; `sync_rules` tablosu zaten
2026-08-08'de 0 kayıt ölçülmüştü. `sync_rules`/`sync_runs` tabloları
DURUYOR (silme ayrı onay ister), yalnız kod/cron kaldırıldı.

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

## 10-11. Kapak + Sanatçı görseli dolgu cron'ları — ⛔ EMEKLİ (2026-08-05)

> **Durum: DURDURULDU.** Servisler Railway panelinden kaldırıldı.
> Kod dosyaları (`app/cron/cover_backfill.py`, `app/cron/artist_image_backfill.py`
> ve runner'ları) **silinmedi** — ileride tek seferlik elle çalıştırma
> gerekebilir. Karar ve gerekçe: `docs/plans/08-gorsel-mimarisi-paket-ici-gorsel.md`

**Neden kaldırıldı (Efendim, 2026-08-05):**
> *"Kör dolguyu direkt kaldırabiliriz. Paketlerin içine görselleri almak
> yeterli, anlık görmeye bağlı çekme de zamanla bize yeter. Kör dolgu bize
> limit kaybettiriyor boşuna."*

**Ölçüm (2026-08-04, 7 gün):**

| Bulgu | Değer |
|---|---|
| `cover_backfill` bloklu tur oranı | %25 → **%71** (7 günde 3 kat) |
| Günlük yazılan görsel | 596 → **461** (düşüyor) |
| Ceza durumu | ölçüm anında **aktif** (`cover_backfill_429`) |
| Kuyruk | 26.090 track — çoğu hiçbir pakette/playlist'te YOK |

Cron saatlik uyanıp ceza bitmeden 429 yiyor, cezayı tazeliyordu: **verim
düşerken ceza artıyordu.** Bu sırada paketlerdeki 49 kritik eksik bekliyordu
(hepsinin `spotify_id`'si vardı — ~13 saniyelik iş).

**Yerine ne geldi:**

1. **Görsel artık paketin alanı** (migration 0214): `user_period_pkg.top_tracks`
   ve `top_artists` `image_url` taşır. Journey ve Mood zaten taşıyordu.
2. **Son dinlenenler kendi kapağını yazar:** `/me/player/recently-played` yanıtı
   albüm görselini ZATEN içeriyordu, kod onu atıyordu — artık okunup `tracks`'a
   yazılıyor. **Ek Spotify isteği YOK**, mevcut israf kalktı.
3. **Keşif yüzeyleri lazy kalır:** artist/track detay gibi öngörülemeyen
   yerlerde `CoverArt` görseli o an çeker, arka planda Storage'a yazar; sonraki
   açılışta DB'den hazır gelir. Bu sistem zaten vardı ve kendi kendini
   dolduruyor.

⚠ **Kaldırma sonrası ölçülecek:** 1 hafta boyunca paketlerdeki görsel doluluğu
düşüyor mu? Düşmüyorsa karar doğrulanmış olur. `api_cooldowns`'da
`cover_backfill_429` kaydının kaybolması da beklenir.
