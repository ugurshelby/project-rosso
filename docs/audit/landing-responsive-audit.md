# Landing & Auth — FAZ 0 Responsive Denetim Raporu

> **Tarih:** 2026-08-05  
> **Direktif:** `landing-auth-denetim-direktifi.md`  
> **Otoriteler:** `docs/design/katmanlar/landing-design.md` · `landing-page-rehberi.md`  
> **Kapsam:** Web marketing + auth + mobil giriş ekranı envanteri  
> **Kod değişikliği:** Yok (FAZ 0)

---

## 0. Özet karar

**Genel teşhis: yama değil, hedefli yeniden kurulum.**

Masaüstü anlatısı güçlü; mobil ve tablet bantlarında mekanik hatalar (gizleme, scale, aşırı scroll, hikâye kaybı) birikmiş. FAZ 1–6 sırasıyla omurga → hero → vitrin → sayfalar → auth → mobil onboarding uygulanmalı.

| Bileşen | Etiket | Gerekçe (kısa) |
|---|---|---|
| Responsive omurga (breakpoint, tip, viewport) | **YENİDEN YAZ** | 12+ farklı breakpoint; `100vh` + `100dvh` karışık; hex sızıntısı |
| Hero (metin + CTA) | **TUT** | Vaat ve tek CTA doğru; tipografi/spacing FAZ 1–2'de akışkanlaştırılacak |
| Hero kart yığını (`floatCards` / `heroVisual`) | **YENİDEN YAZ** | `<768px` tamamen gizli; tablet `scale(0.82)` — direktif yasakları |
| `IdentityMarquee` | **TUT** | Anlatıya hizmet ediyor; clip/mask + reduced-motion statik mod FAZ 2 |
| `RecapJourneyScroll` (lg+) | **TUT** | Pin + sticky doğru yönde; sağlamlaştırma FAZ 3 |
| `RecapJourneyScroll` (xs–md) | **YENİDEN YAZ** | 8×125dvh ≈ 10 ekran scroll; mobilde yarım pin veya snap galeri |
| `showcase-mockups` | **YENİDEN YAZ** | 117 hardcoded hex; `#f59e0b` amber yasak; 727 sabit px |
| Marketing nav | **TUT** | 320px'te nav linkleri ~4px taşma (gerçek yatay scroll yok) |
| Pricing / blog / help / privacy | **TUT** | Yapı sağlam; copy + tablo mobil FAZ 4 |
| Web auth kabuk | **YENİDEN YAZ** | Mobilde sol hikâye paneli tamamen kayboluyor (lg altı) |
| Auth formları | **TUT** | autocomplete, rate guard, safeNextPath mevcut; şifre göster/gizle eksik |
| Mobil `LoginScreen` | **YENİDEN YAZ** | Form-only; FAZ 6 perde açılışı onboarding yok |
| `/terms` sayfası | **KALDIR / EKLE** | Route yok; footer linki varsa 404 riski — FAZ 4'te karar |

---

## 0.1 Yapı envanteri

### Web — `(marketing)/`

| Dosya | Satır | @media | #hex | px sayısı |
|---|---:|---:|---:|---:|
| `marketing.module.css` | 2378 | 17 | 36 | 271 |
| `pricing/pricing.module.css` | 647 | 2 | 13 | 73 |
| `blog/blog.module.css` | 599 | 4 | 3 | 35 |
| `privacy/privacy.module.css` | 114 | 0 | 5 | 4 |
| `help/help.module.css` | 105 | 0 | 5 | 3 |
| `page.tsx` + layout | 339 | — | 0 | — |

### Web — `(auth)/`

| Dosya | Satır | @media | #hex |
|---|---:|---:|---:|
| `auth.module.css` | 552 | 5 | 2 |
| Form bileşenleri (4 akış) | ~481 | — | 0 |
| `auth-shell.tsx` | 71 | — | 0 |

### Marketing bileşenleri

