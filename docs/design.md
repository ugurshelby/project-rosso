# Rosso — Design System

> **Versiyon:** 2.0  
> **Tema:** Sistem tercihi (dark/light)  
> **Karakter:** Kişisel arşiv — sıcak ama veri odaklı  
> **Tipografi:** Geist  
> **Accent:** Amber — tek, kasıtlı, nadir

---

## 1. Tasarım Felsefesi

Rosso, müziği "analiz eden" soğuk bir araç değil — kullanıcının müzik hafızasını tutan **kişisel bir arşiv**. Tasarım bu ikiliği yansıtır: veri odaklı ama insani. Sayılar kuru tablo değil, kişisel hikâyenin parçası gibi hissettirilir.

### Anayasal Prensipler

**1. İlk 50 Milisaniye Kazanır — Halo Etkisi**  
Kullanıcı dashboard'a ilk girdiğinde karmaşıklık değil, netlik görür. Hero bölümü (Recap'teki büyük sayı, Dashboard'daki karşılama) tek bir şeye odaklanır. Birden fazla "en önemli şey" yoktur.

**2. Bilişsel Yük = Güvensizlik**  
Neyin nerede olduğu 3 saniyede anlaşılır. Sidebar navigasyon 5 item ile sınırlı. Section başlıkları etiket değil, yön gösterir: "Bu Haftaki En Çok Dinlediklerin" → kullanıcı ne göreceğini bilir.

**3. Zirve-Son Kuralı — Mikro Etkileşimler**  
Kullanıcı her sayfayı hatırlamaz ama bazı anları hatırlar. Export tamamlandığında progress ring'in amber'dan yeşile geçişi. Migration başarılı olduğunda "127/134 şarkı taşındı" mesajı. Bu anlar kasıtlı olarak tasarlanır.

**4. Boşluk = Lüks**  
Sıkışık arayüz ucuz hissettirir. Card'lar arası mesafe, sayfa padding'i ve section'lar arası beyaz boşluk statüsü gösterir. Boşluk israf değil, hiyerarşidir.

**5. Amber Sadece Bir Kez Parlar**  
Bir sayfada en fazla 1-2 amber element. Accent rengi her yerde olursa hiçbir yerde olmaz. Amber gördüğünde kullanıcı refleks olarak tıklar — bu refleksi korumak için amber nadir kullanılır.

**6. Netlik Güzelliği Döver**  
"Şarkılarını taşı" butonu "Migration İşlemini Başlat"tan daha iyidir. Her label, her buton metni, her hata mesajı kullanıcının dilinde yazılır — sistem dilinde değil.

**7. Ghost Button Yasağı**  
Çizgiden ibaret (içi boş) "hayalet butonlar" kullanılmaz. CTA butonları solid amber background ile çevresiyle yüksek kontrastlı olur. Tıklanabilirlik tartışmasız görünür olmalıdır.

**8. Performans Tasarımın Parçasıdır**  
3 saniyeden uzun yükleme süreleri tasarım başarısızlığıdır. Resimler optimize edilir, animasyonlar işlevseldir, 3D efektler yoktur.

---

## 2. Renk Sistemi

### Renk Dağılımı — 60-30-10 Kuralı

```
%60 → Nötr zeminler (bg, bg-elevated, bg-sunken)
%30 → Metin ve border'lar (text-primary, border)
%10 → Amber accent — SADECE odak noktaları
```

### CSS Custom Properties

