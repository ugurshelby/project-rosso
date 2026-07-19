# Rosso — Dashboard Katmanı (çapa / anchor)

> **Kapsam:** dashboard, taste, playlists, data, settings, sosyal — ürünün DEĞİŞMEZ referansı.
> **Kimlik (§1.5):** Archivo + Hanken + Geist Mono · Amber accent · nötr Hi-Fi.
> **Katman belirsizse varsayılan bu katmandır** (çapa).
> **Önce oku:** `shared-foundations.md` (ortak taban). Bu dosya yalnız dashboard'a-özel bölümleri taşır.
>
> Bu dosyadaki bölümler: §4.2 asimetrik Bento · §4.3 iki yoğunluk modu (Canvas/Index) ·
> §5.1 glassmorphism navbar (landing navbar dahil) · §6.2 formlar · §6.3/6.3b/6.3c/6.3d
> müzik bileşenleri · §9 agentic UX.
>
> Ortak kurallar (token, tipografi rolleri, buton, a11y, motion tabanı) → `shared-foundations.md`.

---

### 4.2 Asimetrik Bento Grid 2.0 (kompozisyon)
Özet kartları ve veri görselleştirmeleri için Japon bento kutularından ilham alan,
**farklı boyutlu** kartlardan oluşan asimetrik düzen kullanılır — ama tüm kartlar
8pt ritmine ve boşluklara oturur (bu yüzden "anti-grid" ile 8pt çelişmez):

*   Kartlar arası `gap: 16–24px`.
*   `border-radius: 12–24px` (kartlar arası tutarlı; bir ekranda tek bir radius ailesi).
*   Sütun sayısı masaüstünde **maksimum 4–5** (karmaşayı önler).
*   Farklı boyutlar 8pt span'lerle kurulur (örn. CSS grid `grid-template-columns`
    + `col-span`), keyfi piksellerle değil.

**Kanonik bento pattern (commit 84ad4ed):**
```css
/* Büyük sol (2/3) + sağda dikey iki küçük kart */
.bento {
  display: grid;
  grid-template-columns: 2fr 1fr;
}
.bentoLarge  { grid-row: 1 / 3; }   /* sol kart tüm yüksekliği kaplar */
.bentoSmall  { /* sağ iki küçük kart */ }
```
Mobil ≤ 768px: `grid-template-columns: 1fr` ile tek kolona düşer.

**3 eşit kart yasağı (kanonik):** Marketing landing, dashboard hızlı başlangıç ve
benzeri bölümlerde `grid-template-columns: repeat(3, 1fr)` ile 3 eşit kart satırı
kullanılmaz. Asimetrik `2fr 1fr` veya zig-zag tercih edilir.

### 4.3 İKİ YOĞUNLUK MODU (kritik — müzik platformu uzlaşması)
"Lüks = whitespace" ile "müzik platformu = yoğun listeler" çelişkisi **iki mod** ile çözülür:

*   **Canvas yüzeyleri** (Dashboard, özet kartları, hero, Settings, boş durumlar):
    cömert negatif boşluk, nefes alan Bento kartları. Premium his burada yaşar.
*   **Index yüzeyleri** (track listeleri, playlist tabloları, dinleme geçmişi):
    yoğun **ama ritmik** satır sistemi — tıpkı Spotify/Apple Music track list'i.
    *   Satır yüksekliği **56px** (7×8) veya 48px (6×8) standart.
    *   Satır içi padding 8/12px; hover'da `--surface-1` zebra/elevation.
    *   Premium his burada *yoğunluktan* değil, hizadan (tabular-nums), tutarlı
        satır ritminden ve cover art kalitesinden gelir.

> Karar kuralı: "Bu ekran keşif/özet mi (Canvas) yoksa tarama/seçme mi (Index)?"
> sorusunu sor; yoğunluğu ona göre seç. Bir ekranda ikisini karıştırma —
> Bento kartlar üstte (Canvas), liste altta (Index) gibi ayrılır.


### 5.1 Glassmorphism Navbar Kuralları (kanonik — commit 7c86f1b)

Hem landing hem dashboard navbar'ı **glassmorphism** kullanır. Spec:

```css
backdrop-filter: blur(24px) saturate(1.4);
background: color-mix(in srgb, var(--color-bg-elevated) 72%, transparent);
border: 1px solid rgba(255, 255, 255, 0.07);
box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
```

