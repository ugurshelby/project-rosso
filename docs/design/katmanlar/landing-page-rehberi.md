# Landing Page — Frontend Rehberi

> **Ne:** `/` ana sayfasının **ne anlatmaya çalıştığı**, bölüm/bileşen haritası, UI/UX dili ve içerik mantığı.
> **Kim için:** Frontend geliştirici, copy yazarı, tasarım denetimi.
> **Görsel kurallar (bağlayıcı):** [`landing-design.md`](landing-design.md) — token, renk, motion, DO/DON'T.
> **Ürün süzgeci:** [`../../vision/uygulamali-vizyon.md`](../../vision/uygulamali-vizyon.md) · [`../../vision/kuzey-yildizi.md`](../../vision/kuzey-yildizi.md)
>
> **Son güncelleme:** 2026-08-05

---

## 1. Tek cümlelik amaç

Landing **uygulamayı anlatmaz** — ziyaretçiyi *"Ben bunu görmek istiyorum"* noktasına getirir.

| Spotify landing hissi | Rosso landing hissi |
|---|---|
| Özellik listesi, taşıma, istatistik | Merak, ayna, kimlik, hikâye |
| "Ne dinledin?" | "Seni kim anlatıyor?" |

Frontend hedefi: **sinematik gece kapısı** — sakin, güven veren, kısa Türkçe; satmaya değil **anlatmaya** çalışır.

---

## 2. Ziyaretçiye söylediğimiz hikâye (içerik omurgası)

Sayfa yukarıdan aşağı şu duygusal yolu izler:

```
Merak (hero) → Kanıt (marquee + vitrin) → Kapsam (özellikler) → Güven (süreç) → Davet (finale)
```

| Aşama | Ziyaretçi ne hisseder | Ne anlatılır |
|---|---|---|
| **Hero** | "Bu beni tanıyor olabilir" | Spotify veri gösterir; Rosso **insanı** anlatır |
| **Marquee** | "Bana benzer etiketler var" | Persona motorunun gerçek çıktı türleri (örnek kelimeler) |
| **Vitrin carousel** | "Uygulama içi gerçekten böyle görünüyor" | 8 modül, tek ekosistem — otomatik akan vitrin + mockup'lar |
| **Özellikler** | "Ne yapabilirim?" | Kimlik, recap, journey, keşif, mesaj, paylaşım — eşit ağırlık |
| **Nasıl çalışır** | "Kayıt olunca ne olacak?" | 3 adım, sürpriz yok |
| **Finale CTA** | "Kapı açılıyor" | Ücretsiz başla — şimdilik ücretsiz |

**Veri → Anlam → Kimlik:** Hero ve vitrin istatistiği **ilk katman** olarak gösterir; metinler skor değil **anlam** ve **karakter** vurgular.

---

## 3. Sayfa iskeleti ve bileşenler

**Giriş noktası:** `src/app/(marketing)/page.tsx`  
**Layout kabuğu:** `src/app/(marketing)/layout.tsx` — nav, footer, tema scope, cookie banner.

```
┌─────────────────────────────────────────────────────────┐
│  MarketingNav          Fiyat · Blog · Giriş · Kayıt ol   │
├─────────────────────────────────────────────────────────┤
│  HERO VIEWPORT (sinematik kapı)                          │
│    ├─ heroAtmosphere (orb, portal, vignette, grain)      │
│    ├─ HeroReveal × metin + CTA                           │
│    └─ floatCards (Journey / Recap / Kimlik önizleme)     │
│    IdentityMarquee                                       │
├─────────────────────────────────────────────────────────┤
│  RecapJourneyScroll (vitrin carousel, 8 sahne)         │
├─────────────────────────────────────────────────────────┤
│  FEATURES (6 kart)                                       │
├─────────────────────────────────────────────────────────┤
│  HOW IT WORKS (3 adım)                                   │
├─────────────────────────────────────────────────────────┤
│  CTA BAND ("Perde burada açılıyor")                      │
├─────────────────────────────────────────────────────────┤
│  MarketingFooter · CookiesBanner                         │
└─────────────────────────────────────────────────────────┘
```

### 3.1 Hero — ikna paneli

**Dosyalar:** `marketing.module.css` (hero*), `HeroReveal.tsx`

| Öğe | Rol | Copy (canlı) |
|---|---|---|
| `heroTitle` | Marka | **ROSSO** (gümüş spot) |
| `heroLead` | Vaat | *Spotify ne dinlediğini gösterir.* → *Rosso **seni** anlatır.* |
| `leadEmphasis` | Tek imza vurgusu | *seni* (display italik — sayfada **tek** italik kelime) |
| `ctaPrimary` | Birincil eylem | **Kayıt ol** → `/register` |
| `heroTrust` | Platform güveni | Spotify rozeti + "Spotify destekleniyor" |
| `floatCards` | Görsel kanıt (masaüstü) | Journey · Recap · Kimlik kart yığını — vibe-card görselleri |

