# Recap & Journey — design.md (★ BAĞLAYICI)

> **Kapsam:** `/recap/[period_label]` story-deck **ekranları** (aylık 5 kart,
> yıllık 10 kart) + `/journey`.
> ⚠ **`/recap` liste sayfası BURAYA AİT DEĞİL** — o Dashboard katmanıdır.
> Sınır: arşiv/liste = Dashboard, tam-ekran anlatı deneyimi = burası.
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**
>
> ⚠ **Fiili durum (2026-07-20):** Story Recap ekranları (`/recap/[period_label]`)
> üç ayrı "tam viewport" arızası sonrası **tamamen silindi**, sayfa şu an boş
> plaket (`empty.module.css`). Bu dosyanın Story Recap'e dair kuralları
> **yeniden kurulacak mimari için bağlayıcı** — mevcut kodda karşılığı yok.
> Journey (`/journey`) canlıda ve bu dosyaya göre çalışıyor.

---

## 1. Katmanın kimliği

Rosso'nun **imza deneyimi**. Kullanıcı burada veri *okumaz*, veriyi *yaşar*.
Dashboard bir araçsa, burası bir **sahne**.

İki alt-yüzey:
- **Story Recap** — dönemsel özet, Instagram Stories ritmi, kart kart ilerler asla scroll yok, herşey tam vievportta tek ekranda.
- **Journey** — yılların üst üste bindiği hayat arşivi, dikey akış

### Kalıcı felsefe kararı (2026-07-19, uygulandı)

Efendim: *"**Algoritmik hikâye anlatıcılığı istemiyorum** recap ve journeyde
şimdilik, belki ilerde olur ama AI entegrasyonu olmadan bu kısımlar berbat."*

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
- Tür-bazlı gradyanlar (`genre-palettes`) kart zemininde kullanılır.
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

## 5. Layout

- **Tam viewport.** `--reserved-top/bottom` bütçesi dışında sahne her şeyi kaplar.
- **Dikey ortalı içerik**, alt şerit (ROSSO + sayaç) sahnenin tabanına
  `position: sticky; bottom: 0` ile oturur + gradient bant.
- **Story-bar** üstte, tıklanabilir segmentler (hızlı gezinme).
- Navigasyon: sol/sağ tap-zone (`.navZones`) — yan ok butonu YOK.
- Journey: dikey akış, yıl kapağı + bento hücreler.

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

---

## 11. Sızma yasağı

**Buraya GİRMEZ:** ops-teal · algoritmik yorum cümlesi · Dashboard'ın
Bebas sayısal display'i.
**Buradan ÇIKMAZ:** Bodoni Moda Italic · Archivo Black poster ölçeği ·
tam-viewport mimarisi.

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