| Dosya | Satır | @media | #hex | px |
|---|---:|---:|---:|---:|
| `showcase-mockups.module.css` | 2918 | 3 | **117** | **727** |
| `showcase-mockups.tsx` | 875 | — | 0 | — |
| `recap-journey-scroll.module.css` | 599 | 9 | 4 | 49 |
| `RecapJourneyScroll.tsx` | 296 | — | 0 | 2 |
| `IdentityMarquee.tsx` | 50 | — | — | — |
| Diğer (nav, footer, pricing-card, …) | ~200 | — | — | — |

### Paylaşılan stiller

| Dosya | 100vh | 100dvh | #hex |
|---|---:|---:|---:|
| `marketing-surfaces.css` | 1 | 0 | 4 |
| `marketing-theme.css` | 0 | 0 | 34 (token tanımı — kabul) |

### Mobil giriş — dosya haritası

```
apps/mobile/src/App.tsx          → AuthProvider + session gate
apps/mobile/src/lib/auth.tsx     → signInWithPassword, onAuthStateChange
apps/mobile/src/lib/supabase.ts  → expo-secure-store (token ✓)
apps/mobile/src/screens/LoginScreen.tsx  → tek form ekranı
apps/mobile/src/navigation/RootNavigator.tsx → 5 sekme (oturum sonrası)
```

---

## 0.2 Kırılma noktası envanteri

Marketing/auth kapsamında **12 farklı genişlik/yükseklik eşiği** (reduced-motion hariç):

| Eşik | Dosya sayısı | Tutarlı mı? |
|---|---:|---|
| `max-width: 480px` | 1 | Hayır |
| `max-width: 600px` | 1 | Hayır |
| `max-width: 640px` | 5 | Kısmen |
| `max-width: 767px` | 1 | Hayır |
| `max-width: 768px` | 1 | Hayır |
| `max-width: 899px` | 2 | Hayır |
| `max-width: 1024px` | 1 | Hayır |
| `min-width: 601px` | 1 | Hayır |
| `min-width: 768px` | 1 | Hayır |
| `min-width: 900px` | 2 | Hayır |
| `min-width: 1024px` | 2 | Hayır |
| `min-width: 1280px` | 1 | Hayır |
| `max-height: 700px` | 1 | Hayır |

**FAZ 1 hedefi:** `xs/sm/md/lg/xl/2xl` (6 token) — `docs/audit/faz0-overflow.json` ve `scripts/faz0-breakpoint-inventory.mjs` ile üretildi.

---

## 0.3 Görsel kusur avı (Playwright)

**Kanıt:** `docs/audit/before/` — 10 sayfa × 15 viewport = **150 tam sayfa PNG**  
**Sayfalar:** `/`, `/pricing`, `/blog`, `/blog/isrc-ile-eslestirme`, `/help`, `/privacy`, `/login`, `/register`, `/forgot-password`, `/update-password`  
**Viewport'lar:** 320, 360, 375, 390, 414, 430, 480, 600, 768, 834, 1024, 1280, 1440, 1920, 2560

### Gözlemler (temsili)