**Layout:** Masaüstünde asimetrik iki kolon (metin sol, kart yığını sağ). Mobilde tek kolon; float kartlar gizlenir (yatay scroll yok).

**Motion:** `HeroReveal` — spring fade-up, `prefers-reduced-motion`'da statik.

### 3.2 IdentityMarquee — persona şeridi

**Dosya:** `IdentityMarquee.tsx`

- Sonsuz yatay kaydırma; persona motorundan **gerçek örnek kelimeler** (Gece Kuşu, Eklektik Ruh, …)
- Rose / violet / wine / silver ton döngüsü
- `sr-only` tam liste — erişilebilirlik

**Anlatı:** Rosso seni tek skorla etiketlemez; **çok boyutlu dinleme karakteri** kelimeleri üretir.

### 3.3 RecapJourneyScroll — scrolly vitrin

**Dosyalar:** `RecapJourneyScroll.tsx`, `showcase-mockups.tsx`, `product-showcase.ts`, `scrolly-timeline.ts`

Scroll sırasında viewport **sabitlenir** (pin); arka plan rengi ve mockup sahnesi adım adım değişir.

| # | Modül | Eyebrow | Mesaj özü |
|---|---|---|---|
| 1 | Recap | Dönemsel ayna | Aylık kapak — Wrapped yetmez |
| 2 | Journey | Ömür boyu arşiv | Yıl yıl kırılma — imza ürün |
| 3 | Vibe kartları | Sanatsal kimlik | Zevkin görsel yüzü |
| 4 | Taste | Ruh hali ve karakter | Şu An / Değişmeyenler |
| 5 | Keşfet | Ortak frekans | Zevke göre tanışma |
| 6 | Mesajlar | Konuşmaya giriş | Müzik ortak dil |
| 7 | Profil | Sosyal yüz | Vibe + liste + iz |
| 8 | Çalma listeleri | Kütüphanen | Spotify + Rosso derlemeleri |

**UX:** Scroll = "ürün turu"; her sahne editorial panel (başlık + hook + mockup). Reduced-motion'da dikey statik stack.

**Anlatı:** Rosso tek özellik değil — **ortak veri modeli üzerinde büyüyen ekosistem**.

### 3.4 Özellik grid — 6 kart

**Veri:** `FEATURES` sabiti (`page.tsx`)

| Kart | İkon | Başlık | Odak |
|---|---|---|---|
| 1 | ArrowLeftRight | Kendi listelerini kur | Playlist / dönem |
| 2 | Compass | Müzik kimliğin | Profil kartı, ayna |
| 3 | BookOpen | Recap ve Journey | Dönem + ömür |
| 4 | Heart | Aynı frekanstan tanış | Eşleşme |
| 5 | MessageCircle | Sohbet ve keşif | Mesaj |
| 6 | Share2 | Hikâyeni paylaş | Story kartları |

Bölüm başlığı: *"Müziğin üzerinden seni anlatır"* — alt metin: istatistik ilk durak, hikâye son durak.

### 3.5 Nasıl çalışır — 3 adım

| Adım | Başlık | Anlatı |
|---|---|---|
| 01 | Spotify'ını bağla | Verin sende kalır |
| 02 | Rosso seni okur | Kimlik, recap, journey — anlam |
| 03 | Kendini gör | Profil + isteğe bağlı tanışma |

Ton: **sürpriz yok**, birkaç dakika — onboarding korkusunu azaltır.

### 3.6 Finale CTA band

| Öğe | Copy |
|---|---|
| Epilogue | *Son* (italik, letter-spaced) |
| Başlık | *Perde burada açılıyor* |
| Alt metin | Spotify bağla; kimlik birkaç dakikada — alfa ücretsiz |
| Buton | **Ücretsiz başla** |

Sinema metaforu: hero = perde önü, finale = perde açılışı.

---

## 4. UI/UX dili (landing'e özel)

### Görsel kimlik — Sinematik Gece

Özet (detay → `landing-design.md`):

- Zemin: sinema perdesi (`#030303` derinlik)
- Birincil vurgu: **gümüş spot** (amber/teal yok)
- Dekor: seyrek rose / violet / wine ambient
- Tek güçlü CTA rengi — accent enflasyonu yasak

### Tipografi

| Rol | Font | Kullanım |
|---|---|---|
| Display | Archivo Black | ROSSO, bölüm başlıkları |
| Gövde | Geist / Hanken | Paragraflar (≤ 70ch) |
| Meta | Geist Mono | Eyebrow, adım no, rozet |
| İmza | Display **italik** | Hero'da tek kelime (`leadEmphasis`) |

**Sızma yasağı:** Bodoni (Journey), Bebas (Dashboard), dashboard paleti bu katmana girmez.

### Motion ilkeleri