```css
:root {
  /* ─── Amber Accent ─── */
  --color-accent:          #F59E0B;   /* Ana amber — CTA, highlight */
  --color-accent-hover:    #D97706;   /* Hover state */
  --color-accent-subtle:   #FEF3C7;   /* Light bg tint */
  --color-accent-muted:    rgba(245, 158, 11, 0.12); /* Subtle bg */

  /* ─── Light Mode ─── */
  --color-bg:              #FAFAFA;   /* Ana arka plan */
  --color-bg-elevated:     #FFFFFF;   /* Card, modal */
  --color-bg-sunken:       #F4F4F5;   /* Input, code block */
  --color-border:          #E4E4E7;   /* Divider, card border */
  --color-border-strong:   #D4D4D8;   /* Input border */

  --color-text-primary:    #18181B;   /* Ana metin */
  --color-text-secondary:  #71717A;   /* Yardımcı metin */
  --color-text-tertiary:   #A1A1AA;   /* Placeholder, disabled */
  --color-text-inverse:    #FFFFFF;   /* Koyu bg üzeri */

  /* ─── Semantik ─── */
  --color-success:         #10B981;
  --color-warning:         #F59E0B;   /* Accent ile aynı */
  --color-error:           #EF4444;
  --color-info:            #3B82F6;

  /* ─── Platform Renkleri ─── */
  --color-spotify:         #1DB954;
  --color-apple:           #FC3C44;
  --color-yt-music:        #FF0000;
}

[data-theme="dark"] {
  --color-bg:              #09090B;   /* Zinc-950 */
  --color-bg-elevated:     #18181B;   /* Zinc-900 — card */
  --color-bg-sunken:       #27272A;   /* Zinc-800 — input */
  --color-border:          #27272A;
  --color-border-strong:   #3F3F46;

  --color-text-primary:    #FAFAFA;
  --color-text-secondary:  #A1A1AA;
  --color-text-tertiary:   #71717A;
  --color-text-inverse:    #18181B;

  --color-accent-subtle:   rgba(245, 158, 11, 0.15);
}
```

### Amber Kullanım Protokolü

```
Amber KULLANILIR (sayfa başına 1-2 instance):
  ✅ Tek primary CTA butonu
  ✅ Aktif nav item (nokta veya underline)
  ✅ Progress bar, loading state
  ✅ "En çok dinlenen" vurgu metni — tek bir yerde
  ✅ Focus ring (erişilebilirlik — zorunlu)
  ✅ Export tamamlandı / Migration başarılı zirvesi

Amber KULLANILMAZ:
  ❌ Başlıklar (okunaksız kontrast)
  ❌ Her card'da veya tekrar eden elementlerde
  ❌ İkincil butonlar
  ❌ Hata durumları (error kırmızı kullanır)
  ❌ Dekoratif amaçla, anlam taşımadan
```

---

## 3. Tipografi

**Font:** Geist (Vercel) — Next.js ile native gelir  
**Felsefe:** Tipografi kişiliği taşır. Geist temiz ve teknik ama soğuk değil — kişisel arşiv karakteriyle uyumlu.

```tsx
import { Geist, Geist_Mono } from 'next/font/google'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
```

### Type Scale

```css
--text-xs:    0.75rem;    /* 12px — label, badge, meta */
--text-sm:    0.875rem;   /* 14px — secondary text, nav */
--text-base:  1rem;       /* 16px — body, default */
--text-lg:    1.125rem;   /* 18px — card title */
--text-xl:    1.25rem;    /* 20px — section title */
--text-2xl:   1.5rem;     /* 24px — page subtitle */
--text-3xl:   1.875rem;   /* 30px — page title */
--text-4xl:   2.25rem;    /* 36px — hero stat */
--text-5xl:   3rem;       /* 48px — büyük sayı (recap) */

--font-normal:   400;
--font-medium:   500;
--font-semibold: 600;
--font-bold:     700;

--leading-tight:   1.25;
--leading-normal:  1.5;
--leading-relaxed: 1.625;

--tracking-tight:  -0.025em;  /* Büyük başlıklar — sıkıştırılmış */
--tracking-normal: 0;
--tracking-wide:   0.05em;    /* Uppercase label */
```

### Hiyerarşi Kuralları

Boyut ve kontrast farkı hiyerarşiyi kurar — F-deseni veya renk değil.

