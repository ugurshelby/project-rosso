# Recap & Journey — Çerçevesiz Tam Viewport + Algoritmik Anlatı Kaldırma

> ## DURUM (2026-07-19 gece) — ✅ PLAN KAPANDI, PUSH EDİLDİ
>
> Commit'ler `feature/phase-5`'e push edildi: `a59fcd0` (§C/§D) + `a02d14b`
> (§A/§B). Efendim §B'nin kapatılmasını onayladı (2026-07-19) — denetimde
> tüm maddelerin önceki turlarda uygulandığı görüldü, yeni iş çıkmadı.
> - **§A (çerçevesiz tam viewport) — ✅ UYGULANDI**
> - **§B (12 ekran içerik/tipografi denetimi) — ✅ DENETLENDİ** (kalan maddeler
>   önceki turlarda zaten uygulanmıştı, kod okunarak doğrulandı; B.2/B.11 §C ile
>   geçersiz, B.0 §A ile karşılandı, B.1 zaten ortalıydı)
> - **§C (Recap anlatı kaldırma) — ✅ UYGULANDI** (commit `a59fcd0`)
> - **§D (Journey anlatı+anket+kilit kaldırma) — ✅ UYGULANDI** (commit `a59fcd0`)
>
> Doğrulama: type-check temiz · lint 0 hata · test 306/306 · build başarılı.
> Detay: `logs/2026-07-19.md`.
>
> **Efendim'in bu turda verdiği kararlar (açık noktalar kapandı):**
> - §A.1 inline koyu zemin (2 kart) → **kaldırıldı**
> - §B.1 hero hizalama → **her ikisinde de ortalı** (kod zaten öyleydi)
> - §C.1 Signature Moment `headline`/`detail` → **kalıyor** (ölçüm raporu)
> - §D.5 eski anket verisi → **DB'de dokunulmadan kalıyor** (migration yok)
> - §D.5 `/recap` JourneyCard → **her zaman açık kart**
>
> **Uygulamadan çıkan, planın ÖNGÖRMEDİĞİ iki gerçek:**
> 1. `getJourneyLockStatus` `/recap/page.tsx`'te de kullanılıyordu (plan "yalnız
>    journey" varsaymıştı).
> 2. **Mobil tam viewport DEĞİLDİ** — plan §A.5 "mobil zaten tam viewport
>    kaplıyordu" diyordu ama `.cardStage` mobilde `aspect-ratio:9/16` +
>    `max-width:100%` taşıyordu; dar telefonlarda kart yüksekliği doldurmuyordu.
>    Sabit oran mobilde de kaldırıldı.
>
> **⬜ KALAN TEK İŞ: görsel doğrulama.** Bu plan boyunca hiç tarayıcı kontrolü
> yapılmadı (Efendim kısıtı). Çerçeve + sabit-oran kaldırma görsel etkisi büyük
> bir değişiklik — `/screenshots` ile mobil+masaüstü karşılaştırması yapılmalı.

> **Birleşik plan — Recap (§A/§B/§C) + Journey (§D).** Bu dosya dört kaynağı
> tek çatı altında toplar:
> 1. `yillik-recap-redesign.md` (Efendim'in 12 ekranlık orijinal talimat listesi,
>    2026-07-19 — iki gece önceki uygulama turu yeterince verim vermedi, özellikle
>    responsive/mimari kısmı yanlış anlaşıldı).
> 2. Recap desktop 3. tur düzeltmesi — Efendim'in ekran görüntüleriyle netleştirdiği
>    "çerçevesiz tam viewport" mimarisi (2026-07-19 gece, Plan agent analiziyle).
> 3. **`docs/decisions/efendim-revizyon-notu-blok-2-3.md` felsefe kararı (2026-07-19):** "Yapay
>    hikâye metinleri kaldırılmalı... AI kullanılmadan bu metinler yeterince
>    kaliteli üretilemiyor." Efendim'in netleştirmesi: *"algoritmik hikaye
>    anlatıcılığı istemiyorum recap ve journeyde şimdilik, belki ilerde olur
>    ama ai entegrasyonu olmadan bu kısımlar berbat."* Bu karar §B'deki ilgili
>    maddeleri geçersiz kılar — bkz. §B.2/§B.3/§B.9/§B.11 (artık "GEÇERSİZ" işaretli).
> 4. **Journey (`/journey`) denetimi (2026-07-19, aynı gün):** Recap'teki §C
>    ilkesinin Journey sayfasına uygulanması — kod okunarak 3 mekanizma tespit
>    edildi (anlatı motoru, anket, kilit sistemi), hepsi kaldırılacak. Detay §D.
>
> Eski `yillik-recap-redesignv2.md` ve önceki uygulama planı (4:5 kareye-yakın
> kart denemesi, filmstrip, X butonu vb.) **geçersiz** — mimari kısmı bu dosyadaki
> §A ile tamamen değiştirilir. Kart-bazlı içerik/tipografi maddeleri (§B) önceki
> turlarda kısmen uygulandı ama Efendim tatmin olmadı — **her kart, kodu tekrar
> okunarak, varsayılmadan denetlenecek** (project rules §1.5). Metin-anlatı maddeleri
> ise artık "denetle/güzelleştir" değil "kaldır" hedefiyle ele alınacak (§C, §D).
>
> **Uygulama zamanı:** Ayrı bir Fable 5 gece oturumu — Efendim bu planı onayladı
> ama "uygulamaya şimdi geçmeyeceğiz" dedi. Bu dosya yalnızca hazırlık. §A/§B/§C
> (Recap) ve §D (Journey) birbirinden BAĞIMSIZ uygulanabilir — aynı turda ya da
> ayrı turlarda, sıra önemli değil (paylaşılan dosya yok).

---