**Landing Navbar (marketing):**
- **Desktop:** Sayfanın üst kısmında sabit, pill-şekilli glassmorphism nav.
- **Fade efekti:** Nav'ın arkasında `position: fixed`, z-index 49, `top→bottom` yönünde
  gradient (`navFade`). Kullanıcı kaydırdıkça içerik fade ile nav'ın altından girer.
- **Mobile:** Nav **alta** taşınır (bottom fixed). `navFade` yönü tersine döner (`bottom→top`).

**Dashboard Sidebar:**
- **Glassmorphism** + sol→sağ yönlü gradient fade: sol kenardan şeffaflık açılır.
- **Genişlik:** Açık `220px` ↔ Kapalı `60px` — CSS `transition: width` ile.
- **Hamburger → X animasyonu:** 3 çizgi CSS transform ile X'e dönüşür (JS animasyon kütüphanesi gerekmez).
- **Durum senkronu:** `SidebarContext` (React Context) — sidebar ile `DashboardShell` margin'i birlikte güncellenir.
- **Collapsed ikonlar:** Yalnız ikon görünür, `title` prop ile tooltip. Label'lar `collapsed` state'de saklanır.

**Dashboard Bottom Nav (mobile):**
- Glassmorphism + `backdrop-filter: blur(20px)` + inner border.
- Items arası `border-left` separator.


## 6. BİLEŞENLER


### 6.2 Formlar & Etkileşim Maliyeti
Etkileşim maliyeti düştükçe dönüşüm artar:

*   **Alanları minimize et.** Sadece zorunlu bilgi. İsteğe bağlı alanları `*` yerine
    açıkça **"İsteğe Bağlı"** etiketle. Ad+Soyad yerine tek **"Tam Ad"** alanı.
*   **Etiket konumu:** her zaman alanın **üstünde** (top-align).
*   **Hata yönetimi:** hatayı sayfanın tepesinde değil, **ilgili alanın altında
    (inline)** göster. Asla suçlayıcı dil kullanma ("Yanlış girdiniz" → "Bu numara
    hatalı görünüyor"). Hatayı renk + **ikon + metin** ile birlikte ver (Bölüm 7).
*   **Dropdown'dan kaçın — kapsamlı kural:**
    *   <5 sabit seçenek (form ayarları): dropdown yerine **radio / segmented control**.
    *   Büyük dinamik listeler (playlist/track/sanatçı seçimi): dropdown değil,
        **arama + virtualized liste** (komut paleti tarzı). Müzik platformunda
        dropdown'a hiç gerek kalmaz.

### 6.3 Müzik Platformu Bileşenleri (Rosso'nun kimliği)
Bunlar Rosso'yu "bir veri uygulaması" değil "bir müzik platformu" yapan parçalardır:

*   **Cover Art:** her zaman `--radius-md`, `--shadow-card`, 1:1 oran, lazy-load.
    Yüklenirken shimmer skeleton (renkli değil nötr). Track satırında 40–48px,
    kartta 56–64px, hero'da daha büyük.
*   **Track Row (Index satırı):** `[cover] [başlık + sanatçı] [albüm] [kaynak rozeti]
    [süre (mono, tabular)]`. Hover'da elevation + play ikonu cover üzerinde belirir.
    `skipped=true` event'leri ince bir "atlandı" işaretiyle gösterilir (silinmez —
    project rules veri modeliyle uyumlu).
*   **Now-Playing / Son Çalınan barı:** alt sabit veya sidebar altı; cover +
    başlık + ince ilerleme çizgisi. İsteğe bağlı **equalizer** mikro-animasyonu
    (yalnız "şu an aktif" durumunu anlatır; durunca durur — Bölüm 8).
*   **İstatistik / Data-Viz:** dinleme metrikleri Bento kartlarda; sayılar Geist
    Mono tabular. Grafik vurguları `--amber-glow` / `--info-glow`. Müzik türü/zaman
    dağılımı gibi grafiklerde renk **tek başına** anlam taşımaz; etiket/legend zorunlu.

### 6.3b Tab / Period Selector Paterni (Framer Motion layoutId — kanonik)

Period ve tab seçiciler **statik underline veya border-bottom ile yapılmaz.**
Aktif gösterge olarak Framer Motion `layoutId` ile **animasyonlu kayan pill** kullanılır.

