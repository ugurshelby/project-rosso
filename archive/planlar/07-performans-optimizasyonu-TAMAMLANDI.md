# Performans Optimizasyonu — Dashboard Katmanı Sayfaları

> **Amaç:** `/dashboard`, `/taste`, `/playlists` Lighthouse skorunu **60'lardan
> 80-90'a** çıkarmak. Efendim'in tespiti (2026-07-24): *"tek eksiğimiz performans,
> 60'larda kalıyor, çok büyük eksik."*
>
> **Yöntem:** project rules §1.5 (ölç, tahminle kod yazma) + §1.7 (önce basit çalışan
> hal, katman katman). Her adım Lighthouse ile **doğrulanır**, sonra bir sonrakine
> geçilir. Görsel/performans doğrulaması Efendim'in Lighthouse raporundan gelir (§4.5).
>
> **Kaynaklar:** Lighthouse `lighthouse/24-07-2026/` (baz) + `-part2/` (görsel
> fix sonrası) · canlı ölçüm · dış öneri raporu (2026-07-24, §1.5 ile doğrulandı).

---

## MEVCUT DURUM (part2 Lighthouse — görsel fix sonrası)

| Sayfa | Skor | LCP | TBT | TTI | Hedef |
|---|---|---|---|---|---|
| /dashboard | 69 | 3.5s | 940ms | 6.0s | 85+ |
| /dashboardalltime | 57 | 5.9s | 880ms | 6.6s | 85+ |
| /taste | 66 | 5.3s | 550ms | 5.5s | 85+ |
| /playlists | 56 | 6.2s | 420ms | 6.9s | 85+ |

**Core Web Vitals hedefi:** LCP < 2.5s · TBT < 200ms · CLS < 0.1 (zaten 0 ✅).
**Test koşulu:** mobil, 4× CPU throttle, 2 Mbps, `simulate` (ucuz telefon senaryosu).

## ÇÖZÜLENLER (bu turdan önce — 2026-07-24, commit'lendi)

- ✅ **DB cache** (0127): `recap_listening_summary` alltime 7sn→2,4ms. Ama TTFB
  zaten 50ms'di — DB kullanıcının hissettiği gecikme DEĞİLdi. Yine de cold-start +
  cron yükü için değerli. → **DB darboğaz değil, kesin.**
- ✅ **/playlists lazy** (`c08c2d0`): 204 kapak eager → lazy. Görsel 3035KB→611KB,
  TBT 2070ms→420ms.
- ✅ **Storage transform** (`227faf4`): CoverArt `sizedUrl`, kendi Storage
  görselleri 640px sabit → istenen boyut. Dashboard görsel 1011KB→261KB. Canlı
  test: 111KB→2KB (~47×).

---

## KÖK NEDEN TEŞHİSİ (ölçüldü, doğrulandı)

Skor 60'larda çünkü darboğaz **byte değil, iki şey: JS execution + kritik yol.**

### A. JavaScript / Main-Thread (TBT + TTI'nin kaynağı) 🔴 EN BÜYÜK
- `25k72r_fk62v6.js` chunk **3 sayfada da ~1.2sn execution** (framework+React runtime).
- **116 `'use client'` bileşeni** — her biri tarayıcıda hydrate edilir.
- **`motion/react` (framer-motion) 27 dosyada** — ağır animasyon, her biri JS+client.
- `unused-javascript: ~124 KB` (Lighthouse).
- bootup-time 2.4s, mainthread-work 4.5s (4× CPU throttle altında).

### B. Font — kritik render yolu 🔴 (Efendim'in öneri raporu yakaladı, ben kaçırmıştım)
- **18 woff2 dosyası / 241 KB, HER sayfada.** 6 aile: Geist, Geist Mono,
  Archivo Black, Bebas Neue, **Barlow Semi Condensed (5 ağırlık!)**, Bodoni Moda.
- Dashboard/taste/playlists yalnız Geist(+Mono)+Bebas kullanıyor olmalı; Barlow
  (sosyal/journey), Bodoni (journey), Archivo (recap/marketing) bu sayfalarda
  gereksiz yükleniyor. Hepsi `<html>`'e global bağlı.
- Bodoni zaten `preload:false` ✓ ama yine indiriliyor.

### C. LCP görseli
- Dashboard'da kalan tek büyük görsel: **profil fotoğrafı 261KB jpg** (signed URL,
  `sizedUrl` dokunamıyor — transform üretim anında gerekir). Güçlü LCP adayı.
- ⚠ Lighthouse LCP-element audit'i `simulate` modda boş — LCP elemanı kesin
  doğrulanamadı, profil foto en olası aday.