## Bağlam

Recap sayfası (`/recap/[period_label]`) aylık (5 kart) + yıllık (12 kart)
"story-deck" gösteriyor. İki gece önceki ilk düzeltme turu masaüstünde 9:16'yı
4:5 "kareye yakın kart" formatına çevirdi — Efendim canlıda gördü ve reddetti:
**"yatay geniş bir ekran ve viewport'un sol üst köşesine sıkışmış, rezalet
olmuş... Journey ekranına bak kart mı? Hayır tüm viewport."**

Efendim iki ekran görüntüsü verdi (masaüstü + mobil, "Nakarat Ustası" hero
kartı) ve net bir hedef tarif etti — bkz. §A.

Ayrıca, henüz bu 3. turdan ÖNCE verilen `yillik-recap-redesign.md`'deki 12
ekranlık içerik/tipografi talimatı hâlâ geçerli otoritedir ("bunlar benim
birebir incelemelerim, en üst otorite düzeyinde") — ama uygulanma kalitesi
Efendim'i tatmin etmedi. Bu yüzden §B'de her madde tekrar, kodun GÜNCEL haliyle
karşılaştırılarak listelendi.

---

## A. Mimari Karar — Çerçevesiz Tam Viewport (KESİN, Efendim onayladı)

### A.0 Özet karar

| Konu | Karar |
|---|---|
| Kart çerçevesi | **TAMAMEN KALKAR** — `.cardShell`'in `border-radius`, `border`, `box-shadow`, `background:#08090c`, `overflow:hidden` silinir. Konumlama görevi (`position:relative`, `width/height:100%`, `container-type:inline-size`) KORUNUR. |
| Masaüstü genişlik | `.deckMain`'in `max-width:1080px` sınırı KALKAR — sidebar'ın yanından sağ kenara kadar tam viewport. |
| Arka plan görselleri | `object-fit:cover` ile viewport'u doldurur, kenarlardan crop olur — **Efendim onayladı, "sorun değil."** 1:1 oranı koruma şartı YOK. |
| İçerik | Görselin ÜZERİNE overlay, dikey ortalanmış — `.cardContent` mimarisi zaten buna yakın, yalnız artık kartın padding-kutusunda değil, tam viewport'un üstünde. |
| Story-bar | Üstte, `.deckMain`'in yatay padding'i kadar kenar payıyla, viewport genişliğinde bant. |
| Alt bilgi şeridi (ROSSO+sayaç) | **JSX'te kalır** (17 kart dosyasına dokunulmaz — Efendim onayı), CSS'te `position:sticky;bottom:0` + gradient bant ile "sahne tabanına oturan şerit" hissi verir. |
| "← Arşive dön" linki | **TAMAMEN SİLİNİR** (Efendim: "gerek yok, geri tuşuna basınca dönüyoruz, bilerek kaldırdım"). |
| Sağ üst ikonlar | **YALNIZ paylaş ikonu** kalır. Fullscreen zaten önceki turda kalkmıştı. X/kapat butonu da bu turda kalkar. Mobilde de paylaş ikonu görünür olmalı (şu an `.deckTopBar` mobilde `display:none` — bu değişecek). |
| Mobil deneyim | Aynı ilke, dikey oranda — mobil zaten tam viewport kaplıyordu, bu tur onu bozmaz, yalnız çerçeve/exit-link/topbar değişiklikleri mobile de yayılır. |

### A.1 `.cardShell` sadeleştirme — mimari karar gerekçesi

**`.cardShell` referans konteyner görevini KORUR, `.cardStage`'e taşınmaz.**

Gerekçe: 17 kart dosyasının hepsi `<div className={styles.cardShell}>` ile
açılıp içinde `.geoField` (`position:absolute;inset:0`, arka plan katmanı —
`StaticArtBackground` ya da `GenreGeometryField`) barındırıyor. `.geoField`'in
konumu `.cardShell`'in `position:relative` olmasına bağlı. `.cardStage` ile
`.cardShell` arasında `AnimatePresence`/`motion.div` katmanı var (Framer
Motion `transform`/`opacity` enjekte eder, `position` garantisi yok) — konum
kaynağını `.cardShell`'de bırakmak bu ara katmana bağımlılığı sıfırlar,
17 dosyanın JSX'ine sıfır dokunuş garantisi verir.

**Silinecek deklarasyonlar** (`story-deck.module.css`, `.cardShell`):
```css
border-radius: 24px;          /* SİL */
background: #08090c;          /* SİL */
border: 1px solid rgba(255,255,255,0.08);  /* SİL */
box-shadow: 0 24px 64px rgba(0,0,0,0.5);   /* SİL */
overflow: hidden;              /* SİL */
```
**Korunacak:** `width:100%; height:100%; position:relative; container-type:inline-size;`

**Açık nokta (uygulama ajanı işe başlamadan Efendim'e sorsun):** 3 kart dosyası
(`discovery-card.tsx`, `personality-card.tsx`, `year-story-card.tsx`) `.cardShell`'e
inline `style={{background:'#0a0c10'}}` veriyor (2026-07-18 kararı: "arka plan
görseli o kartlara uymuyor, sade koyu zemin olsun"). Çerçeve kalksa bile bu 3
kart kendi opak dikdörtgenini taşımaya devam eder — sayfa zemininden görsel
olarak kopar. İki seçenek: **(A)** bu 3 dosyadan yalnız `style={{background:...}}`
satırını sil (JSX yapısı değişmez, tek satır temizlik) — **önerilen**;
**(B)** dokunma, bu 3 kart bilinçli "sade koyu panel" kalsın.

### A.2 `.deckMain` — max-width kaldırma

```css
@media (min-width: 768px) {
  .deckMain {
    max-width: none;            /* ÖNCE: 1080px */
    padding: 0 var(--space-8);  /* kenar-kenar yapışma olmasın, story-bar/footer bu payı miras alır */
  }
}
@media (max-width: 767.98px) {
  .deckMain {
    padding: 0 var(--space-4);  /* mobil ekran görüntüsündeki küçük kenar payı */
  }
}
```
Aşırı geniş ekranlar (>2560px) için ekstra üst tavan EKLENMİYOR (YAGNI,
project rules §1.7) — kart içi tipografi zaten `clamp()` üst sınırlarıyla korunuyor
(bkz. §A.6). Sonradan rahatsız edici bulunursa ayrı mikro-faz.

### A.3 `.cardFooter` — sticky taban şeridi

JSX değişmez. CSS:
```css
.cardContent {
  padding: var(--space-6) var(--space-5) 0;  /* alt padding sıfır — footer kendi payını taşıyor */
}
.cardFooter {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  width: 100%;
  padding: var(--space-4) var(--space-5);
  background: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.55) 40%, rgba(0,0,0,0.72) 100%);
  border-top: 1px solid rgba(255,255,255,0.14);
}
```
9 karttaki inline `style={{width:'100%'}}` artık fazlalık ama zararsız (aynı
değeri tekrarlıyor, çakışma yok) — JSX'e dokunulmaz.

### A.4 Topbar — X kaldırma, paylaş ikonu mobil+masaüstü

İki orkestratör dosyasında (`yearly-story-deck.tsx`, `story-deck.tsx`) birebir:
- `<Link href={exitHref} ...><X .../></Link>` bloğu SİLİNİR.
- `import { Share2, X } from 'lucide-react'` → yalnız `Share2` kalır.
- `exitHref` prop'u **korunur** (gelecekte programatik "kapat" ihtiyacı için,
  geri dönüşü kolay) — `npm run lint` ile kullanılmayan-değişken uyarısı
  çıkarsa o zaman kaldırılır.
- `.deckExitLink` JSX bloğu ("← Arşive dön") SİLİNİR, CSS'ten `.deckExitLink`
  class'ı silinir.
- `.deckTopBar` mobilde de `display:flex` olur (şu an `display:none`):
  ```css
  .deckTopBar {
    display: flex;               /* ÖNCE: none (mobil) */
    justify-content: flex-end;
    gap: var(--space-2);
    width: 100%;
    padding: 0 var(--space-4);   /* deckTopBar deckLayout'un DIŞINDA, .deckMain'in padding mirasını almıyor — kendi payı gerekli */
  }
  @media (min-width: 768px) {
    .deckTopBar { padding: 0; }
  }
  ```

### A.5 Mobil `--reserved-top`/`--reserved-bottom`/`--exit-link-h`

- `--exit-link-h` custom property TAMAMEN KALDIRILIR (satır ~47, ~64).
- Mobilde paylaş ikonu görünür olacağı için `--reserved-top` mobilde de bir
  değer almalı (şu an yalnız `@media(min-width:768px)` içinde `56px`):
  ```css
  @media (max-width: 767.98px) {
    .deckWrap {
      --reserved-top: 48px;   /* tahmini: 40px buton + ~8px nefes payı — görsel doğrulamada ince ayar */
      --reserved-bottom: calc(60px + env(safe-area-inset-bottom));
    }
  }
  ```
- `--reserved-bottom` mekanizması DEĞİŞMEZ — footer artık kartın kendi tabanı
  (`.cardStage` sınırı içinde `sticky`), `.cardStage` zaten bottom-nav'ın
  üstünde bitecek şekilde hesaplı. Ayrı bir `--footer-strip-h` GEREKMİYOR.
- **Bilinen, bu turda dokunulmayacak mismatch:** `.bottomNav`'ın gerçek
  yüksekliği önceki ölçümde ~74.8px çıkmıştı, kod `60px` varsayıyor — bu
  BAĞIMSIZ bir bug, bu plana dahil değil, ayrıca not edilsin.

### A.6 Tipografi (`cqw`) — değişiklik gerekmiyor

`.cardShell`'in `container-type:inline-size` kuralı aynı yerde kalır. Kart artık
viewport genişliğinde olacağı için `cqw` değerleri büyür ama her `clamp()`
zaten üst sınır taşıyor — eskiden de geniş kartlarda tavana çarpıyordu, bu
davranış YENİ DEĞİL. Mobilde kart genişliği hiç değişmiyor (mobil zaten tam
viewport'tu). **Kod değişikliği yok, yalnız Faz doğrulamasında not.**

### A.7 `GenreGeometryField` viewBox — dokunulmaz

`viewBox="0 0 260 462"` + `preserveAspectRatio="xMidYMid slice"` zaten
cover-benzeri davranış sağlıyor, taşma/boşluk sorunu yok — yalnız geniş
ekranda şekil detayının (concentric/wave/mosaic/sine) ekranın dar bir dikey
şeridinde yoğunlaştığı görülebilir (zemin gradyanı her koşulda tam alanı
kaplıyor). **Bu turda DOKUNULMAZ** — uygulama sonrası "fazla tekdüze"
bulunursa ayrı mikro-faz (`@container` sorgusuyla genişlik-duyarlı varyant).

### A.8 `next/image sizes` güncellemesi

`hero-card.tsx` + `static-art-background.tsx`:
```tsx
sizes="100vw"   /* ÖNCE: "(min-width: 1100px) 860px, (min-width: 768px) 640px, 100vw" */
```
Kart artık viewport genişliğine yakın olduğu için sabit breakpoint tahminleri
yanlış (bulanık görsel) olur. Sidebar payını hesaba katan hassas bir `sizes`
teorik olarak daha doğru ama `sizes` statiktir (React state'e tepki vermez) —
`100vw` her zaman yeterli çözünürlük garantisi verir, basit ve güvenli.

### A.9 Faz Sırası (mimari kısım, project rules §1.7)

1. **Faz A1** — `story-deck.module.css`: `.cardShell` sadeleştirme + `.deckMain`
   max-width kaldırma + mobil padding + `.cardFooter` sticky + `.deckExitLink`
   silme. *(Tek dosya, en yüksek etki.)*
2. **Faz A2** — İki orkestratör: X butonu kaldırma + exitLink JSX silme +
   import temizliği + mobil `.deckTopBar` görünürlüğü.
3. **Faz A3** — Mobil `--reserved-top`/`--exit-link-h` custom property güncellemesi.
4. **Faz A4** — 3 kart dosyasının inline background'ı (açık nokta §A.1 — önce sor).
5. **Faz A5** — `next/image sizes` güncellemesi (2 dosya, bağımsız).
6. **Faz A6** — Doğrulama: `npm run type-check`, `lint`, `build`, `test`.
   Görsel doğrulama BU TURDA YOK (Efendim: "chrome web tool ile görsel inceleme
   çok uzun ve yanıltıcı, direkt kodu incele") — yalnız statik analiz.

---

## B. 12 Ekran İçerik/Tipografi Denetimi (`yillik-recap-redesign.md`'den)

> **Uygulama kuralı:** Her madde için önce kodun GÜNCEL halini oku (bazıları
> önceki turlarda uygulanmış olabilir), sonra talimatla karşılaştır, sonra
> uygula. Varsayma — project rules §1.5.

### B.0 Tüm ekranlarda ortak (responsive) — §A ile otomatik çözülüyor
"Desktop'ta gerçek desktop düzeni, mobilde gerçek mobil düzen, navbar dışında
kalan alan viewport'u tamamen kullanmalı, mobil zorla büyütülmemeli" —
bu talebin TAMAMI §A'daki mimari değişiklikle karşılanıyor, ekran bazında
ayrıca ele alınmayacak.

### B.1 Hero (Kart 1)
- Hizalama: içerik ortaya hizalı olmalı — **kontrol et:** `.heroCentered` class'ı
  zaten var (`hero-card.tsx`), muhtemelen uygulanmış, doğrula.
  → **GÜNCELLEME (bugünkü ekran görüntüsü):** Efendim'in verdiği "Nakarat
  Ustası" örneğinde başlık zaten ortalı görünüyor — mobilde sola yaslı istekle
  ÇELİŞİYOR (bkz. mobil screenshot: başlık sola yaslı). **Netleştirme:**
  masaüstünde ortalı, mobilde sola yaslı — bu iki screenshot'tan çıkan gerçek
  davranış, `yillik-recap-redesign.md`'nin "tüm hero içeriği ortaya hizalanmalı"
  talimatından FARKLI. Uygulama ajanı bu çelişkiyi Efendim'e sorsun.
- Tipografi hiyerarşisi (başlık/unvan/süre/gün sayısı) güçlendirilsin,
  premium his — mevcut `.heroTitleCentered` (`clamp(2.8rem,15cqw,4.4rem)`)
  kontrol edilsin, yeterli mi değerlendirilsin.
- Alt şerit (ROSSO+sayaç) mimari değişiklikle (§A.3) zaten yeniden tasarlanıyor.

### B.2 Hikâyenin Başlangıcı (Kart 2 — `year-story-card.tsx`) — ❌ GEÇERSİZ, bkz. §C.1
Bu madde ("metin dağıtımı, tipografi kalitesi güçlensin") artık uygulanmayacak —
kart tipi §C.1'e göre tamamen kaldırılıyor (algoritmik hikâye anlatıcılığı,
Efendim kararı 2026-07-19).

### B.3 Yolculuğun (Kart 3 — `listening-journey-card.tsx`) — KISMEN GEÇERLİ, bkz. §C.2
- Ortalama, **tür dağılımı barının TAMAMEN yeniden tasarımı** (glassmorphism,
  tür renkleri, premium) — `.genreBars` accent-tinted glass güncellemesi
  önceki turda yapılmıştı (`genre-identity-card.tsx`'te), ama bu KART FARKLI
  bir bileşen (`.timeline`, aylık dağılım) — **karıştırılmasın, ayrı denetlensin.**
  Bu kısım GEÇERLİ — timeline veri görselleştirmesi, algoritmik metin değil.
- Sayfa yerleşimi: alt boşluk sorunu ("neredeyse tüm içerik üstte") — kod
  incelemesiyle `justify-content` / flex dağılımı kontrol edilsin. GEÇERLİ.
- ❌ **GEÇERSİZ:** `summarySentence` (`describeListeningJourney` — "En uzun süre
  Pop döneminde kaldın" gibi tek cümle özet) kaldırılıyor, bkz. §C.2. Bu maddenin
  "premium tipografi" hedefi artık yalnız timeline + tag'lere uygulanır, özet
  cümleye değil.

### B.4 Yılın Şarkıları (Kart 4 — `top-songs-card.tsx`)
- İlk 5 şarkının TAMAMINDA albüm kapağı — `FiveUpPodium` bileşeni zaten var
  ve kullanılıyor (önceki turda uygulandı) — **doğrula:** gerçekten 5/5 görsel
  mi, yoksa hâlâ 3+2 metin karışımı mı kaldı.

### B.5 Yılın Sanatçıları (Kart 5 — `top-artists-card.tsx`)
- Aynı `FiveUpPodium`, `kind="artist"` — Yılın Şarkıları ile AYNI tasarım
  sistemi. Doğrula.

### B.6 Baskın Tür (Kart 6 — `genre-identity-card.tsx`, paylaşılan)
- Bağlamsız `%32` sorunu — `%32 · pop dinledin` formatı önceki turda eklenmişti
  (`.genreShareContext`), doğrula.
- Öğeler arası nefes payı, arka plan koyulaştırma (`dim` prop), tür renkleri —
  hepsi önceki turda ele alınmıştı, tek tek doğrula.

### B.7 Zirve Gün (Kart 7 — `peak-moments-card.tsx`)
- **Footer hizalama bug'ı** (ROSSO+sayaç birbirine yapışık) — önceki turda
  düzeltilmişti (`cardFooter` `width:100%`), §A.3'teki mimari değişiklikle
  footer tamamen yeniden yazılıyor — bu bug'ın YENİ mimaride tekrar
  ortaya çıkmadığını doğrula.
- Bilgi hiyerarşisi (hero mesaj: "yılın en uzun müzik maratonu") — önceki
  turda `.peakHeadline` eklenmişti, doğrula.
- Sayfa yerleşimi (alt boşluk) — kontrol et.

### B.8 Keşiflerin (Kart 8 — `discovery-card.tsx`)
- Arka plan görseli (el temalı) kaldırılmalı — önceki turda `StaticArtBackground`
  satırı silinmişti, doğrula (ve §A.1'deki inline background kararına bağlı).
- Ortalama, 3 metrik dengeli yayılım — doğrula.
- Opsiyonel: keşfedilen+en çok dinlenen sanatçı/şarkı — önceki planda
  `RecapYearDiscovery` tipinde alan olmadığı için atlanmıştı, hâlâ öyle mi
  kontrol et (worker/backend değişikliği bu planın kapsamı dışında kalır).

### B.9 Kimliğin (Kart 9 — `personality-card.tsx`) — KISMEN GEÇERLİ, bkz. §C.3
- Arka plan karartma, kimlik görseli AYRI kare-format blok, glassmorphism
  kimlik kartı, rozet/tag gösterimi — hepsi önceki turda uygulanmıştı, doğrula.
  Bu kısım GEÇERLİ — tag'ler (`computePersonalityTags`) veri, metin değil.
- **Açık nokta §A.1** ile bağlantılı: bu kart inline background taşıyan 3
  karttan biri.
- ❌ **GEÇERSİZ:** açıklama metni (`buildPersonalityExplanation` — "Geceleri
  daha çok dinliyorsun, %X'i gece saatlerinde" gibi) kaldırılıyor, bkz. §C.3.

### B.10 İmza Anın (Kart 10 — `signature-moment-card.tsx`)
- Arka plan: "bilgisayar ekranı, mavi-kırmızı" görsel — önceki turda gerçek
  görsel BULUNAMADI, geçici CSS gradient (`.signatureBg`) kullanıldı (Efendim
  onayıyla). **Hâlâ geçerli mi kontrol et** — belki bu aradan yeni görsel
  eklendi (`public/vibe-cards-extra/` klasörünü tara).
- Streak/ateş ikonu taşındı mı (`StreakGenreCard`'dan) — doğrula.
- Timeline (başlangıç/bitiş tarihi) — opsiyonel, veri varsa.
- Sayfa yerleşimi (alt boşluk) — kontrol et.

### B.11 Tek Cümlede (Kart 11 — `one-sentence-card.tsx`) — ❌ GEÇERSİZ, bkz. §C.1
Bu madde ("tür-renk vurgusu doğrula") artık uygulanmayacak — kart tipi §C.1'e
göre tamamen kaldırılıyor (şablon-cümle üretimi, algoritmik anlatı).

### B.12 Final/Kapanış (Kart 12 — `yearly-closing-card.tsx`)
- Özet metni parçalı istatistik chip'lerine bölünmeli — önceki turda
  `.closingStatChips` eklenmişti, doğrula.
- Butonlar ("Arkadaşlarını Keşfet", "Yolculuğunu Gör") — önceki turda kod
  incelemesiyle ikisinin de ÇALIŞTIĞI doğrulanmıştı (orijinal dokümandaki
  "işlevsiz" notu YANLIŞTI) — bu turda TEKRAR doğrula, hâlâ çalışıyor mu.

---

## C. Algoritmik Anlatı Kaldırma (`efendim-revizyon-notu-blok-2-3.md` felsefe kararı, 2026-07-19)

> Efendim: *"algoritmik hikaye anlatıcılığı istemiyorum recap ve journeyde
> şimdilik, belki ilerde olur ama ai entegrasyonu olmadan bu kısımlar berbat."*
> Kural: veriyi doğrudan gösteren her şey KALIR (istatistik, tür dağılımı,
> keşifler, rozet/etiket); kural-tabanlı şablonla üretilmiş **yorum cümlesi**
> her yerde GİDER. `src/lib/recap/yearly-narratives.ts` içindeki fonksiyonlar
> ikiye ayrılıyor:

| Fonksiyon | Tür | Kader |
|---|---|---|
| `pickSignatureMoment` | veri seçimi (eşik-bazlı, sayısal) | KALIR — İmza Anın kartı etkilenmez |
| `computePersonalityTags` | veri seçimi (etiket) | KALIR — rozetler veri |
| `buildListeningJourneySegments` | veri dönüşümü (ay→segment) | KALIR — timeline'ın kaynağı |
| `describeListeningJourney` | **yorum cümlesi** | ❌ SİLİNİR |
| `buildYearStorySegments` | **yorum cümlesi (çok parçalı)** | ❌ SİLİNİR |
| `buildPersonalityExplanation` | **yorum cümlesi** | ❌ SİLİNİR |
| `buildOneSentenceSummary`/`buildOneSentenceSegments` | **yorum cümlesi (şablon)** | ❌ SİLİNİR |
| `secondDominantGenre` | veri okuma | KALIR (yalnız `buildOneSentence*`'ın parametresiydi — silinince kullanan kalmaz, o zaman bu da silinir) |

### C.1 İki kart tamamen kaldırılıyor — 12 karttan 10'a iniş

**Kaldırılan:** `YearStoryCard` ("Hikâyen", kart 2) ve `OneSentenceCard`
("Tek Cümlede", kart 11) — ikisi de baştan sona şablon-cümle, altlarında
veri yok, kaldırıldıklarında geriye hiçbir şey kalmıyor.

- `yearly-story-deck.tsx`: `YearStoryCard`/`OneSentenceCard` import + JSX
  girdileri silinir; `cards` dizisi 11→9 elemana iner (+ Closing = 10 kart);
  `CARD_LABELS` dizisinden "Hikâye"/"Tek Cümle" çıkar; `index`/`total` prop'ları
  yeniden numaralanır (Closing dahil `total=10`).
- `derived` useMemo'sundan `yearStorySentences`, `oneSentenceSegments` hesaplamaları
  silinir (`buildYearStorySegments`, `buildOneSentenceSegments` çağrıları gider).
- Silinen dosyalar: `src/components/story-deck/yearly/year-story-card.tsx`,
  `src/components/story-deck/yearly/one-sentence-card.tsx`.
- `yearly-narratives.ts`'ten silinir: `describeListeningJourney` (bkz. C.2 —
  HAYIR, bu fonksiyon C.2'de ayrı ele alınıyor, burada SİLİNMEZ),
  `buildYearStorySegments`, `TextSegment`'i kullanan `buildOneSentenceSummary`/
  `buildOneSentenceSegments`/`ONE_SENTENCE_TEMPLATES`/`ONE_SENTENCE_SEGMENT_TEMPLATES`/
  `buildOneSentenceFields`/`secondDominantGenre`.
- **Açık nokta:** `TextSegment`/`HighlightedGenreText` başka kartta kullanılıyor mu
  kontrol edilmeli — eğer yalnız bu iki kart kullanıyorsa `highlighted-genre-text.tsx`
  da güvenle silinebilir (uygulama ajanı `grep` ile doğrulasın, varsayma).
- **Not — Signature Moment kartındaki `headline`/`detail`:** `pickSignatureMoment`
  KALIYOR ama döndürdüğü `headline`/`detail` string'leri de aslında şablon
  cümleler ("14 gün üst üste müzik dinledin"). Bunlar SAYISAL VERİYİ doğrudan
  taşıyor (yorum değil, ölçüm raporu — "X gün", "Y dakika" gibi), bu yüzden
  §C kapsamı DIŞINDA tutuluyor. Şüpheli sınır durum — uygulama ajanı işe
  başlamadan bunu Efendim'e teyit ettirsin.

### C.2 ListeningJourneyCard — özet cümle çıkar, timeline kalır

- `listening-journey-card.tsx`: `summarySentence` prop'u ve `<p className={styles.journeySummary}>`
  satırı silinir. Kart yalnız `.timelineWrap`/`.timeline` (aylık tür-geçiş şeridi)
  gösterir.
- `yearly-story-deck.tsx`: `derived.journeySummary` hesaplaması ve
  `ListeningJourneyCard`'a geçirilen `summarySentence` prop'u silinir.
- `yearly-narratives.ts`: `describeListeningJourney` fonksiyonu silinir
  (artık hiçbir çağıran kalmaz).
- Kart boşalan alanı nasıl doldursun (yalnız timeline ortada mı kalsın, yoksa
  ay isimleri/sayısal özet mi eklensin) — **layout kararı uygulama sırasında
  verilir**, önceden tasarlanmaz (project rules §1.7, basit hal önce).

### C.3 PersonalityCard — açıklama cümlesi çıkar, rozetler kalır

- `personality-card.tsx`: `buildPersonalityExplanation` çağrısı ve
  `<p className={yearlyStyles.personalityExplanation}>{explanation}</p>` satırı
  silinir. `identityHeroCard` (birincil rozet) + `personalityTags` (ikincil
  rozetler) aynen kalır.
- `yearly-narratives.ts`: `buildPersonalityExplanation` fonksiyonu silinir.
- Kart artık yalnız görsel + rozet(ler) gösteriyor — metin boşluğu kart
  layout'unu nasıl etkiler, uygulama sırasında değerlendirilir.

### C.4 Journey (`/journey`) sayfası — bkz. §D

`efendim-revizyon-notu-blok-2-3.md` blok 1 esasen Musical Journey (`/journey`) sayfası için
yazılmıştı ("hikâye anlatma deneyimi" → "müzikal evrim deneyimi") — bu artık
bu dosyanın §D bölümünde ele alınıyor (2026-07-19'da birleştirildi).

---

## D. Journey (`/journey`) — Anlatı Motoru + Anket + Kilit Sistemi Kaldırma

> Kaynak: `efendim-revizyon-notu-blok-2-3.md` blok 1, madde 1/5/6 — "hikâye anlatma deneyimi
> olmaktan çıkmalı", "anket bağımlılığı kaldırılmalı", "kilit sistemi
> kaldırılmalı". Kod 2026-07-19'da okundu (varsaymadan, project rules §1.5),
> 3 ayrı mekanizma tespit edildi. Recap §C ile AYNI ilke: veri kalır, yorum gider.

### D.0 Özet karar

| Mekanizma | Dosya | Kader |
|---|---|---|
| Anlatı motoru | `src/lib/journey/narratives.ts` (`assembleJourneyNarrative`) + `data/narrative-modules.json` | ❌ KALDIRILIR |
| Anket UI | `src/components/journey/journey-ritual.tsx` (`JourneyRitual`) + `src/components/journey/ritual-questions.ts` | ❌ KALDIRILIR |
| Kilit sistemi | `getJourneyLockStatus` RPC çağrısı + `page.tsx:31-41` dallanması | ❌ KALDIRILIR |
| Anket state okuma | `getJourneySurveyState`, `getJourneyMilestones`, `getRitualState` (`src/lib/journey/read.ts`) | ❌ KALDIRILIR (yalnız anket/anlatı besliyor) |
| Ritüel rozetleri | `ritualBadgesByYear` (`page.tsx:57-62`, `journey-view.tsx`'te `.ritualBadgeRow`) | ❌ KALDIRILIR (ankete bağlı — bkz. D.3) |
| Mikro başlık | `microTitleVibeByYear` (`getJourneyMilestones`'tan `vibe` ekseni) | ❌ KALDIRILIR (aynı kaynak — anket) |
| Yıl kapağı, tür barları, keşif oranı, dinleme istatistikleri, "O yılın yüzleri" podyum/mozaik, sessizlik perdesi, kırılma işareti | `journey-view.tsx` | ✅ KALIR — doğrudan veri |

### D.1 Anlatı motoru — silinecek dosyalar/fonksiyonlar

- **Silinen dosyalar:** `src/lib/journey/narratives.ts`, `data/narrative-modules.json`,
  `src/lib/journey/narratives.test.ts`.
- `src/lib/journey/read.ts`: `getJourneyNarratives` fonksiyonu (satır 456-479)
  silinir — `assembleJourneyNarrative` çağrısının tek kullanıcısı.
- `src/app/(dashboard)/journey/page.tsx`: `getJourneyNarratives` import +
  çağrısı, `narrativeMap`/`narratives` değişkenleri, `JourneyView`'e geçirilen
  `narratives` prop'u silinir.
- `src/components/journey/journey-view.tsx`: `narratives` prop'u, `narrative`
  değişkeni (satır 199), `.cellNarrative` bloğu (satır 383-388) silinir.
  CSS'ten `.narrative`/`.cellNarrative` class'ları silinir (`journey.module.css`
  veya `journey-view.module.css` — dosya adı uygulama sırasında doğrulanır).
- **Bento boşalan hücre:** Anlatı hücresi (`.cellNarrative`) kalkınca bento
  grid'de boşluk açılır mı — layout kararı uygulama sırasında verilir
  (project rules §1.7, önceden tasarlanmaz).

### D.2 Anket UI — silinecek dosyalar/akış

- **Silinen dosyalar:** `src/components/journey/journey-ritual.tsx`,
  `src/components/journey/ritual-questions.ts`, ilgili `journey-ritual.module.css`.
- `src/app/(dashboard)/journey/page.tsx`: `JourneyRitual` dynamic import silinir.
  `getJourneySurveyState`/`getRitualState`/`getJourneyMilestones` çağrıları
  D.1/D.3 ile birlikte silinir (yalnız anket/anlatı/rozet besliyorlar —
  uygulama ajanı bunu grep ile doğrulasın, başka çağıran çıkarsa madde revize
  edilir).
- `src/lib/journey/read.ts`: `getJourneySurveyState` (satır 285-309),
  `getJourneyMilestones`, `getRitualState` fonksiyonları — **önce grep ile
  başka çağıran var mı kontrol et**, yalnız D.1-D.3'ün kullandığı doğrulanırsa sil.

### D.3 Kilit sistemi — kaldırma + akış değişikliği

- `src/app/(dashboard)/journey/page.tsx`: `getJourneyLockStatus` çağrısı ve
  `if (!lock.unlocked) { ... return <JourneyRitual .../> }` bloğu (satır 31-41)
  TAMAMEN silinir. Journey artık kilide bakmadan doğrudan veri render eder.
- `src/lib/journey/read.ts`: `getJourneyLockStatus` fonksiyonu (satır 125-150) silinir.
- **Backend tarafı (bu planın kapsamı dışında, ayrı onay gerekir):**
  `get_journey_lock_status` RPC'si DB'de kalabilir (dokunulmasa da zararsız)
  veya migration ile temizlenebilir — uygulama ajanı bunu Efendim'e sorsun,
  varsayılan: DOKUNMA (ölü RPC, zararsız, project rules §1.7 minimal-adım ilkesi).

### D.4 Ritüel rozetleri + mikro başlık — anketle birlikte gider

`ritualBadgesByYear` ve `microTitleVibeByYear` ikisi de `getJourneyMilestones`
çıktısından türetiliyor (`page.tsx:55-68`) — anket kaldırılınca veri kaynağı
kalmaz. `journey-view.tsx`'teki `.ritualBadgeRow`/`.microTitle` render blokları
(satır 226-236) silinir. **Not:** bu iki eleman yıl kapağının görsel
zenginleştirmesiydi (rozet + mikro başlık) — kalkınca kapak nasıl görünecek,
uygulama sırasında değerlendirilir (muhtemelen yalnız yıl sayısı + dönem
etiketi + "Kırılma" rozeti kalır, bunlar veri-kaynaklı, dokunulmuyor).

### D.5 Açık riskler — uygulama BAŞLAMADAN Efendim'e sorulmalı

1. **Mevcut kullanıcı verisi:** kilitli kullanıcıların önceden verdiği anket
   cevapları (`journey_ritual_answers` veya benzeri tablo — uygulama ajanı
   migration geçmişinden gerçek tablo adını bulsun) DB'de kalacak mı silinecek
   mi? Kilit kalkınca bu veri artık hiç okunmayacak — kullanılmayan veri.
2. **Halen kilitli kullanıcılar:** kilit sistemi kalkınca onlar da otomatik
   "açık" mı sayılacak (evet, efendim-revizyon-notu-blok-2-3.md'nin istediği bu — "recap'ler
   bitince otomatik hazırlanmalı") — teyit edilsin.
3. **Ritüel rozetlerinin görsel kaybı:** yıl kapağının "kişiselleştirme"
   katmanı (rozet + mikro başlık) tamamen gidiyor — Efendim bunun yerine
   başka bir görsel zenginleştirme istiyor mu, yoksa sade kapak yeterli mi.

### D.6 Faz Sırası (project rules §1.7)

1. **Faz D1** — Kilit sistemi kaldırma (§D.3) — en yüksek etkili, tek başına
   test edilebilir (Journey artık her zaman açık).
2. **Faz D2** — Anlatı motoru kaldırma (§D.1).
3. **Faz D3** — Anket UI + rozet/mikro başlık kaldırma (§D.2, §D.4) — birlikte,
   çünkü rozetler anketin state'ine bağlı.
4. **Faz D4** — Doğrulama: `npm run type-check`, `lint`, `build`, `test` —
   `journey/page.tsx` ve ilgili testler (`journey-view.test.tsx` varsa) güncellenir.

---

## Aylık Deck (5 kart) — aynı ilkelerle (§C dahil)

`yillik-recap-redesign.md` yalnız yıllık deck için yazılmıştı ama Efendim
önceki oturumda "aylık recap ekranlarını da aynı direktiflerle yeniden
tasarlayabilirsin, onlar da senin yaratıcılığın" demişti. §A mimari değişikliği
otomatik olarak aylık deck'i de kapsıyor (`story-deck.tsx`, aynı
`story-deck.module.css`'i paylaşıyor). İçerik tarafında önceki turda yapılan
değişiklikler (Hacim kartı ritim barı accent-glass, Kapanış overflow bug fix)
doğrulanmalı, yeni ekran görüntüsü/talimat gelmediği sürece ekstra iş açılmaz.

**§C notu:** `cards/cover-card.tsx`'in `frameSentence` alanı (`payload.persona?.frame_sentence`,
persona motorundan geliyor — `yearly-story-deck.tsx`'te de aynı kaynaktan
`fusionTitle`/`frameSentence` kullanılıyor, ayrı bir `yearly-narratives.ts`
fonksiyonu değil, backend `build_recap` RPC'sinin `persona` çıktısı). Bu
şablon-cümle mi yoksa doğrudan veri mi (örn. "342 dakika müzik") uygulama
ajanı kod okuyarak netleştirsin — eğer persona motoru da şablon-yorum
üretiyorsa aynı §C ilkesi (veri kalır, yorum gider) ona da uygulanır, ama bu
backend/RPC tarafını etkileyeceği için **ayrı onay gerektirir**, bu planın
otomatik kapsamına girmez.

---

## Verification

- Her fazdan sonra: `npm run type-check`, `npm run lint`, `npm run build`,
  `npm run test` — sıfır regresyon (project rules ana kural).
- **Bu turda görsel/tarayıcı doğrulama YOK** (Efendim kısıtı) — yalnız statik
  kod/CSS analiziyle ilerlenecek. Sonraki bir turda (Efendim isterse)
  `/screenshots` ile mobil+masaüstü karşılaştırması yapılabilir.
- Faz A4 (3 kart inline background kararı) ve B.1'deki hizalama çelişkisi
  (mobil sola yaslı vs "ortaya hizalanmalı" talimatı) uygulama BAŞLAMADAN
  Efendim'e sorulmalı.
- §C.1'deki Signature Moment `headline`/`detail` sınır durumu (ölçüm raporu mu,
  yorum mu) uygulama BAŞLAMADAN Efendim'e teyit ettirilmeli.
- §D.5'teki 3 açık risk (eski anket verisi, kilitli kullanıcıların otomatik
  açılması, rozet görsel kaybı) uygulama BAŞLAMADAN Efendim'e sorulmalı.
- §C/§D uygulandıktan sonra `npm run test`'te kaldırılan bileşenlere referans
  veren test dosyaları güncellenmeli (silinen import test'i kırar) — project rules
  ana kural: sıfır regresyon.
- Her faz sonunda: log (`logs/YYYY-AA-GG.md`) + commit + push (Efendim onayıyla).

### Critical Files — Recap (§A/§B/§C)
- `src/components/story-deck/story-deck.module.css`
- `src/components/story-deck/yearly-story-deck.tsx`
- `src/components/story-deck/story-deck.tsx`
- `src/components/story-deck/yearly/hero-card.tsx`
- `src/components/story-deck/yearly/static-art-background.tsx`
- `src/components/story-deck/yearly/discovery-card.tsx`
- `src/components/story-deck/yearly/personality-card.tsx`
- `src/components/story-deck/yearly/listening-journey-card.tsx`
- `src/components/story-deck/genre-geometry-field.tsx`
- `src/lib/recap/yearly-narratives.ts` (§C — 4 fonksiyon silinecek)
- `src/components/story-deck/yearly/year-story-card.tsx` (§C.1 — SİLİNECEK dosya)
- `src/components/story-deck/yearly/one-sentence-card.tsx` (§C.1 — SİLİNECEK dosya)
- `src/components/nav/nav.module.css` (bottom-nav yükseklik referansı, dokunulmaz)

### Critical Files — Journey (§D)
- `src/app/(dashboard)/journey/page.tsx`
- `src/components/journey/journey-view.tsx`
- `src/lib/journey/read.ts`
- `src/lib/journey/narratives.ts` (§D.1 — SİLİNECEK dosya)
- `data/narrative-modules.json` (§D.1 — SİLİNECEK dosya)
- `src/components/journey/journey-ritual.tsx` (§D.2 — SİLİNECEK dosya)
- `src/components/journey/ritual-questions.ts` (§D.2 — SİLİNECEK dosya)
