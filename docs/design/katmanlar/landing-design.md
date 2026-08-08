# Landing / Marketing — design.md (★ BAĞLAYICI)

> Görsel kurallar (token, renk, motion): aşağıdaki bölümler. **Sayfa amacı, bileşen haritası, copy mantığı:** [`landing-page-rehberi.md`](landing-page-rehberi.md).

> **Kapsam:** `/` (landing), `/pricing`, `/blog`, `/blog/[slug]`, `/help`,
> hukuki sayfalar (`/privacy`, `/terms`), `/login`, `/register`,
> `/forgot-password`, `/update-password`.
> **Giriş yapmamış ziyaretçinin gördüğü her şey.**
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**

---

## 1. Tasarım dili: Sinematik Gece

Marketing katmanının görsel dili **Sinematik Gece**'dir: siyah perde zemin,
üzerine düşen **gümüş spot ışığı**, düşük doygunlukta **gül / mor / wine**
dekoratif tonlar. Dashboard palet seçimi bu katmanı **etkilemez**.

### Ürün felsefesinden gelen ton

> *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır."*

Landing bu cümlenin görsel karşılığıdır: **sakin, güven veren, kısa, gerçek
konuşma Türkçesi.** Satmaya değil anlatmaya çalışır.

**Ziyaretçi buraya "müzik istatistiği" aramaya gelmiyor** — kendini merak
ediyor. Landing bunu hissettirmeli.

---

## 2. Kod haritası (otorite sırası)

| Dosya | Rol |
|---|---|
| `src/styles/marketing-theme.css` | **Token otoritesi** — renk, zemin, CTA değişkenleri |
| `src/styles/marketing-surfaces.css` | **Paylaşılan primitifler** — atmosfer, eyebrow, gümüş CTA, finale band |
| `src/components/marketing/MarketingAtmosphere.tsx` | Rose/violet ambient katmanı |
| `src/components/marketing/marketing-theme-scope.tsx` | `body.marketing-route-active` — dashboard palet sızmasını keser |
| `src/app/(marketing)/marketing.module.css` | Ana landing (`/`) sayfa stilleri |
| `src/app/(marketing)/pricing/pricing.module.css` | Fiyatlandırma |
| `src/app/(marketing)/blog/blog.module.css` | Blog liste + yazı detay |
| `src/app/(auth)/auth.module.css` | Login, register, şifre akışları |

**Kural:** Yeni marketing yüzeyi → önce `marketing-surfaces.css` primitiflerine
bak; yoksa token ile ekle. Hardcoded hex **yasak**.

---

## 3. Renk paleti

Tüm değerler `marketing-theme.css` içinde. Özet:

### Zemin — sinema perdesi