```
Recap büyük sayı (47 gün):
  font-size: var(--text-5xl)
  font-weight: var(--font-bold)
  letter-spacing: var(--tracking-tight)
  color: var(--color-text-primary)
  → Sayfadaki en büyük ve en koyu element bu olur

Sayının altındaki etiket:
  font-size: var(--text-sm)
  font-weight: var(--font-medium)
  color: var(--color-text-secondary)
  letter-spacing: var(--tracking-wide)
  text-transform: uppercase
  → "Ses kısılmış" — sayıyı güçlendirir, yarışmaz

Card başlıkları:
  font-size: var(--text-lg)
  font-weight: var(--font-semibold)
  → Ne görüldüğü bir bakışta anlaşılır

Body / açıklama:
  font-size: var(--text-base)
  font-weight: var(--font-normal)
  color: var(--color-text-secondary)
  → Uzun paragraf yoktur; tarayıcı için tasarla, yazar için değil

Monospace (URI, teknik veri):
  font-family: var(--font-geist-mono)
  font-size: var(--text-sm)
```

### Metin Yazım Kuralları

- Kullanıcının dilini kullan: "Playlist Taşı" → "Migration Başlat" değil
- Aktif fiil: "Kaydet", "Taşı", "Bağlan" — "Submit", "Proceed" değil
- Hata mesajları özür dilemez, ne yapılacağını söyler: "Bağlantı kurulamadı — yeniden dene" ✓ / "Bir hata oluştu" ✗
- Boş ekranlar davet eder: "Henüz playlist yok — ilk playlist'ini taşı →"
- Metin yaz, yarıya indir, tekrar yarıya indir

---

## 4. Spacing & Layout

### Spacing Sistemi — 4px Grid

```css
--space-1:   0.25rem;   /* 4px */
--space-2:   0.5rem;    /* 8px */
--space-3:   0.75rem;   /* 12px */
--space-4:   1rem;      /* 16px */
--space-5:   1.25rem;   /* 20px */
--space-6:   1.5rem;    /* 24px */
--space-8:   2rem;      /* 32px */
--space-10:  2.5rem;    /* 40px */
--space-12:  3rem;      /* 48px */
--space-16:  4rem;      /* 64px */
--space-20:  5rem;      /* 80px */

/* Border radius */
--radius-sm:   0.375rem;  /* 6px — badge, tag */
--radius-md:   0.5rem;    /* 8px — input, button */
--radius-lg:   0.75rem;   /* 12px — card */
--radius-xl:   1rem;      /* 16px — modal, sheet */
--radius-2xl:  1.5rem;    /* 24px — büyük card */
--radius-full: 9999px;    /* pill — avatar, chip */

/* Container */
--container-sm:  640px;
--container-md:  768px;
--container-lg:  1024px;
--container-xl:  1280px;
--container-max: 1440px;
```

### Layout Yapısı

```
┌─────────────────────────────────────────────────┐
│  Sidebar (240px fixed)  │  Main Content Area     │
│                         │                        │
│  Logo (32px)            │  Header (64px)         │
│  ─────────────────      │  ──────────────────    │
│  Navigation (5 item)    │                        │
│  ─────────────────      │  Content               │
│  Platform badges        │  max-width: 1280px     │
│  ─────────────────      │  padding: 0 32px       │
│  User profile           │                        │
└─────────────────────────────────────────────────┘

Mobile (< 768px):
  Sidebar → bottom navigation (5 item, icon + label)
  Content → full width, padding: 0 16px
  Card grid → single column
```

### Boşluk Kullanım Mantığı

```
Section arası:          var(--space-12) — 48px
Card içi padding:       var(--space-6)  — 24px
Card'lar arası gap:     var(--space-4)  — 16px
İkon + label gap:       var(--space-2)  — 8px
Input padding:          var(--space-2) var(--space-3)

Kural: Bir element "sıkışmış" hissettiriyorsa padding 1 adım artır.
Boşluk ucuz değildir — boşluk lüksü kodlar.
```

---

## 5. Component Sistemi

### Buton Hiyerarşisi

```
Primary  → amber solid bg, beyaz text — tek ana CTA
           GHOST BUTON YASAK — içi dolu ya da kullanma
Secondary → border (1px solid) + muted text, bg yok — ikincil aksiyon
Ghost    → sadece text, hover'da çok hafif bg — nav, subtle aksiyon
Danger   → kırmızı solid — silme, bağlantı kesme
Icon     → sadece ikon, square — toolbar aksiyonları
```

