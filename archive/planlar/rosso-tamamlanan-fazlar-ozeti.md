# Rosso — Tamamlanan Fazlar Özeti (2026-07-19 kesimi)

> Buradaki her şey **bitti ve canlıda**. Ana plandan (`active/00-rosso-ana-plan.md`)
> 2026-07-19'da buraya taşındı — active klasörü yalnız bekleyen işi göstersin diye.
> Kronolojik değil, konu bazlı gruplu. Her satır tek cümle — "nasıl yapıldı"
> sorusu için ilgili commit/log/migration'a bakın, burada anlatılmaz.
>
> **Bu dosyadan ÖNCEKİ arşiv:** `rosso-plan-tamamlanan-fazlar.md` (2026-07-17
> kesimi, 13 bölüm/7 blok — Platform Auth, FAZ A/B, erken altyapı fazları).
> İkisi birbirinin devamı, çakışmaz.

---

**Tasarım sistemi:** Tipografi 9→5 font ailesine indirildi (Bebas/Barlow/Archivo
Black/Bodoni Moda) · Green Butter paletinde amber vurgu 60:30:10 ayrışması ·
Recap sayfası bilgi mimarisi (arşiv toggle kalktı, yıl-bölümlü liste) · gece UI
turu (tıklanabilir yüzeyler, loading iskeletleri, progressive blur, 4 katman
renk/tipografi ayrışması: ürün/sosyal/anlatı/admin).

**Taste modülü (FAZ P6):** Çekirdek tamamen canlı — iki şerit (Şu An/Değişmeyenler),
katmanlı kimlik rozetleri, tür DNA + entropi, davranışsal katman, haftalık
materializasyon cron'u. Kritik REST 1000-satır bug'ı 7 yeni RPC ile kapatıldı
(migration 0106).

**Recap & Journey büyük revizyonu (2026-07-14 karar turu):** Journey ritüel
kilidi, tür→palet arka plan sistemi, Instagram Stories navigasyonu, backend
terminoloji taraması. İlkeler: `recap-journey-tasarim-ilkeleri.md`.
*(Not: ritüel kilidi 2026-07-19'da FAZ D ile KALDIRILDI — bkz. aşağıda.)*

**Recap & Journey algoritmik anlatı kaldırma (2026-07-19):** Recap yıllık deck
12→10 kart (Hikâyen + Tek Cümlede silindi), çerçevesiz tam viewport mimarisi,
Journey'de anlatı motoru + anket + kilit sistemi tamamen kaldırıldı.
Commit `a59fcd0` + `a02d14b`. Plan: `done/recap-journey-anlati-kaldirma-ve-tam-viewport-plani.md`.
⬜ Görsel doğrulama (`/screenshots`) hâlâ yapılmadı.

**Platform görsel sistemi (FAZ IMG):** Runtime proxy + lazy-cache (`/api/images/*`)
— track/album/playlist/artist görselleri, ToS-uyumlu.

**Recap & Playlist backend:** `build_recap` RPC + persona motoru + aylık cron ·
otomatik + manuel playlist üretimi (`get_top_tracks_for_rule` RPC + cron).

**Mobil V1 (2026-08-06):** MR/MJ sinematik parite · M7 offline · M8 APK pipeline ·
16 ekran. Plan: `archive/planlar/05-mobil-v1-teknik-plan-TAMAMLANDI.md`.
Devam: `docs/plans/06-mobil-v2-teknik-plan.md`.

**YT Music device-code OAuth geçişi:** Web redirect flow `ytmusicapi` ile
uyumsuzdu, device-code akışına taşındı — bağlantı çalışıyor (playlist yazma
kütüphane seviyesinde hâlâ kırık, bizim kodumuzda düzeltilecek bir şey yok).

**Admin panel ayrı servis:** `apps/admin` monorepo, Railway'de canlı, PIN+Supabase
auth. D1-D4 içerik iyileştirmeleri (soft-delete, test/organik ayrımı, 403 yalanı
düzeltmesi, kota aktifliği) tamamlandı — kalan D5/D6 küçük, ayrı dosyada.

**Gece oturumu B2 performans turu (2026-07-18/19):** Font bütçesi · `getUser()`
cache · CoverArt toplu endpoint · Suspense streaming · kod bölme · ölü
three.js bağımlılıkları · styled-components sökümü. REVOKE önleyici (migration
0107-0109) · sayfalama sınıf-hatası RPC'si (0110) · gender/gender_pref kanonik
CHECK (0111) · RLS 77 policy sarmalama (0112).

**Revizyon planı (Efendim'in 8 sayfalık notu, 2026-07-18/19):** Palet 3. renk +
tipografi denetimi · Homepage mikro düzenlemeler · Taste kimlik kartı redesign ·
Playlist sayfası araç bölümü taşıma + öneri sistemi v1.1 (5 öneri + Refresh) ·
Mesajlar toggle rengi · Keşif filtre paneli (yaş slider'ı, redesign) · Mobil
nav Date/Music mode-switch · Landing Page hero + özellikler.

**Worker sağlamlaştırma (FAZ G):** Export timeout fix · stale-job recovery ·
genre enrichment Deezer+Last.fm'e geçiş.

**FAZ EXPORT-V2 — Account Data + Technical Log işleme (2026-07-19):** Sistem
zaten %85 kuruluydu ama hiç canlıda çalışmamıştı; 3 boşluk kapatıldı
(`export_type` yazımı, `matched_events`/`skipped_events` karnesi, UI 3 ZIP tipi
anlatımı). **Canlı doğrulandı:** Efendim gerçek ZIP'leri yükledi, SQL ile
ölçüldü, tüm tablolar dry-run tahminleriyle örtüşen sayılarla doldu.
Detay: `docs/reference/export-zip-sistemi.md`.