| Token | Kullanım |
|---|---|
| `--landing-bg-deep` | Sayfa tabanı (#030303) |
| `--landing-bg-base` | Orta katman |
| `--landing-bg-elevated` | Kart / cam yüzey |

### Birincil vurgu — gümüş spot (amber değil)

| Token | Kullanım |
|---|---|
| `--landing-glow-silver` / `-bright` / `-dim` | Metin vurgusu, spot glow |
| `--landing-cta-highlight` → `--landing-cta-deep` | CTA gradient |
| `--landing-cta-text` | Buton metni (koyu) |

### Dekoratif tonlar (düşük doygunluk, seyrek)

| Token | Tipik kullanım |
|---|---|
| `--landing-glow-rose` | Hero sol, Free plan, eyebrow, imza kelimesi |
| `--landing-glow-violet` | Hero sağ, Pro plan, vitrin köprüsü, form focus |
| `--landing-glow-wine` | Finale CTA, kimlik kartı, derinlik |

### Yasaklar

- **Yeşil / teal / ops-teal** — marketing'te yok
- **Amber / turuncu** — eski dil; kullanma
- Dashboard palet token'larına doğrudan güvenme — `marketing-theme` sabit

### Accent enflasyonu

Bir ekranda **tek güçlü CTA** (gümüş gradient). Dekoratif renkler arka planda
ve ince kenarlarda; her öğe parlamaz.

---

## 4. Paylaşılan primitifler (`marketing-surfaces.css`)

Sayfa kabuğuna ekle:

```tsx
<main className="mkt-page …">
  <MarketingAtmosphere />
  …
</main>
```

| Sınıf | Ne işe yarar |
|---|---|
| `.mkt-page` | `position: relative`, `isolation`, `overflow-x: clip` |
| `.mkt-atmosphere` + `__rose` / `__violet` | Üst ambient ışıklar |
| `.mkt-eyebrow` | Bölüm etiketi — gül→mor çizgili |
| `.mkt-btn-primary` | Gümüş sinematik CTA butonu |
| `.mkt-cta-band` | Finale band zemin + kenar |
| `.mkt-cta-band__epilogue` | *"Son"* — italik, letter-spaced |
| `.mkt-cta-band__title` / `__sub` | Finale başlık / alt metin |
| `.mkt-glass-card` | Cam kart tabanı (auth form, özellik kartı) |

---

## 5. Tipografi

| Rol | Font | Kullanım |
|---|---|---|
| Display | **Archivo Black** (`--font-display`) | Hero, bölüm başlıkları, plan adları |
| Gövde | Geist / Hanken | Paragraf, açıklama |
| Meta | Geist Mono | Eyebrow, rozet, tarih, adım numarası |
| **İmza vurgusu** | Display **italik** (`.leadEmphasis`) | Hero'da **TEK kelime** |

**Bodoni Moda (Journey) ve Bebas (Dashboard) buraya girmez.**

---

## 6. Sayfa kalıpları

### Landing (`/`)

- Hero: dev ROSSO + gümüş spot, tek vaat cümlesi, tek CTA
- Bölümler: rose/violet/wine döngülü kart tonları
- Vitrin (`RecapJourneyScroll`): ortalı başlık; sahne renkleri vitrin içinde
- Finale CTA: *"Son"* epilogue + gümüş buton

### Pricing

- İki plan kartı: Free = rose, Pro = violet/wine öne çıkan
- Karşılaştırma tablosu: Pro sütunu violet wash
- Finale band: landing ile aynı dil

### Blog

- Featured yazı: cam kart + üst gradient çizgi
- Arşiv listesi: hover'da violet wash
- Yazı detay + liste sonu: `mkt-btn-primary` / `mkt-cta-band`

### Auth (login / register / forgot-password / update-password)

- Split-screen: sol panel hikâye + mini recap kartı; sağ form
- Sol: rose/violet ambient, ghost display başlık
- Form: cam kart (`mkt-glass-card` dilinde), violet focus halkası
- Submit: **`.mkt-btn-primary` ile aynı** gümüş gradient

### Hukuki / yardım

- `mkt-page` + `MarketingAtmosphere`
- Display başlık, 65–68ch gövde, violet link hover

---

## 7. Layout

- **Geniş nefes** — boşluk lüksün kendisi
- Bölümler arası `--space-16`+
- Hero: tek güçlü mesaj + tek CTA
- Paragraflar **max 65–70ch**
- Masaüstünde asimetri; **3 eşit kart yasağı** geçerli

---

## 8. Bileşen temelleri

| Öğe | Değer |
|---|---|
| Birincil CTA | `6–8px` köşe, gümüş gradient, mono uppercase |
| Kart | `--radius-xl`, cam + ince renkli kenar |
| Kenarlık | `color-mix(… var(--landing-glow-*), transparent)` |
| Üst accent çizgi | Kartlarda `::after` veya `::before` gradient |

---

## 9. Motion

- Scroll-reveal: ince, 300–500ms `ease-out`
- Yalnız `transform` / `opacity`
- `prefers-reduced-motion`: animasyonlar kapanır
- CTA finale: hafif glow pulse (reduced-motion'da kapalı)

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| `marketing-theme` + surfaces primitifleri | Hardcoded hex, dashboard paleti |
| Gümüş CTA + seyrek rose/violet/wine | Amber, neon, gökkuşağı kartlar |
| Tek hero imza kelimesi | Çoklu italik vurgu |
| Archivo display başlıklar | Bodoni / Bebas sızması |
| Cam kart + ambient atmosfer | Düz gri kutu, accent enflasyonu |

---

## 11. Sızma yasağı

**Buraya GİRMEZ:** Bodoni Moda · Bebas Neue · ops-teal · dashboard Index yoğunluğu.

**Buradan ÇIKMAZ:** `.leadEmphasis` italik imza — ürün içi yüzeylerde kullanılmaz.

---

## 12. Denetim listesi

- [ ] `marketing-theme.css` token'ları kullanılıyor mu? (hardcoded hex yok)
- [ ] Atmosfer / cam kart dili tutarlı mı?
- [ ] Birincil CTA gümüş gradient mi?
- [ ] Dekoratif renk seyrek mi? (enflasyon yok)
- [ ] Hero'da tek imza kelimesi mi?
- [ ] Paragraf ≤ 70ch mi?
- [ ] `prefers-reduced-motion` çalışıyor mu?
- [ ] Mobilde yatay scroll yok mu?
- [ ] Ton "satıyor" değil "anlatıyor" mu?
