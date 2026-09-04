# Rosso — Ana Üretim Planı (TAMAMLANDI)

> **2026-09-04:** Kişisel Rosso kapsamında tüm açık işler ve dayanıklılık adımları tamamlandı.
> Bu plan arşivlendi: `docs/archive/planlar/00-rosso-ana-plan-TAMAMLANDI-2026-09-04.md`.
>
> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey.

---

## Panel — Tamamlandı

- [x] **Vercel `OWNER_EMAIL`** — production (`holocraftai@gmail.com`) + kod yedeği
- [x] **Supabase kayıt** — migration `0282_kisisel_auth_kayit_kapisi.sql` (canlıya uygulandı)
- [x] **Spotify allowlist** — kod OAuth'ta sahip dışını kesin olarak reddeder
- [x] **Eski INACTIVE proje** — kod referansı yok, kişisel kullanım devrede

---

## Dil — İngilizce ürün (2026-09-03) — Tamamlandı

- [x] Arayüz + üretim şablonları İngilizce (web, mobil, admin)
- [x] Mevcut kimlik kelimeleri ve aylık playlist adları (DB + Spotify)
- [x] Canlıya `0283_identity_words_and_playlist_names_en.sql` uygulandı

---

## Dayanıklılık & Kendi Kendini Onarma (2026-09-04) — Tamamlandı

- [x] Spotify bağlantısı self-healing (401'de anında yenileme ile dinlemeleri kurtarma)
- [x] Otomatik canlandırma (web girişinde pasif bağlantıyı taze anahtarla canlandırma)
- [x] Auto-playlist üretiminde bayat token açığının kapatılması (`_get_spotify_access_token`)
- [x] Enrichment fast cron CPU tüketim kapısı (24 saat aralık ile free tier koruması)
- [x] Log saklama ve temizleme cron'u (`log_cleanup.py`, `nightly.py`)
- [x] Canlıya `0284_log_retention_cleanup.sql` uygulandı (test edildi; 26.360 eski log temizlendi)

---

## Bilinçli Olarak Kapalı (Tetik Yok)

Sosyal ölçek, Kimlik-V2 Google/Apple paneli, Yankı allowlist, LCP kimlikli
ölçüm, tasarım görsel onay kuyruğu — kişisel üründe açık iş değil.
Teknik borç tablosu (Timescale, Extended Access, …) duruyor; kullanıcı=1
iken hiçbiri tetiklenmez.
