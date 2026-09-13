# Recap & Journey — design.md (★ BAĞLAYICI)
---

## 1. Katmanın kimliği

Rosso'nun **imza deneyimi**. Kullanıcı burada veri *okumaz*, veriyi *yaşar*.
Dashboard bir araçsa, burası bir **sahne**.

İki alt-yüzey:
- **Story Recap** — dönemsel özet, Instagram Stories ritmi, kart kart ilerler asla scroll yok, herşey tam vievportta tek ekranda.
- **Journey** — yılların üst üste bindiği hayat arşivi, dikey akış

### Kalıcı felsefe kararı (2026-07-19, uygulandı)

Efendim: *"**Algoritmik hikâye anlatıcılığı istemiyorum**

**Bu katmanın en önemli kuralı:**

| ✅ KALIR | ❌ GİRMEZ |
|---|---|
| İstatistik, tür dağılımı, keşif oranı | Kural-tabanlı **yorum cümlesi** |
| Rozet, etiket, ölçüm raporu ("14 gün üst üste") | Kişilik/hayat yorumu ("Kaotik ama arayışta") |
| Zaman çizelgesi, podyum, kırılma işareti | Şablondan üretilmiş "hikâye" metni |

*"Veriyi yorumlamak değil, veriyi estetik ve etkileyici biçimde sunmak."*
Anlatı **görsellikle** kurulur, cümleyle değil.

### Mimari karar: çerçevesiz tam viewport (2026-07-19, uygulandı)

Efendim: *"Journey ekranına bak, kart mı? Hayır, **tüm viewport**."*
Kart çerçevesi (border-radius/border/shadow/kendi zemini) **yok**. Sahne
ekranın kendisidir — hem masaüstünde hem mobilde. Sabit en-boy oranı yok;
arka plan görselleri `object-fit: cover` ile kenarlardan kırpılır.

**⚠ Canlı arıza sicili (2026-07-20, story-deck bu yüzden tamamen silindi):**
Bu kural **üç ayrı turda** "düzeltildi" denip üçünde de scroll canlıda kaldı.
Kök neden her seferinde başka katmandaydı (aspect-ratio → yükseklik zinciri
kopukluğu → `html`'de `overflow` unutulması) — yama üstüne yama birikti,
mimari sözleşmeyi taşıyacak tek bir yapı yoktu. Yeni implementasyon buna
**yapısal** çözüm getirmeli, nokta düzeltme değil:

- **Yükseklik birimi zorunlu `dvh`, `vh`/`100%` YASAK.** Mobil tarayıcı
  adres çubuğu `100vh`'i taşırır/kaydırır (adres çubuğu görünür/gizlenir
  arası fark). Sahne kökü `height: 100dvh` (veya `min-height: 100svh` +
  `height: 100dvh` ikilisi — `svh` en dar garantiyi verir, `dvh` gerçek
  zamanlı izler). `100vh` kod incelemesinde **otomatik red** nedenidir.
- **Yükseklik zinciri kesintisiz olmalı.** Kök sahne → her ara sarmalayıcı
  (özellikle `AnimatePresence`/`motion.div` gibi geçiş katmanları) →
  kart gövdesi: her halka `height: 100%` (veya flex `flex: 1`) taşımalı.
  Bir `motion.div` yükseklik almazsa üstündeki `height:100%` zinciri
  sessizce sıfıra çöker — bu tam olarak yaşanan arızaydı.
- **`overflow` hem `html` hem `body`'de kapatılır.** Yalnız `body`'de
  kapatmak `html`'in kaymasına izin verir (yaşanan ikinci arıza).
- Denetim listesine (§12) bu üçü ayrı madde olarak eklendi — "tam viewport
  mu" tek soru değil, üç somut kontrol.

---

## 2. Stil karması

| Stil | Oran | Nerede | Dosya |
|---|---|---|---|
| **Editorial** | %50 | Tipografik kompozisyon, poster düzeni | `stiller/editorial.md` |
| **Dark Mode First** | %30 | Zemin, görsel üstü okunabilirlik | `stiller/dark-mode-first.md` |
| **Glassmorphism** | %20 | Görsel üstündeki veri panelleri | `stiller/glassmorphism.md` |

**Karma kuralı:** Editorial ölçeği belirler (devasa tipografi + cesur boşluk),
Dark zemini tutar, Glass veriyi görselin üstünde yüzdürür.

---

## 3. Renk

- Dashboard paletini miras alır, ama **görsel-ağır**: renk çoğu zaman
  arka plan sanat eserinden gelir.