| Sayfa | 320px | 768px | 1024px |
|---|---|---|---|
| `/` (home) | Hero metin + CTA görünür; **kart yığını yok**; vitrin çok uzun | Tablet: kartlar `scale(0.82)` ile sıkışık | Asimetrik hero + pin vitrin iyi |
| `/login` | Yalnız form; **sol hikâye bandı yok** (Efendim'in ekran görüntüsü ile doğrulandı) | Aynı — split yok | Split-screen + mini recap kartı |
| `/pricing` | Plan kartları alt alta; karşılaştırma tablosu dar | Orta bant zayıf | İki kolon düzen |

**Not:** `/terms` route'u kodda yok — direktif listesinde var, FAZ 4'te eklenecek veya footer'dan kaldırılacak.

---

## 0.4 Otomatik taşma teshisi

**Çıktı:** `docs/audit/faz0-overflow.json` — **140 sayfa×viewport kombinasyonunda** en az bir taşan öğe.

### Gerçek yatay sayfa scroll'u (ayrı ölçüm)

| Sayfa | 320 | 390 | 768 |
|---|---|---|---|
| home | scrollWidth = clientWidth ✓ | ✓ | ✓ |
| pricing | ✓ | ✓ | ✓ |
| login | ✓ | ✓ | ✓ |

`.mkt-page { overflow-x: clip }` sayfa scroll'unu engelliyor; script yine de **kaynak öğeleri** listeliyor (direktif isteği).

### Tekrarlayan kaynaklar

1. **`marqueeTrack`** — kasıtlı geniş şerit (4279px @320); kenar maskesi/clip eksik → kelime kenarı kesik hissi
2. **`navLinks` / `navCta`** — 320px'te ~4px taşma (324 > 320)
3. **`heroAtmosphereOrb*`, `mkt-atmosphere__*`** — dekoratif blur, negatif `left`; kabukta `clip` gerekli
4. **`heroAccent` / uzun display metin** — dar ekranda sınırda (328px @320)
5. **Mockup iç sabit genişlikler** — vitrin içinde; mobilde okunurluk riski (FAZ 3)

---

## 0.5 Viewport birimi denetimi

| Birim | Konum (marketing/auth) | Risk |
|---|---|---|
| **`100vh`** | `pricing.module.css`, `marketing-surfaces.css` | iOS adres çubuğu zıplaması |
| **`100dvh`** | `marketing.module.css` (hero), `auth.module.css`, `recap-journey-scroll.module.css` (pin + calc) | Scroll sırasında layout kayması (direktif: FAZ 1'de `svh`) |
| **`22vh` (bridge)** | `recap-journey-scroll.module.css` | Pin bölgesi ile birlikte değişken |

**FAZ 1:** Tam ekran → `100svh`; pin sahne → `svh` tabanlı; `100vh` tamamen kaldır.

---

## 0.6 Scrolly mekaniği teşhisi

**Kaynak:** `RecapJourneyScroll.tsx` + `recap-journey-scroll.module.css` + `scrolly-timeline.ts`

| Soru | Bulgu |
|---|---|
| Pin mekanizması | **`position: sticky`** (`.stickyStage`, `top: 0`) — GSAP/fixed pin yok ✓ |
| Sahne yüksekliği | **`125dvh` × 8 sahne** + `bridge-height: clamp(11rem, 22vh, 15rem)` |
| Toplam scroll (ölçü) | **home @320px → scrollHeight ≈ 11 676px** (~14,6× viewport 800px) |
| Vitrin payı | ~8 × 125dvh ≈ **1000dvh** → tek başına ~10 ekran yüksekliği |
| Süre tahmini | Orta hız scroll (~1500 px/s) → vitrin **~5–7 sn**, tüm landing **~8 sn+** |
| Mockup genişlik | `showcase-mockups.module.css`: çok sayıda sabit `px`; `@container` kısmi — mobil varyant eksik |
| JS / performans | `motion/react` `useScroll` + çoklu `useTransform`; sahne başına transform/opacity ✓; **FPS kaydı FAZ 7'de** (4× throttle hedef ≥50) |

**Reduced motion:** Statik dikey yığın (`StaticScene`) mevcut — anlatı bütün ✓

**FAZ 3 önerisi (onay gerekir):** Mobilde sahne sayısı 8→5 indirgeme veya yarım pin düzeni.

---

## 0.7 Kısıt tespiti

| Kısıt | Etki |
|---|---|
| **Framer Motion** (`motion/react`) | Vitrin scroll scrub; mobil performans riski — alternatif yok, optimize edilecek |
| **Mockup CSS hacmi** (2918 satır) | Token/amber migrasyonu büyük diff |
| **`product-showcase.ts`** | Tek mock veri kaynağı ✓ — tutarlılık denetimi FAZ 3 |
| **Blog içeriği** | Statik `posts.ts` — CMS yok |
| **Next.js 16 marketing** | `next/image`, CSS modules, port 3847 |
| **Mobil** | Expo, secure-store ✓, OAuth/onboarding henüz yok |
| **`/terms` eksik** | Hukuki kapsam tamamlanmamış |

---

## 0.8 Copy gerilimleri (yasak ton taraması)

| Konum | Metin | Öneri |
|---|---|---|
| `pricing/page.tsx` meta | "Analitik ve kimlik…" | "Kimlik ve recap…" |
| `pricing/page.tsx` CTA | "Müziğini taşımaya başla" | "Hikâyeni başlat" / "Kayıt ol" |
| `pricing/page.tsx` gövde | "Temel analitik…" | "Temel kimlik…" |
| `page.tsx` kart | "Skor değil — ayna" | Olumlu kullanım (skor reddi) ✓ |
| Auth subtitle | "Müzik arşivine giriş yap" | "Kaldığın yerden devam et" |

---

## 0.9 Auth denetim notları (FAZ 5 öncesi)

| Madde | Durum |
|---|---|
| `autocomplete` email/password | ✓ login |
| `inputmode` / `type="email"` | ✓ web mobil klavye |
| Şifre göster/gizle + `aria-pressed` | ✗ yok |
| `safeNextPath` (open redirect) | ✓ |
| Login rate guard API | ✓ |
| Mobilde hikâye bandı | ✗ tamamen gizli (`leftPanel display:none`) |
| Türkçe `toLocaleLowerCase('en-US')` e-posta | Kontrol FAZ 5 |

---

## §9 — Tasarım önerileri (direktif §9, onay için)

### 1. Mobil hero kart şeridi → **Kayan yatay şerit (scroll-snap)**

```
[ Kimlik ] [ Recap ] [ Journey ]  →  (son kart yarım görünür)
```

**Neden:** 3D yığın dar ekranda çamur; gizleme anlatıyı zayıflatıyor. Snap + maske, landing-design asimetrisini mobilde korur.

### 2. Mobil vitrin → **Yarım pin (sticky mockup + akan metin + 8 nokta)**

Mockup üst ~%50 sticky; başlık/hook alttan değişir; arka plan rose→violet→wine yumuşak.

**Alternatif:** Yatay snap galeri — yarım pin FPS tutmazsa.

### 3. Mobil onboarding signature → **Perde açılışı (~1,2s ilk açılış)**

Siyah → gümüş spot → ROSSO mask reveal → 3 sahneli yatay anlatı → Spotify/e-posta kapısı.

**Neden:** Web kopyası değil; mobil tam ekran + haptik (`selectionAsync` sahne geçişi).

---

## Kanıt dosyaları

| Dosya | Açıklama |
|---|---|
| `docs/audit/before/*.png` | 150 tam sayfa ekran görüntüsü |
| `docs/audit/faz0-overflow.json` | Taşma script çıktısı (140 kayıt) |
| `scripts/faz0-audit-fast.mjs` | Taşma + screenshot otomasyonu |
| `scripts/faz0-css-inventory.mjs` | CSS metrik envanteri |
| `scripts/faz0-breakpoint-inventory.mjs` | Breakpoint envanteri |

---

## Sıradaki adım

**FAZ 1–6 uygulandı** (2026-08-05, `feature/phase-5`):

| Faz | Özet |
|---|---|
| FAZ 1 | Responsive omurga (`marketing-theme.css`, hero scroll-snap, `100svh`) |
| FAZ 2 | `IdentityMarquee` clip + `prefers-reduced-motion` statik şerit |
| FAZ 3 | `RecapJourneyScroll` mobil kısa scroll (`svh`, 72–80svh); showcase `#e8a04a` |
| FAZ 4 | Pricing copy (kimlik/recap); mobil karşılaştırma yatay kaydırma; `/terms` linki yok |
| FAZ 5 | Auth mobil hikâye bandı, `PasswordField`, e-posta normalize, `100svh` |
| FAZ 6 | Mobil `LoginIntro` + `LoginScreen` kapısı (`SecureStore`) |

FAZ 0 kanıt dosyaları geçerlidir; sonraki iş vitrin mockup hex migrasyonu (A-FAZ planı).