```css
/* Primary — solid, yüksek kontrast, tıklanabilirlik tartışmasız */
.btn-primary {
  background: var(--color-accent);
  color: var(--color-text-inverse);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-4);
  font-weight: var(--font-medium);
  font-size: var(--text-sm);
  transition: background var(--duration-base) ease;
}
.btn-primary:hover        { background: var(--color-accent-hover); }
.btn-primary:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }

/* Secondary — border görünür ama amber'a çekilmiyor */
.btn-secondary {
  background: transparent;
  border: 1px solid var(--color-border-strong);
  color: var(--color-text-primary);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-4);
  font-weight: var(--font-medium);
  font-size: var(--text-sm);
  transition: border-color var(--duration-base) ease;
}
.btn-secondary:hover { border-color: var(--color-text-secondary); }
```

### Card Yapısı

```css
/* Base card */
.card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
}

/* Tıklanabilir card — hover'da belirginleşir, amber'a gitmez */
.card-interactive {
  transition: border-color var(--duration-base) ease,
              box-shadow var(--duration-base) ease;
  cursor: pointer;
}
.card-interactive:hover {
  border-color: var(--color-border-strong);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

/* Stat card — recap sayfasındaki büyük sayı blokları */
.card-stat {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.card-stat .value {
  font-size: var(--text-4xl);
  font-weight: var(--font-bold);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text-primary);
}
.card-stat .label {
  font-size: var(--text-xs);
  font-weight: var(--font-medium);
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}
```

### Input

```css
.input {
  background: var(--color-bg-sunken);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  transition: border-color var(--duration-base) ease;
  width: 100%;
}
.input:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px var(--color-accent-muted);
}
.input::placeholder { color: var(--color-text-tertiary); }
```

### Platform Badge

```tsx
const platformConfig = {
  spotify:     { color: '#1DB954', label: 'Spotify' },
  apple_music: { color: '#FC3C44', label: 'Apple Music' },
  yt_music:    { color: '#FF0000', label: 'YouTube Music' },
}
```

---

## 6. İkon Sistemi

**Kütüphane:** Lucide React  
**Boyut standardı:** 16px (sm), 20px (default), 24px (lg)  
**Stroke width:** 1.5px (Lucide default — değiştirme)  
**Kural:** Her ikon görünür bir label veya `aria-label` ile birlikte gelir. Tek başına ikon kullanılmaz.

```tsx
import { Music, ListMusic, BarChart2, ArrowLeftRight, Settings } from 'lucide-react'

// Navigasyon — sidebar ve bottom bar
Music          → Recap / Ana sayfa
ListMusic      → Playlist'lerim
BarChart2      → İstatistikler
ArrowLeftRight → Taşı (Migration)
Settings       → Ayarlar

// Platform ikonları — özel SVG, Lucide'de yok
// /public/icons/ klasöründe saklanır
```

---

## 7. Motion & Animasyon

**Felsefe:** Her animasyon bir geçişi veya durumu anlatır — "yapabildiğim için" değil.  
Animasyon kullanıcının yolculuğunu yönlendirir; dikkat dağıtmaz.

```css
/* Süre token'ları */
--duration-fast:   100ms;  /* Renk, opacity değişimi */
--duration-base:   150ms;  /* Hover, border */
--duration-slow:   250ms;  /* Modal açılış, sheet */
--duration-slower: 350ms;  /* Toast, progress */

/* Easing */
--ease-default: cubic-bezier(0.16, 1, 0.3, 1);  /* Snappy, overshoot yok */
--ease-in:      cubic-bezier(0.4, 0, 1, 1);
--ease-out:     cubic-bezier(0, 0, 0.2, 1);
```

### Animasyon Haritası

