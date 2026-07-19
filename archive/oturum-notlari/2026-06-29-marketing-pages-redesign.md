# Marketing Sayfaları Yeniden Tasarımı
**Tarih:** 2026-06-29  
**Kapsam:** Pricing yeniden tasarımı (3 plan), About sayfası (yeni), FAQ sayfası (yeni)  
**Durum:** Onaylandı

---

## 1. Genel Bağlam

Rosso'nun mevcut marketing sayfaları (pricing, blog) kısmen tamamlandı. Bu spec üç kritik eksikliği kapatır:

1. **Pricing** — Free/Pro ikililinden Free/Pro/Pro+ üçlüsüne geçiş; plan kapsamları ve UI baştan tasarlanır
2. **About** — Rosso'nun vizyon, misyon ve kuruluş hikayesini anlatan yeni sayfa
3. **FAQ** — Kullanıcıya yönelik pratik yönlendirme, accordion yapısında kategorili

Referans rapor: `docs/reference/saas-growth-strategy-research.md` — hybrid 3-tier model, value-driven headlines, trust signals, FAQ at bottom of pricing.

---

## 2. Pricing Sayfası Yeniden Tasarımı

### 2.1 Plan Yapısı

| | **Free** | **Pro** | **Pro+** |
|---|---|---|---|
| **Fiyat** | ₺0/ay | ₺99/ay | ₺179/ay |
| **Hedef kitle** | Yeni başlayanlar | Aktif dinleyiciler | Sosyal kullanıcılar |
| **Badge** | — | Önerilen | — |

### 2.2 Plan Kapsamları

**Free — ₺0**
- Spotify veya YouTube Music bağlantısı (1 platform)
- Standart playlist taşıma (3 taşıma/ay)
- Yıllık Recap (müzikal kimlik özeti, yılda bir)
- Temel dinleme istatistikleri

**Pro — ₺99/ay**
- 3 platform aynı anda bağlama (Spotify + YouTube Music + diğerleri)
- Sınırsız playlist taşıma
- Aylık Recap + gelişmiş müzikal kimlik analizi
- Dinleme trendi, tür dağılımı, sanatçı evrimi grafikleri
- Gece otomatik senkronizasyon
- Öncelikli işleme kuyruğu

**Pro+ — ₺179/ay**
- Pro'daki tüm özellikler
- Eşleştirme motoruna tam erişim (müzikal uyum skoru)
- Öne çıkan yorum hakkı (3 öne çıkan yorum/ay)
- Eşleşme listelerinde öncelikli sıralama
- Mesaj ve yorumlarda üst görünürlük
- Özel profil rozeti (Pro+ etiketi)

### 2.3 Sayfa Yapısı

```
/pricing
├── Hero — value-driven başlık ("Müziğini daha iyi tanı, doğru insanlarla buluş")
├── Toggle — Aylık / Yıllık (yıllık %20 indirim — ilerleyen fazda aktif edilir, şimdilik sadece aylık gösterilir)
├── Plan Kartları — 3 kart, yatay grid, Pro ortada ve hafif öne çıkmış
├── Karşılaştırma Tablosu — tam özellik listesi, Check/Minus/metin değerler
├── Trust Signals — "KDV dahil", "İstediğin zaman iptal", "Kart gerekmez (Free)"
└── Mini FAQ — 5 soru, accordion (billing sorularına odaklanır)
```

### 2.4 Karşılaştırma Tablosu Satırları

| Özellik | Free | Pro | Pro+ |
|---|---|---|---|
| Platform bağlantısı | 1 | 3 | 3 |
| Playlist taşıma | 3/ay | Sınırsız | Sınırsız |
| Yıllık Recap | ✓ | ✓ | ✓ |
| Aylık Recap | — | ✓ | ✓ |
| Gelişmiş müzikal analiz | — | ✓ | ✓ |
| Gece senkronizasyonu | — | ✓ | ✓ |
| Öncelikli işleme | — | ✓ | ✓ |
| Eşleştirme motoru | — | — | ✓ |
| Öne çıkan yorum (3/ay) | — | — | ✓ |
| Eşleşmelerde öncelik | — | — | ✓ |
| Pro+ profil rozeti | — | — | ✓ |

### 2.5 Pricing Mini FAQ (sayfa altı)