- Hero reveal: spring, kısa gecikmeli cascade
- Scroll vitrin: pin + yönlü sahne geçişi (yukarı çık / alttan gel)
- Marquee: CSS loop, reduced-motion'da durabilir
- CTA finale: hafif glow pulse (reduced-motion kapalı)

### Erişilebilirlik

- Dekoratif katmanlar `aria-hidden`
- Platform listesi `sr-only`
- Marquee tam kelime listesi screen reader'da
- Focus ring ve kontrast — WCAG (`landing-design.md` §Denetim)

### Copy tonu

| ✅ Kullan | ❌ Kaçın |
|---|---|
| hikâye, dönem, ayna, kimlik, frekans, perde | analiz, insight, profil (jargon), skor |
| kısa cümle, gerçek konuşma Türkçesi | özellik çöplüğü listesi, teknik rapor dili |
| "seni anlatır", "kendini gör" | "Müziğini taşı" ana vaat olarak |

---

## 5. Kod haritası (hızlı referans)

| Dosya | Sorumluluk |
|---|---|
| `src/app/(marketing)/page.tsx` | Bölüm sırası, copy sabitleri |
| `src/app/(marketing)/marketing.module.css` | Landing sayfa stilleri |
| `src/styles/marketing-theme.css` | Token otoritesi |
| `src/styles/marketing-surfaces.css` | Paylaşılan primitifler |
| `src/components/marketing/HeroReveal.tsx` | Hero giriş animasyonu |
| `src/components/marketing/IdentityMarquee.tsx` | Persona kelime şeridi |
| `src/components/marketing/RecapJourneyScroll.tsx` | Scrolly vitrin |
| `src/components/marketing/showcase-mockups.tsx` | Modül mockup'ları |
| `src/lib/marketing/product-showcase.ts` | Vitrin sahneleri + mock veri |
| `src/lib/marketing/scrolly-timeline.ts` | Scroll matematiği |
| `src/components/marketing/marketing-nav.tsx` | Üst navigasyon |
| `src/components/marketing/marketing-footer.tsx` | Alt footer |
| `src/components/marketing/marketing-theme-scope.tsx` | Dashboard palet sızmasını keser |

---

## 6. Layout kabuğu (tüm marketing)

Nav ve footer landing dışında pricing/blog/help/auth ile paylaşılır:

- **Nav:** ROSSO marka · Fiyatlandırma · Blog · Giriş · Kayıt ol (gümüş CTA)
- **Footer:** Hukuki linkler, sosyal, telif
- **CookiesBanner:** KVKK/onay

Landing'e özgü olmayan sayfalar aynı `marketing-theme` + `MarketingAtmosphere` dilini kullanır (`landing-design.md` §6).

---

## 7. Bilinen gerilimler (frontend açısından)

Canlı durum ile vizyon arasındaki boşluklar: [`../../vision/gerilimler.md`](../../vision/gerilimler.md) §Landing.

Özet:

- Hero vaadi güncellendi (seni anlatır) — **iyi yönde**
- Journey hero float + vitrin scroll'da **görünür**
- Pricing/help CTA'ları hâlâ taşıma odaklı olabilir — landing ile tutarlılık kontrol edilmeli
- Taste mockup vitrinde "Gece Kurdu" iyi; app içi Taste dili hâlâ daha teknik

---

## 8. Değişiklik yaparken kontrol listesi

Landing'e dokunmadan önce:

1. **Amaç:** Bu değişiklik merak mı üretiyor, yoksa özellik listesi mi okutuyor?
2. **Katman:** Veri mi gösteriyor, anlam/kimlik cümlesi var mı?
3. **Görsel:** `landing-design.md` token'ları — hardcoded hex yok mu?
4. **CTA:** Sayfada tek güçlü birincil CTA hiyerarşisi korunuyor mu?
5. **İmza:** Hero'da tek `leadEmphasis` italik mi?
6. **Journey:** İmza ürün hero + vitrinde kaybolmuyor mu?
7. **Motion:** `prefers-reduced-motion` test edildi mi?
8. **Copy:** "analiz", "skor", "DNA" gibi yasaklı ton var mı?

---

## 9. İlişkili dokümanlar

| Konu | Dosya |
|---|---|
| Renk, motion, DO/DON'T (bağlayıcı) | [`landing-design.md`](landing-design.md) |
| Ürün süzgeci | [`../../vision/kuzey-yildizi.md`](../../vision/kuzey-yildizi.md) |
| Landing ton kuralları | [`../../vision/uygulamali-vizyon.md`](../../vision/uygulamali-vizyon.md) |
| UI metin envanteri | [`../../reference/ui-metin-envanteri.md`](../../reference/ui-metin-envanteri.md) |
| Marketing metinleri | [`../../reference/marketing-metin-envanteri.md`](../../reference/marketing-metin-envanteri.md) |
