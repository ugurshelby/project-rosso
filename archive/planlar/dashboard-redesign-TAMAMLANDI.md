### 1. MEVCUT ARAYÜZ ANALİZİ & EKSİKLİKLER (AUDIT)

- Typography & Tracking: "71 SAAT", "GENEL BAKIŞ" ve sayaçlarda font-tracking aşırı açık (wide-tracked); Apple tipografisinde büyük display başlıklar negatif tracking (-0.02em) ve sıkı leading ile oturmalıdır.
- Materials & Depth: Kartlar düz, opak ve sınırları keskin koyu mor bloklar halinde. Apple'ın translucent material (backdrop-filter: blur) hiyerarşisi ve soft border/vibrancy yapısı eksik.
- Visual Hierarchy & Contrast: Üst istatistik kartı ("8421", "2596"...) düz metin dizilimi gibi duruyor; bilgi hiyerarşisi zayıf. "Taste" kartı ile "Recap" kartları arasında ritim kopukluğu var.
- Touch Target & Ergonomics: Sekme butonları ("Haftalık", "Aylık", "Yıllık") ve yenile butonu masaüstü odaklı; mobil dokunma standartlarına (minimum 44x44px target) uygun değil.

### 2. DESIGN TOKENS & FOUNDATIONS

/* Typography */

--font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif;

--tracking-display: -0.025em;

--tracking-headline: -0.015em;

--tracking-body: 0em;

--tracking-caption: +0.01em;

/* Materials & Glassmorphism */

--material-bg-base: rgba(18, 16, 28, 0.72);

--material-bg-card: rgba(28, 24, 42, 0.6);

--material-bg-card-hover: rgba(38, 32, 58, 0.75);

--material-border: 1px solid rgba(255, 255, 255, 0.08);

--material-border-highlight: 1px solid rgba(255, 255, 255, 0.16);

--material-blur: blur(24px) saturate(180%);

/* Elevation & Shadows */

--shadow-card: 0 8px 24px -4px rgba(0, 0, 0, 0.4);

--shadow-popover: 0 16px 32px -8px rgba(0, 0, 0, 0.6);

/* Physics & Transitions */

--spring-default: spring(1 100 10 0); /* damping: 1.0, response: 0.35s */

--spring-snappy: cubic-bezier(0.2, 0.8, 0.2, 1);

--press-scale: scale(0.975);

### 3. COMPONENT LEVEL REFACTORING

1. Header & Welcome Area:
  - "İyi günler, Uğur Acıelma" display başlığı SF Pro Display, weight: 700, letter-spacing: -0.02em olarak güncellenecek.
  - Durum rozeti ("Henüz güncelleme yok") pill formatında, soft glass arka plan ve pulsing dot ikonu ile ayrıştırılacak.
2. Summary Metric Counters:
  - 4'lü metrik (Şarkı, Sanatçı, Tür, Dinleme) bağımsız micro-card veya eşit bölünmüş soft divider'lı segmentli panele alınacak.
  - Değerler font-variant-numeric: tabular-nums ile titreşimsiz render edilecek.
3. "Dinlemelerim" Hero Card:
  - "71 SAAT" tipografik olarak negatif tracking ile merkeze oturtulacak, arka planda subtle radial gradient ambient glow kullanılacak.
  - Time-scope segment kontrolü (Haftalık / Aylık / Yıllık / Tüm Zamanlar) iOS tarzı sliding-pill container içine alınacak.
4. List Rows & Track Items ("En Çok Dinlenen"):
  - Liste elemanları hover ve press anında background tint alacak, active durumunda scale(0.985) mikro geri bildirim verecek.
  - Albüm kapakları 8px border-radius ve subtle 1px border ring ile sarılacak.

### 4. RESPONSIVE ARCHITECTURE (MOBILE / TABLET / DESKTOP)

#### Breakpoints:

- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

#### Desktop (> 1024px):

- 3 Sütunlu Grid / Sidebar + Main Content (2 Sütun Dashboard Grid).
- Sol sabit translucent sidebar, ortada geniş Dinleme/İstatistik kartı, sağda "Son Dinlenenler" ve "Recapler".

#### Tablet (768px - 1024px):

- Sidebar mini rail formatına küçülür (yalnızca ikonlar, tooltip destekli) veya üst floating bar'a geçer.
- Dashboard 2 dikey bölüme dönüşür:
  - Üst Bölüm: Hero Metrikler + Dinleme Süresi (tam genişlik).
  - Alt Bölüm: 2 eşit sütun (Sol: En Çok Dinlenenler, Sağ: Son Dinlenenler + Recap Stack).

#### Mobile (< 768px):

- Sidebar kaldırılır, taban hizalı iOS Floating Tab Bar (Safe Area uyumlu) devreye girer.
- Tek sütun (12-column single stacked layout):
  - Metrikler: 2x2 grid veya yatay scrollable carousell.
  - Segment switcher: Tam genişlik swipeable tab.
  - Şarkı listeleri: Tam genişlik, dokunma hedefleri minimum 48px yükseklik.

### 5. INTERACTION & MOTION SPEC

1. Instant Feedback (Pointer-Down):
  - Tüm interaktif kartlar, butonlar ve liste öğeleri için:
2. Segment Control Animation:
  - Aktif pill arka planı Framer Motion layoutId="activePill" ile taşınacak:
     `type: "spring", bounce: 0.15, duration: 0.35`
3. List Item Expansion / Transitions:
  - Liste sıralaması güncellendiğinde item'lar layout animasyonuyla yer değiştirecek (Layout animations, damping: 1.0).
4. Accessibility:
  - `@media (prefers-reduced-motion: reduce)` altında transform animasyonları iptal edilip doğrudan cross-fade (opacity) uygulanacak.
  - `@media (prefers-reduced-transparency: reduce)` altında backdrop-filter kaldırılarak solid arka plan renklerine geçilecek.

