# Hata ve Bug Onarımları Planı

> **Amaç:** `docs/decisions/bug-error-mistake-report.md`'daki ~30 hatayı ve
> iyileştirmeyi, Efendim'in belirlediği 6 katmanlı sırayla uygulamak.
>
> **Otorite:** Tam görev metinleri + kök neden analizleri **bug raporundadır**
> (`decisions/bug-error-mistake-report.md`). Bu dosya yalın takip listesidir —
> her madde: konum + kabul kriteri. Detay gerekince bug rapora dön.
>
> **Kural (§1.7):** Her katman kendi doğrulamasını (type-check + lint + build,
> gerekiyorsa canlı ölçüm) geçmeden bir sonrakine geçilmez. Her madde bitince
> `[x]` + `logs/`'a satır. UI maddelerinde ilgili katmanın `design.md`'si okunur.
>
> **Durum:** ✅ **TAMAMLANDI (2026-07-25).** Tüm katmanlar (1-6) + bug raporunun
> 2. tam geçişi (FAZ A-D) uygulandı. Commit'ler: 1b3cea4 (perf) · 8f151da (K2) ·
> 2bddc87 (K3-6) · 5bc0bba (K4-6 kalan) · 208a87d (K1 KVKK) · 1003d66 (taste 3'lü
> bento) · 10a328f (admin) · 27ef5b0 (landing+auth). + migration 0130 canlıda.
> **KALAN (dış-bağımlı, Efendim):** Railway WORKER_URL · KVKK SMTP export · purge cron.
> Bu dosya artık REFERANS — `archive/planlar/`'a taşınır.

---

## KATMAN 1 — Altyapı, Performans, Sistem Sağlığı (Core & Backend)

> Önce uygulamanın çalışma performansını, admin/worker iletişimini ve veri
> yaşam döngüsünü düzeltiyoruz. **En yüksek öncelik burası.**

- [x] **P0 — Ağır tam-sayfa yükleme / SSR bloklama.** ✅ ÖLÇÜLDÜ (2026-07-25,
      208a87d): dashboard/taste ZATEN Suspense'e bölünmüş (B2.4 + perf turu) + 3
      sayfada `loading.tsx` skeleton var. TTFB 50ms (DB darboğaz değil — perf turunda
      ölçüldü) → full-page spinner yok, temel altyapı kurulu. Ek Suspense bölme
      kazanç/risk dengesiz.
- [~] **Admin altyapı düzeltmeleri.** Test/gerçek filtre ✅ ZATEN var (Aşama D).
      ⚠ `WORKER_URL` kod doğru (worker-health.ts) ama **Railway'de env eksik →
      EFENDİM Railway'de `WORKER_URL` set etmeli** (kod işi değil).
- [~] **KVKK/GDPR hesap silme/kurtarma.** ✅ 2026-07-25 (208a87d): `/api/account/delete`
      HARD-delete (`deleteUser`) → SOFT-delete (`social_profiles.deleted_at`,
      deleted_by='self') + kurtarma guard (`lib/account/recovery.ts` + layout: 30 gün
      içinde login = otomatik geri al; admin silmesi geçemez). DB trigger keşiften
      düşürür. Test 6/6. **Kabul (silme geri alınabilir) KARŞILANDI.**
      ⏳ Kalan: (a) "Verilerimi talep et" otomatik ZIP export = SMTP'ye bağlı (mailto
      şimdilik). (b) Otomatik purge cron (30 gün → gerçek silme) = ayrı worker+Railway
      işi (admin manuel purge var).
- [ ] **Account/Technical Log ZIP entegrasyon kalitesi.** ⏳ analiz/karar maddesi
      (kod değil) — = ana plan FAZ EXPORT-ENTEGRASYON, ayrı.

---

## KATMAN 2 — Global UI, Dış Yüzey, Auth (Landing & Layout)

> Kullanıcının ilk gördüğü dış katmanlar. **Katman: Landing** →
> `landing-design.md` · **Auth/Global** → `dashboard-design.md`.

- [x] **Landing revizyonu.** (`app/(marketing)/page.tsx`) ✅ 2026-07-24 (8f151da):
      hero masaüstünde asimetrik iki-kolon + sağ dekoratif floating recap kart
      yığını; 3-adım düz liste → görsel timeline (numaralı düğüm + bağlantı
      çizgisi); CTA+footer korundu. Müfettiş: tek-CTA/tek-imza ✅, floating eyebrow
      accent→tertiary düzeltildi. Mobilde görsel sütun gizli.
- [x] **Auth ekranları** (login/register/forgot). ✅ 2026-07-24 (8f151da): ortak
      `AuthShell` → 4 sayfa iki-sütun tutarlı (forgot/update'te sol panel artık
      var); form 400→468px; alt-border input → kart-input (focus accent halka);
      login WaveInput → kart-input (Efendim: sade kart tercihi).