1. İstediğim zaman iptal edebilir miyim?
2. Yükseltme veya düşürme anında mı geçerli olur?
3. Fiyatlar KDV dahil mi?
4. Free plan sonsuza kadar ücretsiz mi?
5. Pro+ özellikleri henüz aktif değilse ne olur?

### 2.6 UI Notları

- Mevcut `pricing.module.css` tamamen değiştirilir — 3 kart layout için yeniden yazılır
- Pro kart: hafif scale-up veya border highlight (gradient değil, mevcut design system'e uygun)
- Pro+ kart: özel renk tonu veya rozet — "sosyal" kimliği yansıtır
- Mobil: kartlar dikey stack, karşılaştırma tablosu yatay scroll
- PLANS ve COMPARISON_ROWS veri yapıları genişletilir (mevcut `as const` pattern korunur)

---

## 3. About Sayfası

### 3.1 Route ve Dosyalar

```
src/app/(marketing)/about/
├── page.tsx
└── about.module.css
```

### 3.2 Sayfa Yapısı

```
/about
├── Hero — büyük başlık + destekleyici cümle
├── Origin Story — 3-4 paragraf, kuruluş gerekçesi
├── Misyon Pillars — 4 sütun kartı
├── Değerler — 3 madde, ikona eşlik eder
└── CTA — kayıt sayfasına yönlendirme
```

### 3.3 İçerik

**Hero başlık:**  
> "Müziğin seni nasıl tanımladığını bilmek istedik."

**Hero alt metin:**  
> Rosso, müzikal kimliğini keşfetmen, platformlar arasında özgürce hareket etmen ve aynı müzikal dili konuşan insanlarla buluşman için kuruldu.

**Origin Story (~3 paragraf):**
- Birinci paragraf: Spotify Wrapped'ın ilgi çekiciliği ama yüzeyselliği — bir yıllık dinleme tek bir ekrana sığıyor ama asıl hikaye kaybolup gidiyor.
- İkinci paragraf: Platformlar arası geçişin acısı — yıllarca biriktirilen playlist'ler taşınamıyor, her geçişte sıfırdan başlamak zorunda kalınıyor.
- Üçüncü paragraf: Müziğin sosyal boyutu — aynı müziği dinleyen insanlar birbirini hiç bulamıyor. Rosso bu üç soruna birlikte cevap vermek için kuruldu.

**Misyon Pillars (4 sütun):**
1. **Kimlik** — Dinleme verilerin seni anlatır. Biz bunu görünür kılarız.
2. **Keşif** — Müzikal yolculuğun zaman içinde nasıl evrildiğini izle.
3. **Geçiş** — Playlist'lerin sana ait, platforma değil.
4. **Bağlantı** — Aynı müzikal dili konuşan insanları bul.

**Değerler (3 madde):**
1. **Sadelik** — Veri karmaşık, arayüz sade olmalı.
2. **Şeffaflık** — Verilerini nasıl kullandığımızı açıkça gösteririz.
3. **Müziğe saygı** — Her karar, dinleme deneyimini merkeze alır.

**CTA:**  
> "Müzikal yolculuğuna başla" → `/register`

### 3.4 UI Notları

- Mevcut marketing layout'u (`(marketing)/layout.tsx`) kullanılır — nav/footer otomatik gelir
- Tasarım dili blog ve pricing ile tutarlı — aynı CSS custom property'ler
- Hero'da büyük tipografi, minimal görsel (animasyonlu müzik dalga formu veya basit geometri — mevcut tasarım diline göre karar verilir)
- Mobil: pillars 2×2 grid → tek sütun

---

## 4. FAQ Sayfası

### 4.1 Route ve Dosyalar

```
src/app/(marketing)/faq/
├── page.tsx
└── faq.module.css
```

### 4.2 Sayfa Yapısı

```
/faq
├── Hero — başlık + arama kutusu (opsiyonel faz 2)
├── Kategori Sekmeleri / Anchor linkleri
└── Accordion Grupları — kategoriye göre
```

### 4.3 Kategori ve Sorular

**Başlarken (4 soru)**
1. Rosso'ya nasıl kaydolurum?
2. Hangi platformları bağlayabilirim?
3. Verilerimi yüklemek ne kadar sürer?
4. Free plan için kredi kartı gerekmez mi?

**Planlar ve Ücretlendirme (5 soru)**
1. Planlar arasındaki fark nedir?
2. İstediğim zaman iptal edebilir miyim? Para iadesi var mı?
3. Planımı yükseltir veya düşürürsem ne olur?
4. Fiyatlar KDV dahil mi?
5. Pro+ özellikleri ne zaman tam olarak aktif olacak?

**Playlist Taşıma (4 soru)**
1. Playlist taşıma tam olarak nasıl çalışır?
2. Free planda aylık 3 taşıma limiti nasıl sayılır?
3. Hangi platformlar arası taşıma desteklenir?
4. Taşınan playlist'lerimde ne kaybolabilir?

**Veri ve Gizlilik (4 soru)**
1. Dinleme verilerim kimlerle paylaşılır?
2. Hesabımı silersem verilerim ne olur?
3. Spotify/YouTube Music izinlerini nasıl iptal edebilirim?
4. Verilerimi dışa aktarabilir miyim?

**Eşleştirme (3 soru)**
1. Eşleştirme motoru nasıl çalışır?
2. Profilim kimler tarafından görülebilir?
3. Eşleşmek istemiyorsam ne yapabilirim?

**Teknik Sorunlar (4 soru)**
1. Senkronizasyon çalışmıyor, ne yapmalıyım?
2. Platform bağlantım koptu, nasıl yeniden bağlarım?
3. Recap'im yüklenmiyor veya eksik görünüyor.
4. Bir hata bildirmek istiyorum, nasıl iletişime geçebilirim?

**Toplam: 24 soru, 6 kategori**

### 4.4 Bileşen Mimarisi

```
FAQPage (Server Component)
└── FAQSection (her kategori için)
    └── FAQItem (Client Component — accordion açılır/kapanır)
        ├── question (button, aria-expanded)
        └── answer (div, CSS transition ile aç/kapat)
```

- `FAQItem` — `useState` ile open/close, `aria-expanded` + `aria-controls` ile erişilebilir
- Kategori navigasyonu — anchor link (`#baslangic`, `#planlar` vb.) ile smooth scroll
- Arama kutusu: Faz 2'ye bırakılır, şimdilik yok
- Animasyon: `max-height` transition, `prefers-reduced-motion` saygısı

### 4.5 UI Notları

- Her kategori ayrı `<section>` ile wrap edilir, `id` anchor için
- Accordion border-bottom ayırıcı — card değil, liste mantığı
- Mobil: kategori linkleri yatay scroll eden chip listesi

---

## 5. Navigation Güncellemesi

Marketing nav'ına iki yeni link eklenir:

```
Özellikler | Fiyatlandırma | Hakkında | Blog | SSS
```

- `(marketing)/layout.tsx` içindeki nav bileşeni güncellenir
- Aktif sayfa highlight'ı mevcut pattern'a uygun şekilde

---

## 6. Dosya Değişiklik Listesi

| Dosya | İşlem |
|---|---|
| `src/app/(marketing)/pricing/page.tsx` | Değiştirilir (3 plan, yeni PLANS/COMPARISON_ROWS) |
| `src/app/(marketing)/pricing/pricing.module.css` | Değiştirilir (3 kart layout) |
| `src/app/(marketing)/about/page.tsx` | Yeni |
| `src/app/(marketing)/about/about.module.css` | Yeni |
| `src/app/(marketing)/faq/page.tsx` | Yeni |
| `src/app/(marketing)/faq/faq.module.css` | Yeni |
| `src/app/(marketing)/layout.tsx` | Nav linkleri güncellenir |

---

## 7. Kapsam Dışı

- Ödeme sistemi entegrasyonu (Stripe vb.) — ayrı faz
- Yıllık/aylık toggle fiyat hesabı — UI yer tutucu olarak eklenir, logic sonra
- FAQ arama kutusu — Faz 2
- Pro+ eşleştirme özellikleri'nin backend'i — ayrı spec
- A/B test altyapısı

---

## 8. Başarı Kriterleri

- [ ] `npm run build` hatasız geçer
- [ ] `npm run lint` 0 hata
- [ ] `npm run type-check` 0 hata
- [ ] `/pricing` 3 plan kartını doğru gösterir, karşılaştırma tablosu tam
- [ ] `/about` tüm bölümleri render eder, CTA çalışır
- [ ] `/faq` accordion açılır-kapanır, tüm 24 soru var
- [ ] Nav'da "Hakkında" ve "SSS" linkleri çalışır
- [ ] Mobil 375px'te layout bozulmaz