```tsx
import { motion } from 'motion/react'

// Pill container — `position: relative`
<div className={styles.periodStrip}>
  {PERIODS.map(p => (
    <button key={p} className={styles.periodTab} onClick={() => setValue(p)}>
      {p === value && (
        <motion.span
          layoutId="period-indicator"  // benzersiz ID — her selector instance farklı olmalı
          className={styles.periodIndicator}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          aria-hidden
        />
      )}
      <span className={styles.periodTabLabel}>{LABELS[p]}</span>
    </button>
  ))}
</div>
```

**CSS spec:**
```css
.periodIndicator {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-md);
  background: var(--color-bg-elevated);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 1px 3px rgba(0,0,0,0.3);
  z-index: 0;
}
.periodTabLabel { position: relative; z-index: 1; }
```

**Spring spec:** `{ type: 'spring', stiffness: 380, damping: 34 }`
Bu değerler Rosso'nun motion kimliğidir — değiştirilemez.

### 6.3c Profile Sphere — Genre→Palette Sistemi (kanonik — commit 7c86f1b)

`LivingAvatar` bileşeni kullanıcının dominant genre'sine göre 2-renk palette seçer.
Bu palette sphere gradient renkleri belirler.

**Mimari:**
- `GENRE_PALETTES: Record<string, Palette>` — 15 genre → `{ from: string, to: string }`
- `resolveGenrePalette(genre: string | null | undefined): Palette` utility
- `genre` prop: `LivingAvatar`'a dominant genre geçilince `mood`'dan önce işlenir
- Pipeline: `getProfileData()` → `dominantGenre` → `HeroCard` → `LivingAvatar genre=`

**Aktif 15 genre → palette mapping:**

| Genre | Palette |
|---|---|
| Electronic | Deep Ocean (mavi→turkuaz) |
| Metal | Crimson Eclipse (koyu kırmızı→gece) |
| Classical | Frozen Mist (buz mavisi→lavanta) |
| Folk | Earth & Stone (toprak→taş gri) |
| Hip-Hop | Monochrome Shadow (koyu gri→siyah) |
| Indie | Minimal Espresso (koyu kahve→krem) |
| Pop | Desert Rose (pembe→kum) |
| R&B | Sweet Cream (krem→pudra) |
| Reggae | Sage & Churn (adaçayı→lime) |
| Jazz | Eclipse Glow (gece→kehribar) |
| Turkish Classical | Amber Haze (amber→altın) |
| Arabesque | Midnight Teal+Gold |
| Turkish Rock | Dusty Rose |
| Rock | Velvet Violet |
| Country | Warm Smoke |

**Animasyon hızları (sphere — kanonik):**
- `orbSpin`: 14s (eski: 22s — %36 hızlı)
- `blobA/B/C`: 4.5s / 5.5s / 6.5s (eski: 7s / 9s / 11s)
- `glowPulse`: 3.2s (eski: 5s)
- `dotPulse`: 1.6s (eski: 2.4s)

Bu hız değerleri tasarımın kimliğidir; optimize ederken yavaşlatılmaz.

### 6.3d Entity Link — track/sanatçı adları her yerde tıklanabilir (2026-07-16)

Görülen **her** track ve sanatçı adı detay sayfasına (`/track/[id]`,
`/artist/[name]`) linklenir — istisna: recap & journey anlatı yüzeyleri
(Efendim kararı: anlatı akışı link gürültüsüyle bölünmez). Desen:

- Global `.entity-link` sınıfı (globals.css): rengi satırından miras alır
  (60:30:10 bütçesine dokunmaz), hover'da accent alt çizgi,
  `:focus-visible` halka.
- `trackId` yoksa link üretilmez (boş linke tıklama yasak) — span kalır.
- Sanatçı linki her zaman `encodeURIComponent(name)` ile.


## 9. AGENTIC UX (AI Pattern'leri)

Rosso'da AI/eşleştirme özellikleri kullanıcıda güven oluşturmalıdır:

*   **Tevazu (Deference):** AI önerileri kullanıcının ana içeriğini asla gasp etmez.
    Görsel hiyerarşide bir kademe altta dur (örn. dokununca genişleyen ince özet kutusu).
*   **Süreç belirteçleri:** AI çalışırken shimmer/glow (Bölüm 8); bitince durdur.
*   **Source Attribution:** AI üretimi/eşleştirmesi her zaman küçük ikon/etiketle
    belirtilir (Bölüm 6.4 ile aynı sistem).
*   **Kontrol & İptal:** AI/agent aksiyonları için her zaman net **"Geri Al" (Undo)**
    ve **"Önizleme / Impact Preview"** sun.

---

