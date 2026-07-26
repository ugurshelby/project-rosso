# Landing / Marketing — design.md (★ BAĞLAYICI)

> **Kapsam:** `/` (landing), `/pricing`, `/blog`, `/blog/[slug]`, `/help`,
> hukuki sayfalar (`/privacy`, `/terms`), `/login`, `/register`.
> **Giriş yapmamış ziyaretçinin gördüğü her şey.**
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**

---

## 1. Katmanın kimliği

Bu katmanın tek işi var: **yabancıyı ikna etmek.** Ama Rosso'nun ikna biçimi
bağırmak değil.

### Ürün felsefesinden gelen ton

> *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır."*

Landing bu cümlenin görsel karşılığıdır: **sakin, güven veren, kısa, gerçek
konuşma Türkçesi. Satmaya değil anlatmaya çalışır.**
(`reference/marketing-metin-envanteri.md` dil ilkeleri)

**Ziyaretçi buraya "müzik istatistiği" aramaya gelmiyor** — kendini merak
ediyor. Landing bunu hissettirmeli: ürünü değil, **kullanıcının kendi
hikâyesini** vaat et.

---

## 2. Stil karması

| Stil | Oran | Nerede | Dosya |
|---|---|---|---|
| **Editorial** | %50 | Hero, bölüm başlıkları, blog | `stiller/editorial.md` |
| **Dark Mode First** | %30 | Zemin, sinematik his | `stiller/dark-mode-first.md` |
| **Bento Grid** | %20 | Özellik bölümü, fiyat kartları | `stiller/bento-grid.md` |

**Karma kuralı:** Editorial ölçek ve ritmi belirler; Bento yalnız "özellikler"
gibi liste bölümlerinde. Landing bir dashboard değil — kart yığını olmamalı.

---

## 3. Renk

- Ürün paleti (varsayılan v1), **sıcak charcoal** zemin — davetkâr.
- Amber accent, ama **çok seyrek**: birincil CTA + bir vurgu kelimesi.
- Landing'de accent enflasyonu en kolay yapılan hata. Bir ekranda **tek**
  turuncu buton.
- **Ops-teal yasak.**

---

## 4. Tipografi

| Rol | Font | Kullanım |
|---|---|---|
| Display | **Archivo Black** | Hero başlık, bölüm başlıkları |
| Gövde | Geist / Hanken | Paragraf, açıklama |
| **İmza vurgusu** | **italik Geist** (`.leadEmphasis`) | **Sayfada TEK kelime** |

**En kritik kural — imza vurgusu:** Hero'da **yalnız bir kelime** italik-imza
alır. Efendim'in kuralı: *"yaygınlaştırma = vurgu enflasyonu."* İki kelime
vurgulanırsa ikisi de vurgu olmaktan çıkar.

**Bodoni Moda (Journey) ve Bebas (Dashboard) buraya girmez.**

---

## 5. Layout

- **Geniş nefes.** Landing'de boşluk lüksün kendisidir — sıkıştırma.
- Bölümler arası büyük dikey aralık (`--space-16`+).
- Hero: tek güçlü mesaj + tek CTA. İki CTA yan yana koyma.
- Okuma genişliği: paragraflar **max 65-70ch**.
- Mobilde tek kolon, masaüstünde asimetrik — ama **3 eşit kart yasağı** burada
  da geçerli.

---

## 6. Bileşen temelleri

| Öğe | Değer |
|---|---|
| Buton | `--radius-md` (12px) |
| Kart | `--radius-lg` / `--radius-xl` (landing'de daha yumuşak kabul edilir) |
| Kenarlık | İnce, düşük kontrast — landing'de çerçeve hafif olmalı |

---

## 7. Kontrast

- Gövde ≥ 4.5:1 · hero display ≥ 3:1
- Hero görseli varsa metin **scrim üstünde**
- **Bu katman en çok kişi tarafından, en çeşitli cihazda görülür** — kontrastta
  cömert davran, sınırda kalma.

---

## 8. Motion

- Scroll-reveal: kademeli, **ince**. Landing'de abartılı animasyon ucuzluk sinyali.
- Süre: 300–500ms, `ease-out`
- Yalnız `transform`/`opacity`
- **`prefers-reduced-motion`:** tüm reveal'lar anında görünür hâle gelir
- Hero'da otomatik oynayan video/animasyon varsa **ses yok, döngü sessiz**

---

## 9. Efekt & gölge

- Sinematik: geniş gradient, yumuşak vignette
- Glass yalnız nav bar'da (sticky)
- Glow: hero'da tek odak noktası, seyrek

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Kullanıcının hikâyesini vaat et | Özellik listesi say |
| Tek CTA, tek imza kelimesi | Üç buton, beş vurgu |
| Sakin, gerçek Türkçe | Pazarlama jargonu, ünlem |
| Geniş boşluk | Ekranı doldurma telaşı |
| Archivo Black display | Bodoni/Bebas sızması |
| Kısa paragraf (65ch) | Duvar gibi metin |

---

## 11. Sızma yasağı

**Buraya GİRMEZ:** Bodoni Moda · Bebas Neue · ops-teal · dashboard'ın Index
yoğunluk modu.
**Buradan ÇIKMAZ:** `.leadEmphasis` italik imza — ürün içi yüzeylerde
kullanılmaz.

---

## 12. Denetim

- [ ] Sayfada kaç accent vurgusu var? (1'den fazlaysa enflasyon)
- [ ] İmza vurgusu tek kelime mi?
- [ ] Paragraf genişliği 70ch altında mı?
- [ ] Hero'da tek CTA mı?
- [ ] Kontrast cömert mi (sınırda değil)?
- [ ] `prefers-reduced-motion` reveal'ları kapatıyor mu?
- [ ] Ton "satıyor" mu, "anlatıyor" mu?
- [ ] Mobilde yatay scroll var mı?
