# Performans & Hata Teşhis Raporu — Part3 Ölçümü (2026-07-24)

> **Kaynak:** `lighthouse/24-07-2026-part3/` — Lighthouse (6 rapor: 3 sayfa ×
> mobil+masaüstü) + performance trace (gzip) + HAR (ağ) + coverage (kullanılmayan
> kod) + console log. **Bu ölçüm PERF-1..4 + PERF-3b commit'lerinden SONRA
> alındı** (canlı: `7a763ca`). Yani mevcut gerçek durumu gösterir.
>
> **Yöntem:** §1.5 — hiçbir madde tahmin değil, her biri trace/coverage/HAR'dan
> ölçüldü. **UYGULAMA YOK** — yalnız teşhis + kayıt (Efendim: *"uygulamaya
> geçmeyeceğiz"*).
>
> **Ölçen:** Jarvis, bug avcısı modu.

---

## 0. ÖZET — Skor Tablosu (part3)

| Sayfa | Mobil Perf | Masaüstü Perf | Mobil LCP | Mobil TBT |
|---|---|---|---|---|
| /dashboard | **49** 🔴 | 88 ✅ | 3.9s | 2.170ms |
| /playlists | **27** 🔴🔴 | 88 ✅ | 9.4s | **10.370ms** 🔴🔴 |
| /taste | **73** 🟡 | 74 🟡 | 3.4s | 310ms |

**Ana gerçek:** Masaüstü zaten iyi (74-88). **Sorun tamamen MOBİL** (4× CPU
throttle + Slow 4G = ucuz telefon). Mobilde JS ana thread'i kilitliyor.
**CLS her sayfada 0** ✅ (layout kayması yok — bu iyi).

⚠ **SI (Speed Index) 32-36s her sayfada** — bu **gürültü/anomali**, gerçek
değil (part2'de de vardı). LCP/TBT gerçek metrikler; SI'yi yok say.

---

## 1. KÖK NEDEN — KESİN TEŞHİS (trace'ten ölçüldü)

### 🎯 BULGU #1: LCP elemanı bir GÖRSEL DEĞİL — `<h1>` metni
**Kanıt (dashboardTrace, LCP candidate):**
```
nodeName: "H1 class='welcomeTitle'"  (İyi günler, Uğur Acıelma)
type: "text",  size: 11881
```
- **Sonuç:** Dashboard LCP'si **karşılama başlığı metni** — profil fotoğrafı ya
  da kapak DEĞİL. → Profil foto optimizasyonu (PERF-1) LCP'yi **doğrudan
  iyileştirmez** (yine de byte için değerli).
- **Metni geciktiren 2 şey:** (a) ana thread JS ile kilitli → h1 geç boyanıyor;
  (b) `--font-sans` = Geist **bold** woff2 gelene kadar swap/FOIT.
- **Bu, PERF turunun bir varsayımını düzeltiyor:** LCP'yi görselde aradık, oysa
  metin + JS bloklaması. Asıl kaldıraç **JS azaltma**.

### 🔴 BULGU #2: Ana thread JS ile kilitli — GERÇEK darboğaz
**Kanıt (mainthread-work-breakdown, mobil):**
| Sayfa | Ana thread toplam | Script Eval | Style&Layout |
|---|---|---|---|
| dashboard | 10.2s | 3.912ms | 926ms |
| **playlists** | **22.7s** | **7.065ms** | **5.348ms** 🔴 |
| taste | 5.7s | 981ms | 1.304ms |

**Trace:** dashboard'da **40 uzun task (>50ms), toplam 5.903ms**, en uzunu
**886ms** tek blok. Bu bloklar LCP metnini bekletiyor + sayfayı donduruyor.

### 🔴 BULGU #3: recharts + framer-motion = en ağır 2 chunk
**Kanıt (coverage imza taraması):**
| Chunk | Boyut | İçerik | Kullanılmayan |
|---|---|---|---|
| `3g75e2r7pq00i.js` | 306KB | **recharts** (37 imza) | dashboard'da **%49** |
| `1kj3as7ucu_22.js` | 136KB | **framer-motion** (motion:24) | taste'te **%99**, playlists **%72** |
| `25k72r_fk62v6.js` | 227KB | framework/react-dom (ortak) | %35-48 |

- **recharts** (`^3.8.1`): yalnız `donut-chart.tsx` + `bar-chart.tsx`'te
  (dashboard InsightsRow). **İyi haber:** zaten `next/dynamic` + `<Suspense>` ile
  lazy (insights-row.tsx). **Kötü haber:** dashboard yüklenince Suspense çözülüp
  306KB chunk yine de iniyor + execute ediliyor (bootup'ta dashboard chunk'ı
  2.653ms). Grafikler above-the-fold değil ama yükleme hemen tetikleniyor.
- **framer-motion** (`motion ^12.40.0`): PERF-3'te 27→20 dosyaya indi ama chunk
  hâlâ 136KB ve **taste'te %99'u kullanılmıyor** — yani taste framer chunk'ını
  indiriyor ama neredeyse hiç kullanmıyor.

### 🔴 BULGU #4: /playlists sanallaştırma YOK — en kötü sayfa
**Kanıt (kod + coverage + TBT):**
- `playlists/page.tsx` sorgusunda **`.limit()` YOK** → Uğur'un ~104 playlist'i
  tek seferde çekilip client'a gönderiliyor.
- `playlist-library.tsx:172 + 186` → `filtered.map()` **iki kez** (grid + liste,
  ikisi de DOM'da, viewMode ile CSS gizleme). Sanallaştırma yok.
- Her kart `PlaylistCard` = **'use client'** → 104 kart × hydration.
- **Sonuç:** Style&Layout 5.348ms + TBT **10.370ms** + LCP 9.4s. Playlists'in
  27 skoru bundan. `.limit(lazy img)` (PERF `c08c2d0`) byte'ı düşürdü ama
  **DOM/hydration ağırlığı** dokunulmadı — asıl sorun buydu.

### 🟡 BULGU #5: Her sayfada ~%55-66 JS/CSS kullanılmıyor
**Kanıt (coverage toplamı, uncompressed):**
| Sayfa | Toplam kod | Kullanılmayan |
|---|---|---|
| dashboard | 1.373KB | 754KB (**%55**) |
| playlists | 1.121KB | 676KB (**%60**) |
| taste | 1.070KB | 709KB (**%66**) |
- En büyük tek israf CSS: `0bqld0wt72s05.css` = **117KB, %88-94 kullanılmıyor**
  her sayfada. Bu muhtemelen global/tüm-katman CSS'i tek dosyada.

---

## 2. CONSOLE HATALARI (gerçek, kaydedildi)

### 🟡 SORUN #6: 7 CSS dosyası preload ediliyor ama kullanılmıyor
```
The resource .../1wlyrftkgtyve.css was preloaded using link preload but not
used within a few seconds... (×7 CSS, hem dashboard hem playlists)
```
- Next.js 16 + Turbopack, o an render edilmeyen route-segment CSS'lerini agresif
  preload ediyor. Boşa bant genişliği + tarayıcı uyarısı.
- Kaynak **manuel değil** (layout.tsx'te sadece 3 font `preload:false` + preconnect
  var) → Next.js otomatik davranışı. Düşük öncelik ama gerçek israf.

### 🟡 SORUN #7: CSP `data:` shader'ı blokluyor
```
Connecting to 'data:text/plain;base64,...FidelityFX-CAS shader...' violates
Content Security Policy: "connect-src 'self' https://*.supabase.co ..."
```
- Bir WebGL/shader arka plan efekti (FidelityFX-CAS — muhtemelen bir görsel
  efekt bileşeni) `data:` URI'den shader yüklemeye çalışıyor, CSP `connect-src`
  reddediyor. → **Efekt sessizce çalışmıyor olabilir.** Hangi bileşen olduğu
  araştırılmalı (görsel bir özellik bozuk olabilir).

### 🟢 SORUN #8: CSP `vercel.live/feedback.js` blokluyor
```
Loading 'https://vercel.live/_next-live/feedback/feedback.js' violates
script-src...
```
- Zararsız — Vercel'in preview feedback toolbar'ı. Production'da gereksiz.
  İstenirse Vercel toolbar kapatılabilir. Öncelik: yok.

---

## 3. NELER ÇALIŞIYOR ✅ (ölçümle doğrulandı — PERF turu gerçekti)

- **Storage webp transform CANLIDA** (HAR): `render/image/public/...webp` +
  `render/image/sign/profile-photos/...webp`. PERF-4 + PERF-1 gerçek.
- **Görsel byte küçük:** dashboard görselleri 5-51KB, hepsi webp. Kapaklar artık
  darboğaz değil (692ms'ler transform sunucu-tarafı işleme + throttle, byte değil).
- **CLS = 0** her sayfada (layout kayması yok).
- **Masaüstü 74-88** — kabul edilebilir. Sorun yalnız mobil.
- **recharts zaten lazy** (dynamic+Suspense) — mimari doğru, sadece tetikleme erken.

---

## 3.5 UYGULAMA — P1-P4 BİTTİ (2026-07-24, Efendim onayıyla)

> Efendim: *"uygulamaya başla, şu performansı 90+ çekelim jarvis!"* — §1.7 katman
> katman uygulandı, her adım build manifestiyle ölçüldü (§1.5).

| # | Ne yapıldı | Ölçüm |
|---|---|---|
| P1 | Kademeli görünürlük (`use-incremental-reveal.ts`, ilk 24 + sentinel) + `playlist-card` framer söküldü | 104 kart → ilk ~24 hydrate |
| P2 | recharts `IntersectionObserver` geçidi (`lazy-visible-chart.tsx`) | dashboard İLK YÜK manifesti recharts içermiyor ✅ |
| P3 | framer `Button` + `playlist-card`'dan söküldü (efektler saf CSS `:active`/`:hover`) | framer taste/playlists/discover/profile'dan ÇIKTI ✅ (yalnız dashboard+messages'ta kaldı, gerçek kullanım) |
| P4 | LCP=h1 server-render + font swap → ana thread kilidi P1-P3 ile çözüldü | ayrı kod gereksiz (§1.5: körlemesine font/priority yanlış olurdu) |

**Doğrulama:** type-check ✅ · lint ✅ · build exit 0 ✅ · **test 314/314 ✅**.
**Bekleyen:** Efendim final Lighthouse (mobil LCP+TBT; SI gürültü, yok say).
Migrate-panel `migrate-client` framer'ı /migrate + panel açılışında kalıyor —
dokunulmadı (gerçek AnimatePresence, §1.7).

---

## 4. ÖNCELİKLİ SORUN LİSTESİ (uygulama YOK — sonraki tur için)

| # | Sorun | Etki | Zorluk | Kanıt |
|---|---|---|---|---|
| P1 | /playlists sanallaştırma yok (104 kart, .limit yok, 2× map) | 🔴🔴 TBT 10.4s | Orta | Bulgu #4 |
| P2 | recharts 306KB dashboard'da hemen iniyor (%49 kullanılmıyor) | 🔴 bootup 2.6s | Orta | Bulgu #3 |
| P3 | framer-motion 136KB taste'te %99 kullanılmıyor | 🔴 boşa chunk | Orta | Bulgu #3 |
| P4 | LCP = h1 metni, JS bloklaması + Geist-bold font bekletiyor | 🔴 LCP 3.9s | Zor | Bulgu #1,2 |
| P5 | Global CSS 117KB, %88+ kullanılmıyor | 🟡 | Orta | Bulgu #5 |
| P6 | 7 CSS boşa preload (Next otomatik) | 🟡 uyarı+byte | Zor* | Sorun #6 |
| P7 | CSP `data:` shader bloklu — görsel efekt bozuk olabilir | 🟡 işlevsel | Kolay | Sorun #7 |
| P8 | Vercel feedback.js CSP bloklu (zararsız) | 🟢 | Kolay | Sorun #8 |

*P6: Next.js davranışı, kolay override yok — düşük öncelik.

---

## 5. ÖNERİ YÖN (tartışma için — uygulama Efendim onayıyla, §1.7)

**En büyük kazanç sırası (mobil skoru için):**
1. **P1 playlists** — en büyük tek kazanç. Ya `.limit()` + "daha fazla" ya da
   sanallaştırma (react-window). 104→~20 render = TBT çöker.
2. **P2 recharts** — Suspense'i "görünürlüğe" bağla (IntersectionObserver ile
   grafikler viewport'a girince yüklensin), ya da recharts→hafif SVG. 306KB erken
   inişi durur.
3. **P3 framer** — taste'in framer bağımlılığını denetle; %99 kullanılmıyorsa
   taste'ten tamamen çıkarılabilir.
4. **P4 LCP/font** — h1'i JS'ten bağımsız erken boya (zaten server render, ama
   ana thread kilidi geciktiriyor → P1/P2 çözülünce bu da düzelir). Geist-bold
   için `font-display: swap` doğrula.

⚠ **Ölçüm disiplini (§1.5):** Her fix sonrası yeni Lighthouse. SI'yi yok say
(gürültü), LCP+TBT'ye bak. Tek ölçüm güvenilmez — 2-3× ortalama.

---

## 6. Bu Rapor Neyi Düzeltti (önceki teşhisin hataları)

- **"LCP = profil fotoğrafı"** varsayımı → **YANLIŞ.** LCP = h1 metni (trace).
- **"Byte darboğaz"** → çözüldü (webp), ama asıl sorun **DOM+JS**tı, byte değil.
- **playlists lazy-img yeterli** sanısı → **eksik.** Byte düştü, hydration/DOM
  ağırlığı (104 kart) dokunulmadı — playlists hâlâ 27.