- Metin **her zaman** görselin üstünde: scrim/gradient **zorunlu**
  (`linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0.8))` deseni).
- ⚠ Güncelliğini yitirmiş referans (2026-08-12 denetiminde bulundu): kod
  `genre-palettes` diye bir modül **hiç import etmiyor** (Recap'te de
  Journey'de de). Journey renk seçimi bilinçli olarak **tür değil
  yolculuğun evresine** bağlı (`lib/journey/palette.ts`, 2026-07-25 felsefe
  kararı: "7 yıl aynı iki tür dinlenmişse tür-paleti iki renk arasında
  gidip gelir, yolculuk hissi kırılır"). Recap kartları renklerini kart
  temasından/görselden alır, ayrı bir tür-palet sistemi yok.
- **Ops-teal yasak** (Admin imzası).

**⚠ Tür gradyanı + okunabilirlik scrim'i BİRLEŞTİRME kuralı:** §9'daki "tek
katman overlay" kuralı, arka plan görseli üstüne **iki ayrı bağımsız
katman** (tür gradyanı + siyah scrim, üst üste stack'lenmiş) eklemeyi
yasaklar — bu "kirli leke" riskidir (§9, 2026-07-18 dersiyle aynı sınıf).
Doğru yöntem: tür rengi ve okunabilirlik kararması **tek bir bileşik
gradyan** olarak tanımlanır, iki ayrı `background`/`::before`/`::after`
katmanı olarak DEĞİL:

```css
/* Tek katman: tür rengi üstte açık, alta doğru okunabilirlik için koyulaşır.
   İki ayrı katman (tür-gradyan + scrim üst üste) DEĞİL — kirli leke riski. */
background: linear-gradient(
  180deg,
  color-mix(in srgb, var(--genre-color) 35%, transparent) 0%,
  rgba(0, 0, 0, 0.25) 45%,
  rgba(0, 0, 0, 0.8) 100%
);
```

`mix-blend-mode` KULLANILMAZ — arka plan görseliyle beklenmeyen renk
etkileşimine girer (öngörülemez kontrast, canlıda test edilmedi). Tür rengi
gradyanın **üst durağına** taşınır, scrim'in koyu tonu **alt durağına**;
tek `background-image` bildirimi, tek katman.

---

## 4. Tipografi

| Alt-yüzey | Display | Destek |
|---|---|---|
| **Story Recap** | **Archivo Black** (poster ölçek) | Geist Mono etiket/eyebrow |
| **Journey** | **Bodoni Moda Italic** + **Barlow SC 900** | Geist gövde |

**Journey'nin Bodoni Moda'sı bu katmanın imzasıdır — başka hiçbir katmana
sızmaz.** Veri yüzeylerinde (Dashboard) grotesk kalır.

**Ölçek:** Bu katmanda tipografi *büyük* olmalı — `clamp()` ile viewport'a
göre ölçeklenir. Story kartlarında `cqw` (container query) birimleri kullanılır;
her `clamp()` üst sınır taşır (aşırı geniş ekranda taşma olmaz).

---

## 5. Layout & Mimari Yapı

### Story Recap Layout
- **Tam viewport kilitli.** `--reserved-top/bottom` bütçesi dışında sahne her şeyi kaplar.
- **Dikey ortalı içerik**, alt şerit (ROSSO + sayaç) sahnenin tabanına `position: sticky; bottom: 0` ile oturur + gradient bant.
- **Story-bar** üstte, tıklanabilir segmentler (hızlı gezinme).
- Navigasyon: sol/sağ tap-zone (`.navZones`) — yan ok butonu YOK.

### Journey Vertical Odyssey Layout (2026-09-13, Mimari Dönüşüm)
- **Kesintisiz Dikey Akış (Continuous Odyssey Stream):** Slayt motoru (`useJourneyDeck`), yatay slayt geçişleri ve 'Önceki/Sonraki' butonları tamamen kaldırılmıştır. Sayfa, tarayıcının yerel kaydırma motoruna (`window`) bağlı, sakin ve derinlikli dikey bir zaman nehridir.
- **Odyssey Floating Compass HUD (`JourneyChapterRail`):** Ekranın en üstünde sabit duran, sıvı cam (`Liquid Glass`) kapsül. Dikey kaydırma ilerledikçe `IntersectionObserver` ile aktif yılı vurgular; tıklandığında yumuşakça (`smooth scroll`) ilgili yıla kaydırır.
- **Editorial Magazine Spread (Tek Tuvalde Yıl Sahnesi):** 'Solar Orbit / Daylight Arc / Obsessions' arasındaki 3 sekmeli yapı kaldırılmıştır. Her yıl, iki kanatlı bir dergi kompozisyonu olarak açılır:
  1. **Sol/Üst Kanat:** Bodoni Moda Italic yıl rakamı, arkasında Barlow SC 900 dev manşet ve rekor rozetleri (`buildMicroMilestones`).
  2. **Kapak Konstelasyonu (`CoverConstellation`):** Dönen kırılgan SVG halkaları yerine; dinleme sayısına göre boyutlanan (`APEX #1` büyük kartı, `#2..#5` ara kartlar, `#6..#10` kompakt mozaik), hover/tap anında şarkı detayını açan, mobilde taşmayan adaptif bento mozaiği.
  3. **Entegre Mikro Göstergeler:** 24 saatlik Circadian gece/gündüz izi, Comet (ani takıntı) ve Pillar (yıllık omurga) kartları, sekme arkasına gizlenmeden doğrudan sahneye gömülü cam kartlar olarak yer alır.
- **Tektonik Kırılma (`TectonicSplit`):** Kırılma yıllarında (`isBreakpoint`) iki yıl arasına dikey akışı yaran magma vadisi köprüsü yerleşir.
- **Başlangıç ve Kapanış:** Akışın başında `JourneyHero` ve `JourneyOrigin` (ilk dinlenen şarkı); akışın sonunda `TodayStage` (en son canlı çalınan parça), L3 `CarSessionsBento` (Sürüş Hafızası) ve "Yolculuk Devam Ediyor" kapanış manifestosu yer alır.

---

## 6. Bileşen temelleri

| Öğe | Değer |
|---|---|
| **Sahne çerçevesi** (dış kart — border-radius/border/shadow/kendi zemini üstüne bindirilen dıştaki kutu) | **YOK** (§1 mimari karar) — sahne = ekranın kendisi |
| **Glass panel** (sahnenin İÇİNDE, veriyi görsel üstünde yüzdüren küçük yüzeyler) | **VAR** — glassmorphism.md "tam güç" varyasyonu |
| Glass panel yarıçapı | `--radius-lg` / `--radius-xl` |
| Etiket (tag) | `border-radius: 2px` — neredeyse sert köşe, brutalist esinti |
| Alt şerit | `border-top: 1px solid rgba(255,255,255,0.14)` + gradient |

**⚠ "Çerçevesiz" iki farklı katmanı ayrı ayrı tarif eder — karıştırılmamalı:**
§1'deki "kart çerçevesi yok" kararı **sahne düzeyinde** geçerlidir: ekranın
kendisini saran dış kutu (aspect-ratio kutusu, dış border/shadow, kendi
zemini) yasaktır — sahne = viewport. Bu, **içerideki** glassmorphic veri
panellerinin kendi kenarlığı/blur'u/rim light'ı olmasını **engellemez**;
glassmorphism.md §"tam güç" zaten bunları zorunlu tutar (kenarlık cam
hissinin gerekli bir parçası, §"Özü — 4 karar" madde 2-3).

Panel-sahne ilişkisi: glass panel sahnenin **kenarına değmez**, `inset`
ile içeriye çekilir (padding/margin boşluğu bırakır) — böylece panelin
kendi kenarlığı sahnenin dış hattıyla çakışıp "çift çerçeve" hissi
vermez. Somut değer glassmorphism.md'nin sorumluluğunda; burada yalnız
kural: **panel kenarlığı = panelin kendi kimliği, sahne kenarlığı = yok.**

---

## 7. Kontrast

Bu katman **en riskli** — metin görsel üstünde duruyor:
- Scrim olmadan görsel üstüne metin **YASAK**
- Glass panel üstündeki metin ≥ 4.5:1 (blur arkası değişken, en kötü senaryoya göre ölç)
- Büyük display metinde ≥ 3:1 kabul edilebilir ama gölge/scrim ile desteklenir

---

## 8. Motion

- Kart geçişi: `AnimatePresence` + spring `{ stiffness: 380, damping: 34 }`
- Sayfa reveal: kademeli (stagger) — ama **200ms'i geçmeyen** aralıklarla
- Progressive blur geçişleri (bkz. `teknik/progressive-blur-card-design.md`)
- **`prefers-reduced-motion`:** tüm kart geçişleri anlık olur, otomatik
  ilerleme durur

---

## 9. Efekt & gölge

- Arka plan görseli üstüne **tek katman** gradient overlay — tür rengi VE
  okunabilirlik scrim'i aynı gradyanın içinde (bkz. §3, somut CSS örneği)
- Glass panel: blur(14–24px) + saturate(1.2–1.4)
- **Progressive blur standardı** (2026-07-18 dersi): TEK katman
  blur+gradient+mask, 3 duraklı geçiş, alan %35-40 max, saf siyah.
  ⚠ Çok katmanlı blur = "kirli leke" — bir kez yaşandı, tekrarlanmaz.

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Veriyi görsellikle anlat | Şablon cümleyle "hikâye" yaz |
| Tam viewport kullan | Ekranın ortasına kart çerçevesi koy |
| Görsel üstüne scrim | Çıplak metni fotoğrafa bas |
| Devasa, cesur tipografi | Dashboard ölçeğinde küçük metin |
| Bodoni'yi Journey'de kullan | Bodoni'yi Dashboard'a taşı |
| Ölçüm raporu ("14 gün") | Kişilik yorumu ("Kaotik ruh") |
| Her yıl kendi kompozisyonunu alsın | Her yılı aynı şablonla bas |
| Bir sinyali BİR kez göster | Aynı sayıyı manşette ve kartta tekrarla |

---

## 10.1 Yılın karakteri — BAĞLAYICI (2026-08-13, Efendim'in talimatı)

> Efendim: *"yıllara göre renk geçişleri zayıf, yılların karakteri yok
> veriye göre... ben kullanıcı olarak baktığımda yalnızca 'bu yıl şu
> kadar dinlemişim' diyorum ama tasarım bunu bana iyi göstermiyor."*

**Ölçülen kök neden:** renk yalnız yolculuktaki KONUMDAN türüyordu
(`index / total`). Aynı sıradaki iki yıl, verileri ne kadar farklı
olursa olsun birebir aynı görünüyordu.

### Kural 1 — Renk iki katmanlıdır

```
konum gradyanı (yolculuk hissi)  ×  yılın kendi verisi (karakter)
```

| Sinyal | Görsel karşılığı | Kod |
|---|---|---|
| Yoğunluk (`playCount`/zirve) | ışık gücü + doygunluk | `applyYearCharacter` |
| Keşif (`discoveryRate`) | sıcaklık: ufuk mavisi ↔ oda amberi | `applyYearCharacter` |
| Dağınıklık (`genreVariety`) | ışık açısı (155°–215°) | `characterAngle` |

⚠ `accent` beyaz metin taşıyor. Karakter bindirmesi WCAG tabanını
bozmamalı — luminance tavanı **hesapla** bulunur (`1.05/(L+0.05) ≥ 4.5
→ L ≤ 0.1833`), göz kararıyla değil. Bu dosyada iki kez göz kararı
denendi ve iki kez ölçüm çürüttü (1.9:1 ve 3.82:1).

### Kural 2 — Her yılın bir MANŞETİ vardır

O yılın en ayırt edici sinyali (hacim · keşif · bağlılık · dağılma) dev
basılır; boyutu sahne ağırlığından gelir (`yil-sahnesi.ts`). Manşet o
sayfanın kahramanıdır — **yıl rakamından büyük olmalıdır**, yıl yalnız
adrestir.

Seçim sabit eşikle değil **kıyasla** yapılır: sabit eşik az dinleyen
kullanıcıda hiçbir yılı manşet yapmaz, çok dinleyende hepsini yapar —
iki durumda da ritim ölür.

Ayırt edici sinyali olmayan yıl `sakin` kalır; zorla manşet üretilmez
(§6 — boşluk konuşur).

### Kural 3 — Tekrar yasağı

Manşet bir sinyali sahiplendiyse, aynı sayı alttaki kartta ikinci kez
dev puntoyla basılmaz. Kart tamamen gizlenmez (kırılımı değerlidir),
yalnız sakinleşir.

### Kural 4 — Scroll'a bağlı hareket

Sahne hareketi `animation-timeline: view()` ile kurulur — zamana bağlı
`@keyframes` veya bir kez tetiklenen `whileInView` ile DEĞİL. Sebep:
scroll'a bağlı animasyon kullanıcı durduğunda durur, geri aldığında geri
sarar (apple-design §3: *"her animasyon kesilebilir ve geri
döndürülebilir olmalı"*). JS scroll dinleyicisi kullanılmaz.

---

## 11. Sızma yasağı

**Buraya GİRMEZ:** ops-teal · algoritmik yorum cümlesi · Dashboard'ın
Bebas sayısal display'i.
**Buradan ÇIKMAZ:** Bodoni Moda Italic · Archivo Black poster ölçeği ·
tam-viewport mimarisi.

---

## 10.2 Dikey Odyssey Mimarisi & Mühendislik Standartları (2026-09-13, Uygulandı)

Recap yatay hikaye ritmiyle ilerlerken, Journey kesintisiz dikey akan dingin bir hayat arşividir. 2026-09-13 tarihinde Apple Fluid Design ve UI ProMax mühendislik prensipleriyle baştan kurulmuştur:

1. **Floating VisionOS Compass HUD (`JourneyChapterRail`)**:
   - Yıllar arası hızlı atlama sağlayan sabit üst kapsül (`backdrop-filter: blur(28px) saturate(190%)`).
   - 1px iç ışık kenarı (`inset 0 1px 0 rgba(255,255,255,0.2)`), anlık yay fiziği (`:active scale(0.96)`).
   - Mobilde yatay kaydırma ve aktif yılın otomatik merkeze ortalanması (`inline: 'center'`).
   - Entegre 55Hz ambient analog rezonans açma/kapama butonu.

2. **Müze Plaketi Scrollytelling (Sticky Sol Sütun)**:
   - Kök kapsayıcıda `overflow-x: clip` kullanılarak `position: sticky` mekanizması güvenceye alınır (`overflow-x: hidden` sticky'yi bozar).
   - Sol bilgi sütunu (`.yearInfoCol`) `align-self: start` ve `position: sticky; top: 16vh` ile sabitlenir; sağ sütundaki kapaklar akarken sol sütun sergi tabelası gibi asılı kalır.

3. **Cover Constellation & 1px Işık Çerçevesi**:
   - 1. Apex (yılın şarkısı) 480px dev boyutuyla öne çıkar; 2. ve 3. şarkılar ikincil kart olarak konumlanır.
   - 4–10. parçalar `#4..#10` rozetleriyle `.orbitShelf` cam vitrininde zengin bir arşiv olarak sunulur.
   - Tüm kapaklar `aspect-ratio: 1 / 1` squircle geometrisindedir ve koyu arka planlarda kaybolmamak için 1px iç ışık çerçevesi taşır (`inset 0 0 0 1px rgba(255,255,255,0.14)`).

4. **Ağ & Render Performansı (Zero-Jank & 120Hz ProMotion)**:
   - **TTFB:** Sunucuda DB okumaları paralel `Promise.all` ile tek tura indirilmiştir (~80-120ms kazanç).
   - **Seçici LCP:** `CoverArt` `priority?: boolean` prop'u ile katlanma çizgisi (Origin + Yıl 1 Apex) eager ve sync yüklenir; aşağıdaki 40+ kapak lazy ve async decode edilerek ağ/CPU rahatlatılır.
   - **Re-render Koruması:** `CoverConstellation`, `JourneyHero`, `JourneyOrigin`, `TectonicSplit` `React.memo` ile korunmuştur.

5. **Taktil & Akustik Deneyim**:
   - Android cihazlarda bölüm geçişlerinde 8ms mikro-haptik titreşim (`triggerChapterHaptic()`).
   - Kullanıcı tercihine bağlı Web Audio 55Hz analog rezonans motoru (`journeyAudio`).

---

## 12. Denetim

- [ ] Şablon-cümle/yorum metni var mı? (en kritik — felsefe ihlali)
- [ ] Sahne çerçevesi (dış kart) geri gelmiş mi? (glass panel'in kendi
      kenarlığı bu değil — bkz. §6 ayrımı)
- [ ] Görsel üstündeki her metnin scrim'i var mı?
- [ ] Bodoni yalnız Journey'de mi?
- [ ] Tipografi bu katmana yakışacak kadar büyük mü?
- [ ] `prefers-reduced-motion` otomatik ilerlemeyi durduruyor mu?
- [ ] Mobilde ve masaüstünde gerçekten tam viewport mu?
      → Yükseklik birimi `dvh`/`svh` mi, `100vh`/`vh` kalmış mı? (§1 arıza sicili)
      → Yükseklik zinciri her katmanda (özellikle `motion.div`/geçiş
      sarmalayıcıları) kesintisiz mi?
      → `overflow` hem `html` hem `body`'de kapalı mı?
- [ ] Progressive blur tek katman mı? (kirli leke testi)
- [ ] Tür gradyanı + scrim TEK bileşik gradyan mı, iki ayrı katman
      üst üste mi? (§3 — ikinci hâli kirli leke riski taşır)
- [ ] Sticky sol sütun `overflow-x: clip` ile çalışıyor mu?
- [ ] Below-the-fold kapaklarda `priority={false}` (lazy/async) aktif mi?