### D. Kaynak ipuçları (eksik)
- **preconnect / dns-prefetch YOK** (layout.tsx'te sadece font preload notu).
  Supabase Storage + Spotify CDN için el sıkışma her seferinde sıfırdan.

---

## UYGULAMA PLANI (öncelik + risk sırası, §1.7 katman katman)

> Her FAZ kendi Lighthouse doğrulamasını geçmeden sonrakine geçilmez.
> Düşük risk → yüksek risk. Kolay kazanç önce.

### FAZ PERF-1 — Kaynak ipuçları + profil foto (DÜŞÜK risk, hızlı) ✅ KOD BİTTİ (`7d2a199`)
- [x] **Preconnect** eklendi (`layout.tsx <head>`): Supabase Storage origin
      (env'den, preconnect+crossOrigin) + Spotify CDN 2 varyant dns-prefetch.
- [x] **Profil fotoğrafı transform** (`my-avatar.ts`): sidebar avatarı
      `createSignedUrl` + `transform: {width:128, webp, quality:80}`. Yalnız
      sidebar (dashboard layout) — büyük /profile fotoğrafı dokunulmadı.
- [ ] ⏳ **Doğrula: Lighthouse** (deploy sonrası, Efendim) — LCP + görsel byte düşmeli.
- **Kabul:** profil foto < 20KB, preconnect network'te görünür.

### FAZ PERF-2 — Font optimizasyonu ✅ KOD BİTTİ (`623bb7a`)
- [x] **Font kullanım haritası** (grep): dashboard=Bebas ✅ · Barlow/Archivo=0 ·
      taste=Barlow 1 rozet · playlists=Barlow 0.
- [x] **preload ayrımı**: Archivo(font-display) + Barlow(font-social) → preload:false.
      Bodoni zaten false. Geist/GeistMono/Bebas (dashboard katmanı) preload kaldı.
      Fontlar SİLİNMEDİ — CSS değişkeni çalışır, ancak o katman render edince iner.
- [ ] ⏳ **Doğrula: Lighthouse** — dashboard font dosya sayısı 18→azalmalı.
- **Kabul:** dashboard ilk yük font sayısı düşer, tipografi.md kimliği bozulmadan.
- Not: Barlow ağırlık kısma (5→?) ertelendi — preload kapatınca dashboard'ı
  etkilemiyor; ağırlık denetimi ayrı, düşük öncelikli.

### FAZ PERF-3 — JS/hydration azaltma ✅ KISMEN (`9d3d1e9`) — motion parçası bitti
- [x] **Bundle analizi**: `25k72r` = **rootMainFiles** (her sayfada ortak
      framework/React runtime). Doğrudan küçültülemez — asıl kaldıraç hydration
      yükü (client component + motion) azaltmak.
- [x] **`motion/react` denetimi**: 27→20 dosya. 7 dosya framer-motion'ı SADECE
      `useReducedMotion` için çekiyordu → ortak `use-prefers-reduced-motion` hook
      (hafif matchMedia). StatBar/FreshnessBar (dashboard above-the-fold) +
      playlist-recommendations + 4 profile kartı. Build başarılı.
      ⚠ `listenings-content` (gerçek motion.div) + recap/journey animasyonları
      DOKUNULMADI — kimlik/davranış korundu.
- [x] **`'use client'` denetimi (PERF-3b)** — 116 bileşen tarandı (interaktivite
      yok = gereksiz client). **SONUÇ: kod tabanı zaten temiz.** recap/journey/
      design hariç SADECE 2 gerçek gereksiz client:
      - `identity-hero.tsx` → ✅ server'a çevrildi (parent taste/page SERVER →
        gerçek kazanç, hydration bundle'ından çıktı).
      - `migration-card.tsx` → parent migrate-client CLIENT → çevirmek fayda
        vermez (client parent zaten client'a çeker), DOKUNULMADI (§1.7).
      **Ders (§1.5): "116 gereksiz client" varsayımı YANLIŞTI** — körlemesine
      dokunsam risk alır, kazanç almazdım. Ölçüm kurtardı.
- [ ] ⏳ Doğrula: Lighthouse — TBT düşmeli.
- **Kabul:** TBT < 300ms → Lighthouse doğrulaması. JS kazancı çoğunlukla motion
  azaltmadan (PERF-3) geldi; client-component temizliği marjinaldi (kod zaten iyi).

### FAZ PERF-4 — Görsel format + son rötuş ✅ KOD BİTTİ (`fe23117`)
- [x] `sizedUrl` + `format=webp` (canlı test 2434→2000). Test 4/4.
- [~] `fetchpriority="high"` — EKLENMEDİ: LCP-element audit simulate modda boş,
      körlemesine priority yanlış (§1.5). LCP kesinleşince eklenebilir.
- [x] Cache-Control zaten var: `/api/images/track` `max-age=86400 immutable`.
      Storage transform kendi cache header'ını verir.
- **Kabul:** görsel byte minimum ✅ (webp+boyut). LCP < 2.5s → Lighthouse doğrulaması.

---

## ÖLÇÜM DİSİPLİNİ (§1.5)

- ⚠ **Tek Lighthouse ölçümü gürültülü** (part2'de playlists SI 4.7s→14.4s anomalisi,
  TBT bazı sayfalarda arttı). Her faz sonrası ideal olarak **2-3× ölçüm ortalaması**.
- Lighthouse'u Efendim alır (§4.5 — Jarvis tarayıcı açmaz). Jarvis kod/canlı DB ölçer.
- "Skor arttı" demeden önce Lighthouse kanıtı şart — dünkü "test geçti, canlıda
  bozuk" dersi.

## BEKLENEN SONUÇ

Faz sıralı bitince: LCP < 2.5s (görsel+font+preconnect), TBT < 200ms (JS azaltma),
skor **85-90**. Büyük dinamik projede kabul edilebilir standart (öneri raporu:
mobilde 90+ ideal, 85-95 kabul edilebilir).