```
Kullanılan animasyonlar — her biri bir anlamı var:

button / a / input  → 150ms ease  (renk, border) — tıklanabilirliği onaylar
card hover          → 150ms ease  (shadow, border) — seçilebilirliği gösterir
modal / sheet açılış → 250ms ease-out (translateY + opacity) — odak geçişi
sidebar collapse    → 200ms ease  (width) — alan yönetimi
progress bar        → 300ms ease  (width) — ilerlemeyi gerçek zamanlı gösterir
toast              → 350ms ease  (slideIn + fadeIn) — zirve anı — dikkat çeker
progress ring      → 1s linear loop (stroke-dashoffset) — işlem devam ediyor

Yasak animasyonlar:
  ❌ Scroll-triggered parallax (performans ve baş dönmesi)
  ❌ Sayfa girişinde karmaşık stagger dizileri
  ❌ 3D transform efektleri
  ❌ Sürekli dönen/pulse eden elementler (işlem dışı)
```

```css
/* Erişilebilirlik — zorunlu, her animasyonda */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 8. Özel Rosso Componentleri

### Progress Ring — Export İşleme

ZIP export sırasında gösterilir. Amber SVG ring, tamamlandığında yeşile geçer.  
**Bu, Zirve-Son Kuralı'nın kasıtlı tasarım anıdır.**

```
İşlem devam ediyor:
  ◯ %67  —  "67.420 event işlendi"
  [amber stroke, clockwise animation]

Tamamlandı:
  ◉ %100  —  "Tüm veriler yüklendi"
  [yeşile geçiş — 350ms ease]
```

### Track Row — Playlist & Recap

```
┌─────────────────────────────────────────────────┐
│  #1  [Album Art 40px]  Şarkı Adı       3:42    │
│                        Sanatçı Adı             │
└─────────────────────────────────────────────────┘