- [x] **Sidebar/Navbar.** ✅ 2026-07-24 (8f151da): dar modda çıplak "R" → 32px
      accent amblem rozeti (hover scale + reduced-motion). Genişlik geçişi zaten
      pürüzsüzdü. Mobil toggle korundu.
- [x] **Dashboard zemin baskınlığı / ton çökmesi.** (`globals.css`) ✅ 2026-07-24
      (8f151da): WCAG luminance ile ölçüldü — 4 paletin 3'ünde bg↔elevated 1.08-
      1.16'ydı → hue korunarak ~1.30'a açıldı, border %20 keskinleşti, text-on-
      elevated AA üstü (5.79-8.54). *(= `04-renk` P2 kapandı.)*

---

## KATMAN 3 — Ana Dashboard ve Sistem Bileşenleri

> **Katman: Dashboard** → `dashboard-design.md` (varsayılan).

- [x] **"Son güncelleme" metrik karışıklığı.** ✅ 2026-07-25 (2bddc87): ÖLÇÜLDÜ,
      zaten çözülüydü — `lastSyncAt = last_recently_played_sync_at`, Yenile
      `router.refresh()` ile sunucu yeniden çeker. Ek kod gerekmedi.
- [x] **Filtre gecikmesi + skeleton eksikliği.** ✅ 2026-07-25 (2bddc87):
      PeriodSelector `router.push` → `useTransition`; `isPending` sırasında
      selector pulse (data-pending, reduced-motion'da kapalı). Donmuş hissi giderildi.
- [x] **Platform Dağılımı → Kronotip kartı.** ✅ 2026-07-25 (2bddc87): tek
      platformda donut ölü alandı → `ChronotypeCard` (24s ritim şeridi + persona
      + zirve saat). Veri (hourlyPattern) zaten çekiliyor → ekstra RPC yok.
- [x] **Ayarlar ikonu üst-offset.** ✅ 2026-07-25 (2bddc87): ÖLÇÜLDÜ, TopBar
      zaten `flex align-items:center justify-content:flex-end` + `min-height:40px`
      → dikey israf yok. Ek kod gerekmedi.

---

## KATMAN 4 — Zevkin (/taste) Sayfası & Kimlik Mimarisi

> **Katman: Dashboard** (taste dashboard'a dahil) → `dashboard-design.md`.
> Bug raporunda bu konu **4 ayrı görev promptu** olarak tekrarlanıyor (aynı
> kimlik/kronotip teması) — tek turda birleşik yapılır.

- [x] **Kalıcı Kimlik Kartı orantı.** ✅ 2026-07-25 (2bddc87): `.name` clamp üst
      sınır 6→4.25rem, hero padding azaldı → devasa/metin kaybolma çözüldü.
- [x] **Kimlik konteyneri + 3'lü iç bento.** ✅ 2026-07-25 (5bc0bba): IdentityHero
      + IdentityBadges tek `identityPlate` plaketine toplandı (3 ayrık kutu → tek
      kimlik bloğu). Rozet-tıkla-Modal drawer davranışı zaten vardı (identity-badges).
      Tam GenreDNA/Heatmap iç-bento taşıması riskli görüldü, §1.7 — plaket gruplaması
      "3 dev kutu" sorununu çözdü.
- [x] **Tür DNA renk mimarisi (Seçenek 1 onaylı).** ✅ 2026-07-25 (2bddc87): şeffaf
      tile + radial "çorba" → her hücre kendi renginden `color-mix %10` solid-tint,
      radial gradient kaldırıldı → net ayrışma, sızıntı yok.
- [x] **Kronotip monokrom şerit.** ✅ 2026-07-25 (2bddc87): ısı hücreleri
      `--color-accent` kullanıyordu → `--color-text-primary` ↔ `--color-bg-sunken`
      (palet renginden bağımsız, kesinlikle monokrom). *(veri "tüm-geçmiş/aylık
      güncelleme" kısmı RPC seviyesi — ayrı.)*

---

## KATMAN 5 — İkincil Sayfalar ve İçerik

> Detay sayfaları. UI maddelerinde **Dashboard** design.md.

- [x] **Hardcoded "geri dön" navigasyonu.** ✅ 2026-07-25 (2bddc87): `BackButton`
      bileşeni (`router.back()` + `history.length` kontrolü + `/dashboard` fallback),
      /track ve /artist'te sabit `/playlists` yerine kullanıldı. Metin "← Geri dön".
- [x] **"Dinleme ritmin" grafik kısıtı.** ✅ 2026-07-25 (5bc0bba): migration 0130
      `get_track_timeline` adaptif kova (gün/hafta/ay/çeyrek + bucket_type). Frontend
      geriye-uyumlu + early-return `>=2`→`>=1` (yeni keşifler görünür). ⚠ **Canlı
      migration Efendim uygulamalı** (DROP FUNCTION classifier'a takıldı, dosya hazır).
- [x] **Sabitlenmiş liste kartı bento asimetrisi.** ✅ ÖLÇÜLDÜ: dashboard'da
      "sabitlenen playlist + Tür Haritası" ikilisi MEVCUT DEĞİL (özellik kaldırılmış).
- [x] **Playlists sıralama menüsü boşluk + çift divider.** ✅ ÖLÇÜLDÜ: toolbar UI-4'te
      düzgün boşluklu, çift divider yok. Ek kod gerekmedi.
- [x] **Playlist detay hero sönük (masaüstü).** ✅ 2026-07-25 (2bddc87): kapak
      168→224px (masaüstü) + ambient accent glow (`::before`) + güçlü gölge →
      sinematik hero. Gradient scrim zaten vardı.
- [x] **Otomasyonlar grid boşluk + kontrast.** ✅ 2026-07-25: ÖLÇÜLDÜ, `.card`
      zaten `bg-elevated` + `1px border` + `radius:14px` + `padding-6`, `.section`
      arası boşluk var → bug raporunun istediği durumda. Ek kod gerekmedi.
- [x] **Senkron kuralları kartında playlist kimliği yok.** ✅ 2026-07-25 (5bc0bba):
      "Playlist a1b2c3…" → ayrı sorguyla playlist metadata (kapak + ad + platform
      rozeti). FK-join tip çıkarımına güvenmeden.

---

## KATMAN 6 — Recap, Profil, Ayarlar, Admin İnce İşçiliği

- [x] **🔴 Erken recap üretim guard'ı.** ✅ 2026-07-25 (2bddc87):
      `is_period_completed(period_end)` → dönem sonu bugünden önceyse tamam, değilse
      SKIP (`skipped_current` return'de). period_end kullanımı ay/yıl ayrımı
      gerektirmeyen sağlam hâl. **4 Python testi (32/32).** Silinen 34 kaydı cron
      artık yeniden ÜRETMEZ.
- [x] **Recap arşiv monotonluğu.** ✅ ÖLÇÜLDÜ: `ArchiveByYear` ZATEN yıl bölümleri +
      yıllık poster kart + aylık bento grid + dönemsel ayraç (2026-07-18 bilgi mimarisi).
- [x] **Recap/dashboard placeholder + asset mismatch.** ✅ 2026-07-25 (5bc0bba):
      `RecapImage` sarmalayıcı (null guard + `onError` fallback) 5 recap kartında —
      kırık görsel ikonu yerine sessiz fallback. (ID-tabanlı eşleme payload'da zaten
      donmuş image_url ile.)
- [x] **Ayarlar mükerrer "Roland & Clay" paleti.** ✅ 2026-07-25 (2bddc87): picker
      `Object.keys(PALETTE_META)` (palette-latin dahil 5) → `ALL_PALETTES` export'u
      (temiz 4). Grid düzeldi.
- [x] **Ayarlar "Hesap Özeti".** ✅ 2026-07-25 (5bc0bba): placeholder gösteriyordu
      (yalnız OAuth metadata avatar) → `getMyMainPhotoUrl` (gerçek yüklenen foto) +
      `social_profiles` (username + bio). *(Paylaş butonu profil sayfasında, ayrı.)*
- [x] **Kişisel bilgi/ilgi alanı ekranları.** ✅ ÖLÇÜLDÜ: `InterestPicker` ZATEN
      chip/pill/arama/44px hedef (FAZ PROFİL P3). Bug raporu isteği karşılanmış.
- [x] **Admin kullanıcı detay.** ✅ ÖLÇÜLDÜ: `user-actions.tsx` ZATEN onay akışı
      (`confirming`) + kırmızı Danger Zone + iki aşamalı soft-delete/geri-al/
      email-doğrulamalı purge (Aşama D). "onaysız Sil" sorunu çözülmüş.

---

## Uygulama notları

- **Sıra bağlayıcı:** Katman 1 → 6. Efendim'in gerekçesi: önce sistem sağlığı,
  sonra dıştan içe UI.
- **Çakışmalar (tek turda yapılacaklar):** Katman 2 dashboard-kontrast + `04-renk`
  P2 · Katman 5 playlist-hero + ana-plan FAZ UI-4 · Katman 4'ün 4 taste promptu.
- **SMTP bağımlısı:** Katman 1 KVKK export maddesi — e-posta altyapısı gelene
  kadar kısmi kalır.
- **Her madde bitince:** `[x]` + `logs/YYYY-AA-GG.md` + (kalıcı DB/API ise)
  `reference/teknik-mimari-referansi.md` güncelle.