Kural: Sıra numarası (#1, #2) sadece gerçek sıralamayı gösterdiğinde kullanılır.
       Dekoratif "01 / 02 / 03" marker'ları yasaktır.
```

### Stat Block — Recap Sayfası

```
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│   47.320      │  │     312       │  │     891       │
│   DAKİKA      │  │   SANATÇI     │  │    ŞARKI      │
└───────────────┘  └───────────────┘  └───────────────┘

Hero stat (en büyük sayı) amber değil — text-primary kullanır.
Amber zaten progress bar veya CTA'da harcanmıştır.
```

### Migration Card — Platform Arası Taşıma

```
┌──────────────────────────────────────────────────────┐
│  [Spotify yeşil] → [Apple Music kırmızı]            │
│  "Summer 2023"                       127/134 ✓      │
│  ████████████████████░░░  95%                        │
└──────────────────────────────────────────────────────┘

Progress bar: amber (işlem devam ediyor) → yeşil (tamamlandı)
"7 şarkı bulunamadı" → kırmızı değil, secondary text — hata değil, bilgi
```

### Platform Connection Badge

```
● Spotify bağlı          Son sync: 2 saat önce  [Bağlantıyı kes →]
● Apple Music bağlı      Son sync: Az önce       [Bağlantıyı kes →]
○ YouTube Music          —                       [Bağlan →]

Bağlı = platform rengi nokta (yeşil/kırmızı/kırmızı)
Bağlı değil = muted nokta, amber "Bağlan" butonu
```

### Boş Ekran (Empty State)

```
┌──────────────────────────────────────────┐
│                                          │
│         [İkon — 48px, muted]            │
│                                          │
│    Henüz playlist yok                   │
│    İlk playlist'ini buraya taşıyabilirsin│
│                                          │
│         [Playlist Taşı →]               │
│          (amber primary buton)           │
│                                          │
└──────────────────────────────────────────┘

Kural: Boş ekranlar davet eder, üzülmez.
       Tek bir amber CTA — ne yapılacağı açık.
```

---

## 9. Sayfa Yapıları

### Dashboard Ana Sayfa

```
Header: "Merhaba, [isim]" — bugünün tarihi (tertiary text)
── Whitespace ──────────────────────────────────────────
Stat Row (3 card):
  [Toplam dinleme dakikası]  [Bu ay]  [En çok dinlenen sanatçı]
── Whitespace ──────────────────────────────────────────
Son Dinlenenler — başlık + 10 track row
── Whitespace ──────────────────────────────────────────
Hızlı Aksiyonlar: [Export Yükle] [Playlist Taşı]
                   (secondary)    (primary amber)

Kural: Sayfa başına tek amber primary CTA. "Export Yükle" secondary kalır.
```

### Recap Sayfası

```
Period Selector: [Bu Hafta] [Bu Ay] [Bu Yıl] [Tüm Zamanlar]
  Aktif item: amber underline veya pill — diğerleri ghost
── Whitespace ──────────────────────────────────────────
Hero: "X saat dinledin" — text-5xl, bold, tight tracking
      "Bu yılın en uzun dinleme sezonun" — subtitle, secondary
── Whitespace ──────────────────────────────────────────
Top 5 Şarkı  │  Top 5 Sanatçı  (2 kolon, asimetrik yerleşim)
── Whitespace ──────────────────────────────────────────
Dinleme Haritası — günün saatlerine göre bar chart
  En yüksek bar: amber — "Saat 22:00 favorin"
── Whitespace ──────────────────────────────────────────
Platform Dağılımı — Spotify / Apple / YT (yatay bar, platform renkleri)
```

### Migration Sayfası

```
Source seç  →  Target seç
  (platform rengi badge'ler)
── Divider ─────────────────────────────────────────────
Playlist listesi — checkbox + şarkı sayısı + süre
  Tüm listeler secondary text, seçili olanlar text-primary
── Divider ─────────────────────────────────────────────
[Seçilenleri Taşı]  (amber primary — disabled until selection)
── Sonuç ───────────────────────────────────────────────
"127/134 şarkı taşındı"  (success green)
"7 şarkı bulunamadı — listeni gör"  (secondary text, değil hata)
```

---

## 10. Erişilebilirlik

Erişilebilirlik checklist değil, temel felsefedir. Her component'te uygulanır.

```
✅ Focus ring: amber, 2px solid, offset 2px — tüm interactive elementlerde
✅ Kontrast — WCAG AA minimum:
     text-primary (#18181B) beyaz üzerinde: 16.1:1 ✓
     Amber (#F59E0B) koyu bg üzerinde: 9.1:1 ✓
     Amber (#F59E0B) beyaz üzerinde: 2.8:1 — SADECE büyük text/UI (≥18px)
✅ Tüm ikonlar aria-label veya görünür text label ile birlikte
✅ Screen reader: sr-only class — nav landmark'ları, skip link
✅ Reduced motion: her animasyonda @media prefers-reduced-motion
✅ Semantic HTML: button, nav, main, article, section — doğru element
✅ Keyboard navigation: tab sırası mantıklı, focus görünür
✅ Form label'ları: her input'ta explicit <label> — placeholder yeterli değil
```

---

## 11. Performans Kuralları

Performans tasarım kararıdır — sonradan eklenen teknik detay değil.

```
Görsel:
  ✅ next/image — tüm görseller için (lazy load, boyut optimizasyonu)
  ✅ Album art: 40px → 80px arası, WebP format
  ✅ Platform ikonları: SVG inline veya sprite

JavaScript:
  ✅ Client component sadece interaktivite gerektirdiğinde
  ✅ Server component default — veri çekme server'da
  ✅ Dynamic import — modal, sheet gibi lazy-load edilebilir büyük componentler

Animasyon:
  ✅ CSS transition tercih edilir — JS animasyon değil
  ✅ transform + opacity — layout thrashing yapmayan özellikler
  ❌ 3D efektler, particle sistemler, SVG karmaşık animasyonlar
```

---

## 12. Design Component Klasörü

`/design-components/` altındaki hazır componentler kullanılır:

```
Kullanım kuralı:
  1. Token sistemiyle entegre et — CSS custom property'lerini override et
  2. Variant'ları bu dosyadaki hiyerarşiye göre ayarla
  3. TypeScript prop tiplerini koruyarak genişlet
  4. Yeni component eklendiğinde bu dosyayı güncelle
```

---

*Rosso Design System — v2.0*  
*Anayasa: docs/design-rules.md*  
*Güncelleme: Her yeni component eklenince bu dosya güncellenir*
