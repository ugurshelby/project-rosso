# 01 — Recap Mimarisi: Sıfırdan Kurulum

> **Efendim (2026-07-20):** *"Tüm recap ekranlarını sil, hepsini. Ekranlar boş
> olsun, baştan kuracağız recap mimarisini tamamen baştan. Recap sayfası
> birebir aynı kalsa da şimdilik hiçbir recap açılmasın. **Tamamiyle baştan
> kurgulayacağım.**"*
>
> ⚠ **Bu plan Efendim'in kurgusunu BEKLİYOR.** Ben tek başıma tasarlamam —
> aşağısı yalnızca "temiz sayfa" durumunun kaydı ve kurgu başlarken
> gerekecek malzeme.
>
> ★ Bağlayıcı otorite: `docs/design/katmanlar/recap-journey-design.md`
> ★ Çalışan referans: `/journey` — Efendim onayladı, **dokunulmadı.**

---

## 0. Neden yıkıldı — tekrarlanmaması gereken hata

Katmanın kurucu kuralı tek cümle: **"Tam viewport, scroll YOK."**
Üç ayrı turda "düzeltildi" denildi; üçünde de scroll canlıda kaldı.


| Tur | İddia edilen düzeltme                          | Gerçek                    |
| --- | ---------------------------------------------- | ------------------------- |
| 1   | `aspect-ratio` kaldırıldı                      | scroll sürdü              |
| 2   | FAZ A: çerçevesiz tam viewport                 | kart viewport'un ~%25'i   |
| 3   | `motion.div` yükseklik zinciri + html overflow | Efendim yine scroll gördü |
| 4   | `RecapStage` + `100dvh` sahne kontratı (yeni mimari) | **yine scroll** — kök neden sahnenin DIŞINDA: `DashboardShell` padding + topBar + max-width (bkz. FAZ R0.1) |

**Dördüncü turun ayrı dersi:** İlk üç tur hep sahnenin *içinde* aradı; kontrat
doğru kurulduğu hâlde scroll sürdü çünkü sorun **kapsayıcıdaydı.** Bir kuralı
"kendi bileşenimde doğru uyguladım" demek, o kuralın sayfada gerçekten geçerli
olduğunu göstermez — ölçüm sayfanın tamamında yapılmalı.


**Kök neden hep başka yerdeydi çünkü mimari sözleşmeyi taşıyan bir yapı
yoktu** — her tur yeni bir yamaydı. Yamalar biriktikçe hangi kuralın nerede
uygulandığı belirsizleşti.

**Kalıcı ders:** UI işinde "test geçti + build başarılı" **doğrulama
değildir.** Görsel iş görsel olarak doğrulanır. Yeni mimaride bu bir
**kapı** olacak: Efendim ekranı görmeden hiçbir faz "bitti" sayılmaz.

---

## 1. Bugünkü temiz sayfa durumu (2026-07-20, commit 5a90702)

### Silinen

- 24 story-deck dosyası (17 kart, 2 orkestratör, CSS, testler)
- `yearly-narratives.ts`, `RecapSlideWrapper`, `/api/recap/viewed`
- worker: `recap_refresh` cron + `recap_runner` + testleri
- **DB (0117):** `recaps` + `recap_views` tabloları · `build_recap` ·
`build_yearly_recap_extras` · `get_recap_by_label` · `list_recaps` ·
`get_latest_`* · `get_yearly_`* (5) · `recap_*_archetype` (5) ·
`mark_recap_viewed`

### Duran

- `/recap` **liste sayfası** — birebir aynı, boş durumlarını gösteriyor
- `/recap/[period_label]` — bilgi veren plaket (404 değil, bağlantılar
kırık görünmesin diye)
- `src/lib/recap/read.ts` — boş kabuk; 3 sayfa import ediyor
⚠ **Bu bir sözleşme DEĞİL.** Eski payload şeması bilinçli silindi;
yeni şema buna uymak zorunda değil.

### Ham veri sağlam

`play_events` el değmedi. Recap verisi **türetilmişti** — yeni şema
kurulunca yeniden üretilir. Kayıp yok.

---

## 2. ⚠ Modülerlik — Efendim'in tespiti ve ölçümü

> Efendim: *"Recap ile Taste neden birbirine bağlı? Böyle olmamalı,
> **Rosso'nun en büyük özelliği modüler olması.**"*

**Ölçüm: bağ SAHTE — yalnız isimden doğuyor.** Adı `recap_` ile başlayan
şu fonksiyonları Recap ekranları **hiç kullanmıyordu:**


| Fonksiyon                                | Gerçek sahibi                    |
| ---------------------------------------- | -------------------------------- |
| `recap_listening_summary`                | analytics motoru + sosyal profil |
| `recap_top_tracks` / `recap_top_artists` | analytics motoru                 |
| `recap_hourly_pattern`                   | Dashboard insights               |
| `recap_platform_breakdown`               | Dashboard insights               |
| `recap_user_ids`                         | **worker taste_runner**          |
| `get_yearly_champion_artists`            | **Taste "Sadık Sanatçılar"**     |


**Bu tuzağa bizzat düştüm:** son ikisini "recap'e ait" sanıp sildim (0117),
ölçümle yakalayıp geri yükledim (0118). `recap_user_ids`'in silinmesi
project rules §1.65'teki 1000-satır kırpma bug'ını da geri getirecekti.

### Yapılacak: yeniden adlandırma

- [ ] `recap_listening_summary` → `analytics_listening_summary`
- [ ] `recap_top_tracks` → `analytics_top_tracks`
- [ ] `recap_top_artists` → `analytics_top_artists`
- [ ] `recap_hourly_pattern` → `analytics_hourly_pattern`
- [ ] `recap_platform_breakdown` → `analytics_platform_breakdown`
- [ ] `recap_user_ids` → `analytics_active_user_ids`
- [ ] `get_yearly_champion_artists` → `taste_champion_artists_by_year`
- [ ] Eski adlar bir süre **alias** olarak korunur (worker deploy'u
  ```
  kod deploy'undan bağımsız — aynı anda değişmezler)
  ```

**Kural (yeni mimariye taşınacak):** bir fonksiyonun adı, ait olduğu
modülü söyler. Yanlış ad = yanlış modül algısı = yanlış silme riski.

---

## 3. Kurguya girerken hazır malzeme

Efendim kurguyu anlattığında bunlar elimde olacak:

**Bağlayıcı belge:** `docs/design/katmanlar/recap-journey-design.md`

- Tam viewport, scroll yok (§5)
- Algoritmik yorum cümlesi YOK — kalıcı felsefe kararı (§1)
- Editorial %50 / Dark %30 / Glass %20 (§2)
- Archivo Black poster ölçek; Bodoni yalnız Journey'de (§4)

**Ölçülmüş veri gerçekleri (2026-07-20):**

- Efendim 2025: 2.220 şarkı · 810 sanatçı · 29.367 dk · 220 yeni sanatçı ·
1.051 yeni şarkı · 122 gün seri · zirve gün 228 dk (15 Mart)
- Ferzan 2023: 7.720 şarkı · 2.821 sanatçı · 72.980 dk
- Boş dönemler gerçek: 2018 sıfır dinleme, 2017 altı şarkı

**Efendim'in bekleyen fikri (boş dönem kartları):**

> *"Yeterli dinleme olmadığı için boş olan recapler direkt recap sayfasında
> gösterilsin ama dolu olanlara nazaran soluk dursun, tıklanınca bir bilgi
> kutucuğu açsın."*
> → Bu **Dashboard** katmanı (`/recap` liste sayfası), story değil.

**Eski kartlarda tespit edilmiş içerik sorunları** (yeni kurguda
tekrarlanmasın diye):

- Ham değişken adı ekranda (`// dominant_genre: pop · ratio: 0.32`)
- İki kart birebir aynı düzen (şarkı/sanatçı podyumları)
- Boş kutu içinde yalnız sayı — "editorial" değil, form
- İlginç veri alt satırda kayboluyor ("En çok keşif: Aralık")

---

## 4. Mimari kararlar (Efendim, 2026-07-20)

| Karar | Seçim | Gerekçe |
|---|---|---|
| **Kart sayısı/ritim** | Yıllık 10, Aylık 5 (bkz. §"Aslında design dokümanında..." bölümü) | Efendim'in kart-kart kurgusu |
| **Veri şeması** | **Donmuş payload** (eski model) | Hızlı açılış; tazeleme riskleri aşağıda korumaya bağlandı |
| **Tazeleme tetiği** | **Cron** (periyodik, eski `recap_refresh` deseninin devamı) | Kullanıcı hiç bekleme görmez |
| **Tazeleme koruması** (⚠ ZORUNLU — eski model 2 kez veri kaybetti) | **(a)** Kısmi güncelleme/COALESCE — tazeleme fonksiyonu payload'ı **baştan kurup silmez**, yalnız hesaplanan alanları yazar, eksik alan eski değerini korur. **(b)** Satır sayısı nöbetçisi — 0 satır yazıldıysa (yanlış rol/boş sonuç) `success` SAYILMAZ, uyarı fırlatır (bkz. eski `audit_build_recap_artist_count()`) | `year_extras` sessiz silinmesi + yanlış rolle sıfır satır yazma — ikisi de canlı yaşandı |
| **Aylık/yıllık motor** | **Tek motor, parametrik** — tek payload builder + kart bileşenleri periyoda göre parametrik (kart seti farklı, mantık aynı) | Kod tekrarını azaltır; kartlar zaten "aylıktan farkı" ile belge içinde eşleştirilmiş |
| **Export/paylaşım (Kart 10)** | **Sonraki faza ertelendi** | 9:16 export zaten ana planda "kapsam dışı, yeni npm bağımlılığı" olarak işaretliydi; scroll sözleşmesi sağlamlaşmadan export karmaşıklığı eklenmez |
| **Uygulama sırası** | **Sahne + 1 kart önce → Efendim gözle onaylar → sonra çoğalt** (project rules §1.7) | Üç arıza turu da "sahne mimarisi + kart" birlikte bozulduğunda hangisinin suçlu olduğunu belirsizleştirmişti |

### Scroll sözleşmesi — somut teknik karar

Yükseklik yönetimi kartlara BIRAKILMAZ. Tek bir sahne bileşeni (`RecapStage`
benzeri) kartlara yalnız içerik alanı verir:
- Kök: `height: 100dvh` (bkz. `recap-journey-design.md` §1 arıza sicili —
  `100vh`/`vh` YASAK)
- Zincirin her halkası (özellikle geçiş sarmalayıcıları/`AnimatePresence`)
  yükseklik taşır — sahne ↔ kart arasında yükseklik alan boş bırakan katman
  OLAMAZ
- `overflow` hem `html` hem `body`'de kapalı
- Kartın kendisi bu üçünü asla override etmez — sahne kontratını miras alır

## 5. Uygulama fazları

**FAZ R0 — Sahne iskeleti + 1 kart (Yıllık "Kart 1: Kapak") ✅ KOD HAZIR, GÖRSEL ONAY BEKLİYOR**
- [x] `RecapStage` (`components/recap/recap-stage.tsx`) — scroll sözleşmesini
      taşıyan tek sahne bileşeni: `100dvh`/`100svh` (§1 arıza sicili, `vh` YASAK
      uygulandı), `AnimatePresence` katmanı `height:100%` taşıyor (geçmişteki
      kopukluk noktası kapatıldı), kart kendi height kararı almıyor
- [x] Kart 1 (`components/recap/cards/cover-card.tsx`) — Kitap Kapağı: devasa
      yıl (Archivo Black, `clamp()`), tek katman scrim, sahne çerçevesi yok
- [x] Kapak sanat havuzu (`lib/recap/cover-art.ts`) — Efendim kararı: 11 serbest
      1:1 webp (`public/vibe-cards/`, taste'in 10 arketip kartından AYRI),
      kullanıcı+yıl deterministik hash ile seçim (`pickVibeCardId` deseni)
- [x] `/recap/[period_label]` — 4 haneli yıl + gerçek dinleme varsa yeni sahneyi
      gösterir (`recap_listening_summary` RPC, GEÇİCİ canlı sorgu — FAZ R3'te
      donmuş payload'a taşınacak), aksi halde eski boş plaket korunur
- [x] Doğrulama: type-check temiz, lint 0 hata (1 önceden var olan `<a>`→`Link`
      hatası da düzeltildi), **292/292 test**, build başarılı
- [x] **Kapı: Efendim İNCELEDİ → RED (2026-07-20).** İki ayrı kusur bildirdi;
      ikisi de aşağıda kök nedeniyle çözüldü. **FAZ R1 BAŞLAMAZ**, önce FAZ R0.1.

---

### 🔴 FAZ R0.1 — Efendim'in red gerekçeleri (ÖNCE BU, sonra R1)

> Efendim: *"gördüğün gibi hala scroll var. Ayrıca sence bu tasarım hiç
> [Kitap Kapağı tarifine] benzemiş mi?"*

#### (1) Scroll HÂLÂ var — kök neden DÖRDÜNCÜ katmanda: dashboard kabuğu

Önceki üç tur kartta / yükseklik zincirinde / `html` overflow'unda aradı.
Dördüncüsü **sahnenin dışındaydı**: sahne `DashboardShell`'in içinde yaşıyor.

Ölçüm (`dashboard-shell.module.css`):

| Kaynak | Katkı |
|---|---|
| `.content` padding (`--space-10` üst+alt) | **~160px** |
| `.topBar` `min-height` + `margin-bottom` | **~56px** |
| `RecapStage` kendi yüksekliği | **100dvh** |
| **Toplam** | **100dvh + ~216px** → scroll kaçınılmaz |

Ek olarak `.content { max-width: 1100px }` sahneyi ortada bir kutuya hapsediyor
→ ekran görüntüsündeki yan boşluklar. Yani "tam viewport" hiçbir zaman
gerçekleşmedi; sahne kontratı doğruydu ama **yanlış kapsayıcının içindeydi.**

**Çözüm ✅ UYGULANDI (2026-07-20):** Sahne `position: fixed; inset: 0` ile
akıştan tamamen çıkar → kabuğun padding'i, `max-width`'i ve `topBar`'ı sahneyi
etkileyemez. Masaüstünde `left` sidebar genişliği kadar içeri alınır
(220px / daraltılmışsa 60px — `dashboard-shell.module.css`'teki `margin-left`
değerleriyle birebir aynı), mobilde sidebar overlay olduğu için `left: 0`.
Kart CSS'ine dokunulmadı; kontrat tek yerde kaldı.
- [x] `recap-stage.module.css` → `.stage` fixed'e taşındı
- [x] Sidebar daraltma durumu sahneye bağlandı (`useSidebar`)
- [ ] ⚠ Doğrulama **gözle**: masaüstü + mobil, sidebar açık + kapalı (4 hâl)

#### (2) Kart 1 tarife BENZEMEMİŞ — dürüst karşılaştırma

Efendim'in tarifi ile teslim edilen arasındaki fark (kendi tespitim):

| Tarif (Efendim) | Teslim edilen | Durum |
|---|---|---|
| Progressive blur ile **soyut, derin, lüks kumaş/doku** hissi | Görsel ham ve çiğ basıldı — ağaç/dağ/gökyüzü net seçiliyor | ❌ |
| **Yoğun** dark-mode scrim | Hafif gradient; görsel baskın, tipografi zayıf | ❌ |
| "Rengini görselden alan" soyut zemin | Fotoğraf olarak duruyor, doku değil | ❌ |
| Geist Mono etiket **yıl sayısının hemen altında** | Etiket **üste** kondu | ❌ |
| Devasa, jilet gibi net yıl (Archivo Black) | ✅ var, ama zayıf zemin yüzünden "poster" hissi vermiyor | ~ |
| Motion: zemin yumuşak spring, yıl **sert/kararlı** fade | Tek tip opacity geçişi; ayrışma yok | ❌ |

Ayrıca: 1:1 kare görsel geniş ekranda `cover` ile kırpılınca kompozisyon
bozuluyor — zaten kompozisyona güvenilmeyecekti, **soyutlanacaktı.**

**Yapılacak ✅ UYGULANDI (2026-07-20):**
- [x] **Progressive blur** — TEK element: `backdrop-filter` + saf siyah gradient
      + 3 duraklı mask, hepsi aynı `inset`'te (`.blurLayer`, inset 52%).
      Referans birebir alındı: `taste/vibe-card-hero.module.css` (commit `ea02b89`).
      ⚠ Ayrı katman = "kirli leke" dersi (hafıza: [[progressive-blur-teknik-standart]])
- [x] Scrim **yoğunlaştırıldı** — 4 duraklı TEK bileşik gradyan (üst %62 karartma
      dahil), görsel fotoğraf olarak okunmuyor. Ayrıca `<img>` kendisi
      `blur(2px) saturate(0.82)` alıyor → "ham ve çiğ basılmaz" karşılandı
- [x] Etiket **yılın altına** taşındı (`.issueLabel`, Geist Mono, künye hissi)
- [x] Motion **ayrıştırıldı**: zemin yumuşak spring (stiffness 60, damping 22),
      yıl SERT/kararlı fade (220ms, keskin easing, yaylanma yok)
- [x] `prefers-reduced-motion` → her ikisi de anlık (`useReducedMotion`)
- [x] Kırpma: sabit merkez (`object-position: center`) — blur+scrim sonrası
      kompozisyon zaten soyut, kare görselin merkezine güvenilmiyor
- [x] Doğrulama: type-check temiz · lint 0 hata · **292/292** · build başarılı
- [ ] ⚠ **Kapı:** Efendim gözle onaylamadan FAZ R1 başlamaz

**Ders (kalıcı, §0'a ek):** Bu turda tasarım tarifi elimde HAZIRDI ve yine de
tarife değil, kendi varsayılanıma göre ürettim. Efendim'in yazdığı metafor
("kitap kapağı", "lüks kumaş") bir süsleme değil, **kabul kriteriydi.**
Bir sonraki kartta önce tarifi maddelere bölüp her maddeyi tek tek işaretlemeliyim.

**FAZ R1 — Kalan yıllık kartlar (2-10), aynı sahneye eklenir**
> ⏸ Kart 2/3/4 + deck **commit edildi, GÖRSEL ONAY BEKLİYOR** (2026-07-20).
> Kart 5-10 henüz başlamadı — aşağıdaki "kalan" listesinden sürecek.
>
> **✅ 2026-07-21: KART 1-4 EFENDİM TARAFINDAN ONAYLANDI — görsel borç YOK.**
> Efendim: *"recap 1-4 kartları tamamen onaylandı, dün yaptık o işleri ve
> hatta o ekranlardan yola çıkarak recap planını güncellemiştik kalan
> ekranlarda da benzer prensipler olsun diye."*
>
> Yani Kart 1-4 yalnız "kod bitti" değil, **kabul edildi ve referans oldu**:
> aşağıdaki Kart 5-10 tarifleri o onaylanmış ekranlardan türetildi.
> Bağlayıcı prensipler: `docs/design/katmanlar/recap-journey-design.md` +
> hafıza `recap-kart-tasarim-prensipleri` (1:1 kutsal · ellipsis yasak ·
> dikey yazım yasak · `@container` değil `@media` · görsel+veri tek bütün).
>
> `src/components/recap/cards/`: `cover-card` · `manifesto-card` ·
> `top-artists-card` · `top-tracks-card`. **Kart 5-10 dosyası yok — sıradaki iş.**

**✅ Bu turda biten (commit bekliyor):**
- [x] Migration **0123** `recap_dominant_genre` — CANLIYA UYGULANDI.
      ⚠ Ölçmeden `recap_dominant_genre` var sanmıştım, YOKTU; ayrıca
      `recap_top_tracks` **image_url DÖNDÜRMÜYOR** (dönüşü: track_id, title,
      artist_name, play_count, total_ms, skip_count) — kapak `tracks.image_url`'den
      track_id ile ayrıca çekiliyor. İkisi de canlı ölçümle yakalandı.
- [x] `recap_runner`: `build_manifesto_payload` + `build_top_artists_payload`
      + `build_top_tracks_payload`; hepsi kart-bazlı anahtar yazıyor, veri
      yoksa anahtar HİÇ yazılmıyor (kısmi güncelleme eski değeri korur)
- [x] **Kart 2** `manifesto-card` — 4 dev satır, kutucuk yok, sayı %100 /
      birim %50 opaklık, şelale stagger (<200ms), hafif glass parlaması
- [x] **Kart 3** `top-artists-card` — dikey 5 sütun, sanatçı fotoğrafı zemin,
      `writing-mode: vertical-lr` devasa isim, yoğun scrim, hover'da sütun
      genişler/diğerleri daralır, ortadan dışa yelpaze açılışı
- [x] **Kart 4** `top-tracks-card` — yatay 5 satır (Kart 3'ten bilinçli
      ayrışma), albüm kapağı üstünde **blur(24px) saturate(1.4)** glass paneli
      → soyut renk patlaması; solda devasa başlık, sağda Geist Mono çalma
- [x] **`RecapDeck`** — sol/sağ tap-zone (yan ok butonu YOK, §5), üstte
      tıklanabilir story-bar segmentleri, klavye ← →, alt şerit ROSSO+sayaç.
      Yalnız verisi olan kart deck'e girer (boş kart basılmaz).
- [x] `lib/recap/read.ts` yeni payload alanlarını okuyor; sayfa deck'e bağlandı
- [x] Worker testleri **17/17** (yeni: manifesto dakikaya çevirir, veri yoksa
      anahtar yazmaz, top_tracks kapağı AYRICA çeker)
- [x] Canlı: cron 494 recap yazdı; SQL ile teyit → 494/494 kayıtta dört anahtar
      da dolu (2025: 24.162 dk · 1.263 şarkı · 493 sanatçı · "pop" · 5+5 görsel)
- [x] type-check temiz · lint 0 hata

- [x] Doğrulama tamam: type-check temiz · lint 0 hata · frontend **292/292** ·
      worker **520/520** · build başarılı → commit `f3e9aa9`

---

### 🔴 FAZ R1.1 — Efendim'in ikinci görsel incelemesi (2026-07-20) ✅ UYGULANDI

Efendim 9 ekran görüntüsüyle iki kusur + tam bir yerleşim tarifi verdi.

**(1) Scroll GERİ GELDİ — beşinci tur.** Dördüncü turda sahne `fixed` yapılmıştı
ama `left: 220px` **sabiti** vardı; sidebar dar pencerede daralınca/gizlenince
sahne yanlış yerden başlıyor, sağda ve altta yeşil zemin kalıyordu.
**Çözüm (Efendim talimatı):** *"sol sidebar'ın bu katmanda tamamen gizlendiği
ve ekranın tamamen sahneye kaldığı senaryo"* → sahne `inset: 0` ile TÜM
viewport'u kaplar (ofset YOK → hizalama hatası da yok), `z-index: 60` ile
sidebar'ın (40) üstüne çıkar, mount olunca `<body>`'ye `recap-stage-open`
sınıfı eklenir; sidebar + bottom-nav gizlenir, gövde kaydırması kilitlenir.
⚠ Kardeş seçici (`.stage ~ aside`) çalışmaz — sidebar sahnenin DOM ağacının
dışında; bu yüzden body sınıfı kullanıldı, unmount'ta temizleniyor.

**(2) 1:1 oran KUTSAL — `cover` her yerden söküldü.** Kart 3'te dikey şeritler
yüzleri kırpıyordu (Palaye Royale grubu, Mavi Gri üyeleri kayboluyordu),
Kart 4'te kapaklar tanınmıyordu. Efendim: *"kenarlardan tek bir piksel bile
kesmeden."*

| Kart | Efendim'in seçtiği çözüm | Uygulama |
|---|---|---|
| 1 | **Ambient Blur Mirror** | Ön planda `object-fit: contain` kare görsel (kesilmez); arkada aynı görselin `blur(32px) saturate(1.4)` kopyası zemin olur. Mobil 80cqw merkez → tablet 50cqw + tipografi sol alta biner → masaüstü görsel SAĞDA 35cqw, solda devasa boşlukta `12cqw` tipografi |
| 2 | **Manifesto (dikey merkez)** | Mobil/tablet dikey merkez korundu; masaüstünde **2×2 asimetrik grid**, sınır çizgisi yok, alt satır hafif içeri kaçık |
| 3 | **Split Multi-Frame** | `cover` → `contain`. Mobil: 5 yatay satır, solda kare pul + sağda ad/çalma. Masaüstü: dikey 5 sütun korundu ama görsel kare `contain`, altında dikey ad |
| 4 | **Katmanlı Glassmorphic Raf** | Mobil: kare pul + metin (kapak tanınır). Masaüstü: üst yarıda 5 kare kapak yan yana (kesilme sıfır), alt yarıda editorial liste — "ince şerit" sorunu çözüldü |

- [x] Doğrulama: type-check temiz · lint 0 hata · **292/292** · build başarılı
- Ufak düzenlemeler kaldı kart 1-4 için:
### 2. Ekran: Ana Özet (Alt-Üst Dengesi ve Doluluk Hissi)

Ekranda sadece 4 veri olması lüks bir boşluk (whitespace) kullanımıdır, ancak "havada asılı" veya "bitmemiş" görünmemesi gerekir. Masaüstündeki yukarı yapışma sorunu ve her iki cihazdaki boşluk hissini şu şekilde çözeceğiz:

*   **Masaüstü Alt-Üst Dengesi:** Grid kapsayıcısı tüm dikey viewport'u (`height: 100dvh`) kaplamadığı için yazılar yukarıda toplanmış. Kapsayıcıya `display: grid; align-content: center; height: 80dvh;` (alt/üst navbar boşlukları hariç) vererek bloğu tam ortaya kilitleyin.
*   **Doluluk Hissi (Separator Kullanımı):** Rosso tasarım sisteminde *"Hiçbir UI bileşeni yalnızca zemin rengi + metin olarak varolamaz... separator ile çerçevelenmiş olmalıdır"* kuralı vardır. 4 verinin arasına (masaüstünde yatay ve dikey, mobilde sadece yatay) incecik, `rgba(255,255,255,0.08)` renginde brutalist çizgiler (`border`) çekin. Bu, ekrana sahte veri eklemeden yapısal bir "mimari tablo" doluluğu katacaktır.

---

### 3. Ekran: Top 5 Artist (Masaüstü Denge)

Masaüstü versiyonunda 5 sütun harika duruyor ancak dikeyde yukarı itilmiş.

*   **Çözüm:** Kapsayıcı `div` elemanına `display: flex; align-items: center; height: 100dvh;` verin. Böylece 5 sanatçı bloğu, tıpkı birinci ekrandaki ağaç görseli gibi ekranın tam dikey merkezine oturacaktır.

---

### 4. Ekran: Top 5 Songs (Şarkı İsimleri ve Blur)

Bu ekranın hem veri temizliği hem de CSS kırılmaları açısından ufak bir mühendisliğe ihtiyacı var.

#### 1. Şarkı İsmi Kırpma (Regex Kuralı)
Şarkı isimlerindeki "feat.", "remix", "from the movie" gibi kalabalıkları temizleyip saf başlığı bırakmak için arayüze basmadan önce şu basit Regex/Split mantığını uygulayın:

```javascript
const cleanTitle = originalTitle.split(/[\(\[\-]/)[0].trim();

Bu kod; "Lose My Mind (feat...", "Six Days - Remix", "Cambaz - Saygı1" gibi isimleri anında ilk ayraçtan böler ve geriye sadece temiz "Lose My Mind", "Six Days", "Cambaz" bırakır.

2. "Nightcal / l" Kelime Kırılma Sorunu (CSS)
Tek bir kelimenin ortadan ikiye bölünmesi, CSS'te yanlış bir kelime kırma komutunun kaldığını gösterir.

Şarkı ismini taşıyan div veya span içindeki word-break: break-all; komutunu kesinlikle silin.

Bunun yerine: word-break: normal; overflow-wrap: break-word; hyphens: none; text-wrap: balance; kullanın.

Eğer metin sığmıyorsa küçülmesi için container-type: inline-size; kullanarak font boyutunu cqi birimiyle bağlayın veya standart font-size: clamp(1rem, 4vw, 2rem); ile esnetin. Kesinlikle text-overflow: ellipsis; (...) kullanmayın.

3. Masaüstü Arka Plan Blur (Glassmorphism)
Mobildeki o muazzam renk sızıntısının (back-tint) masaüstünde olmamasının sebebi, satırların arkasına blur panelinin eklenmemiş olmasıdır. Masaüstündeki her bir .song-row için şu Rosso Glassmorphism spec'ini ekleyin:
backdrop-filter: blur(24px) saturate(1.4);
background: color-mix(in srgb, var(--color-bg-elevated) 72%, transparent);
border-bottom: 1px solid rgba(255, 255, 255, 0.07);

Bu sayede masaüstündeki siyah boşluklar, tıpkı mobildeki gibi o şarkının kapak rengiyle hafifçe boyanacak ve premium hissi tamamlayacaktır.

4. Editorial Tipografi ve Sarma
Geniş masaüstü ekranlarında metni tek bir satıra uzatmak jenerik bir tablo (generic data table) hissi yaratır ve göz takibini zorlaştırır. Temizlenmiş şarkı isimlerinin iki veya üç satıra sarılarak solid bir tipografik blok oluşturması, yüksek prodüksiyonlu bir jenerik akışı (cinematic credit roll) veya premium bir dergi tasarımı (editorial layout) estetiği verir.

Succession veya The Big Short gibi keskin görsel dili olan yapımlardaki tipografi kullanımlarını düşünün; metin sağa doğru uzayıp gitmez, ekranda sert ve kararlı bir blok olarak durur. Şarkı kapağının hemen yanına bu bloğu oturttuğunuzda, o metin boşlukta yüzmez, ağır ve oturaklı bir kütleye (visual anchor) dönüşür.
.song-title {
  max-width: 15ch; /* İdeal okuma ve sarılma genişliği */
  line-height: 1.1;
  text-wrap: balance; /* Tipografik denge */
}

istediğim düzenlemeler bunlar jarvis kart 1-4 için ve bence bunlardan çıkarılacak her yıllık recap ve aylık recap ve journey ekranı için temel dersler var. 

- Şimdi gelelim kalan kartların nasıl olması ve yapılması gerektiğine.

### Kart 5: En Çok Keşfettiğin Ay ("The Discovery Archive")

**Konsept:** Bir müzik dergisinin o ayki "Yeni Yetenekler" indeksi gibi kurgulanmış, asimetrik ve tipografi odaklı bir editorial sayfa[cite: 4].

#### 1. Responsive Layout (Yerleşim)
Bu kartta elemanların havada asılı kalmasını engellemek için görünmez bir **Bento Grid** iskeleti kullanılmalıdır.
*   **Mobile:** Dikey akış (`flex-direction: column`). Ekranın üst yarısını devasa ay adı (`DECEMBER`) ve altındaki keşif sayısı (`220 NEW ARTISTS`) kaplar. Alt yarıda ise iki keşif karesi (Şarkı ve Sanatçı) birbiri üzerine hafifçe bindirilmiş (overlap) şekilde asimetrik durur.
*   **Tablet & Desktop:** Ekran tam ortadan ikiye bölünür (`grid-template-columns: 1fr 1fr; align-items: center; height: 100dvh;`). Sol tarafta tipografik manifesto sola yaslı dururken, sağ tarafta iki keşif hücresi birbiri ardına dizilir. Ortaya `rgba(255,255,255,0.08)` renginde dikey bir ayraç (separator) çekilerek iki alan birbirinden koparılıp "mimari bir çerçeveye" oturtulur.

#### 2. 1:1 Görsel Koruma ve Kırpılma Önlemi
*   Kart 3 ve 4'teki hataya düşmemek için "Top 1 Discovery Song" ve "Top 1 Discovery Artist" görselleri kesinlikle `aspect-ratio: 1 / 1` kilitli kalmalıdır. 
*   Görseller kutuyu doldurmak için esnetilmez, kendi çerçeveleri içinde net kareler olarak bırakılır (`object-fit: cover` sadece bu 1:1 kare konteynerin kendi içinde kullanılır).

#### 3. Tipografi ve Hata Önleme
*   **Uzun Ay İsimleri:** `SEPTEMBER` veya `NOVEMBER` gibi uzun aylar mobil ekrandan taşmasın diye `font-size: clamp(3rem, 15cqi, 8rem);` (container query) ile sınırlandırılmalı ve `word-break: normal; hyphens: none;` kilitleri açılmalıdır. Asla `ellipsis` (`...`) kullanılmaz.

---

### Kart 6: En Uzun Seri ("The Unbroken Chain")

**Konsept:** Duolingo ateşinden ilham alan, ancak Rosso'nun karanlık ve lüks dünyasına uyarlanmış tek odaklı (Hero) bir başarı manifestosu[cite: 4].

#### 1. Responsive Layout (Yerleşim)
Bu ekranın amacı "odaklanma"dır. Birden fazla grid hücresi yoktur. Tüm ekran tek bir merkezi `flex` konteyneridir (`justify-content: center; align-items: center;`). Hem mobilde hem masaüstünde içerik ekranın mutlak dikey ve yatay merkezindedir.

#### 2. Doku ve Efekt Yönetimi (Kirli Leke Kuralı)
*   **Mikro Noktalar:** Arka planda serinin günlerini temsil eden 122 nokta, CSS Grid veya bir SVG pattern ile homojen bir arka plan dokusu (texture) olarak döşenir. (Örn: `opacity: 0.1` değerinde `2px` çapında minik amber noktalar).
*   **Glow Efekti:** Sayının hemen arkasındaki kor ateş efekti için birden fazla blur katmanı üst üste bindirilmez (kirli leke yaratır)[cite: 4, 5]. Tek bir `div` elemanına `box-shadow: 0 0 120px 40px var(--amber-glow); opacity: 0.3;` verilerek devasa sayının tam merkezinin arkasına `absolute` olarak kilitlenir.

#### 3. Tipografi ve Hata Önleme
*   **Outline Font:** Devasa sayı (`122`) içi dolu beyaz bir metin değil, "outline" olmalıdır. Bunun için CSS'te `-webkit-text-stroke: 2px rgba(255,255,255,0.8); color: transparent;` tekniği kullanılır. Bu sayede arkadaki kor ışık patlaması sayının içinden geçer.
*   **Etiket Sıkışması:** Sayının hemen altındaki `OCT 12 — FEB 11` tarih etiketi, mobilde sayının altına çok yapışmasın diye `margin-top: clamp(2dvh, 4vh, 4dvh);` ile dikeyde esnek olarak ayrılır.

---

### Kart 7: En Yoğun Gün ("The Radar Scan")

**Konsept:** Önceki kartların getirdiği görsel yorgunluğu sıfırlayan, tamamen karanlık zemine (Dark Mode First) dayalı, yoğunlukla değil devasa boşluklarla (whitespace) konuşan bir "nefes alma" anı[cite: 4].

#### 1. Responsive Layout (Yerleşim)
Bu ekranın karakteri, boşlukların (dead space değil, whitespace) tasarıma hizmet etmesidir.
*   **Mobile:** Ekran dikeyde iki eşit parçaya bölünür (`grid-template-rows: 1fr 1fr;`). Üst kısımda devasa tarih ortalı durur. Alt kısımda 3 minimal şarkı hücresi dikey bir liste halinde alt alta, sola dayalı dizilir.
*   **Tablet & Desktop:** Üst kısımda tarih ekranın sağ tarafına asimetrik olarak yaslanır (`text-align: right`). Alt kısımda ise 3 şarkı pulu, yatay bir flex satırı halinde (`gap: 4vw`) yan yana sıralanır. Alt ve üst kısımlar arasında dikeyde devasa bir boşluk bırakılır.

#### 2. Minimalist Pullar (Stamp Sizing)
*   Buradaki albüm kapakları Kart 4'teki gibi büyük hero görseller değildir. Çok daha küçük, pul (stamp) boyutundadır: `width: clamp(40px, 6vw, 64px); aspect-ratio: 1/1; border-radius: 2px;`.
*   Bu minimallik, tepedeki devasa tarihin (Örn: `MARCH 15`) poster etkisini ezmemek için zorunludur.

#### 3. Tipografi ve Hata Önleme (Sarma Garantisi)
*   **Kesilme Yasağı:** Pulların yanındaki/altındaki şarkı isimleri için `overflow: hidden; text-overflow: ellipsis;` yasaktır. 
*   Bunun yerine, isimleri saran kapsayıcıya `max-width: 20ch; text-wrap: balance;` verilir. Böylece uzun bir isim varsa (`Cambaz - Saygı1` gibi regex ile temizlense dahi sığmıyorsa), temiz bir şekilde iki satıra sarılır ve editorial kütle hissini korur.

---

### Kart 8: Saat Dağılımı ("The Soundscape Horizon")

**Konsept:** Klasik ve sıkıcı saat kadranlarının veya bar grafiklerinin tamamen reddedildiği, zamanın bir "atmosfer" ve ışık kırılması (waveform) olarak sunulduğu tam ekran tipografik yerleşim[cite: 4].

#### 1. Responsive Layout (Yerleşim)
Bu kart klasik veri görselleştirme kurallarını yıkar, ekranı bir ufuk çizgisine çevirir.
*   **Mobile:** Ekranın tam dikey merkezinden geçen ince, brutalist bir beyaz/gri ufuk çizgisi (horizon) yerleştirilir. Çizginin üzerinde ve altında, sadece yoğun dinleme yapılan saatleri temsil eden dikey ışık sütunları yükselir. Ekranın sol üst köşesine devasa saat aralığı (`02:00 — 04:00`) `absolute` olarak yapıştırılır[cite: 4].
*   **Tablet & Desktop:** Ufuk çizgisi tüm genişliği (`100vw`) kaplar. Tipografik manifesto (saat ve atmosferik etiket) sol üstteki boşluğa devasa puntolarla (`clamp(4rem, 10vw, 8rem)`) otururken, ışık dalgaları ekranın sağ/orta hattında yoğunlaşır.

#### 2. Doku ve Efekt Yönetimi (Glassmorphism Dalgalar)
*   **Waveform (Işık Sütunları):** Sütunlar düz renkli çubuklar değil, arkasındaki zemin rengini büken `backdrop-filter: blur(12px) saturate(1.2);` ve `background: rgba(255,255,255,0.1);` değerlerine sahip glassmorphic panellerdir[cite: 4, 5]. 
*   **Zemin Rengi:** Arka plan, en çok dinleme yapılan o spesifik saat diliminin ruh halini (Örn: Gece için `Midnight Static`, sabah için `Frozen Mist`) yansıtan tek bir genre-palette gradyanı ile kaplanır[cite: 6].

#### 3. Tipografi ve Hata Önleme
*   **Yorum Yasağı:** "Sen bir gece kuşusun" gibi algoritmik yapay zeka cümleleri kesinlikle kullanılmaz[cite: 4]. Onun yerine sadece saatin ham verisi ve altına `Geist Mono` ile `MIDNIGHT REVERB` veya `DAWN BREAK` gibi atmosferik bir etiket yazılır[cite: 4].

---

### Kart 9: Yılın Özeti ("The Grid Matrix Poster" / Bento Brutalism)

**Konsept:** Yıllık recap'in final verilerini (Dakika, Zirve Gün, Keşif, Streak) form veya tablo gibi değil, lüks bir moda dergisi veya festival manifestosu gibi "kutu çizgisiz" sunan asimetrik grid tasarımı[cite: 4].

#### 1. Responsive Layout (Yerleşim)
Kart 2'nin (Ana Özet) aksine, bu kartta aralara separator (ayraç) veya kutu çizgisi çizilmez[cite: 4]. Tasarımın gücü tamamen cesur boşluk (bold whitespace) kullanımından gelir[cite: 4].
*   **Mobile:** 4 veri, dikeyde birbirini takip eden ve ekranın sağına/soluna zikzak çizen (text-align ile) bir akışa oturtulur. 
*   **Tablet & Desktop:** Ekran görünmez bir $2 \times 2$ grid'e (`grid-template-columns: 1fr 1fr; height: 100dvh;`) bölünür[cite: 4, 5]. Hücreler kendi içlerinde merkeze değil, grid'in dış köşelerine doğru itilir (Örn: sol üst hücre sola ve yukarı yaslı, sağ alt hücre sağa ve aşağı yaslı) ki ortadaki o devasa "whitespace" bir artı işareti gibi belirginleşsin.

#### 2. 100dvh ve Scroll Kilidi
*   Kartın en büyük riski verilerin ekrandan taşmasıdır. Tüm grid kapsayıcısı kesinlikle `height: 100dvh; overflow: hidden;` ile kilitlenmeli, alt/üst navigasyon bütçeleri (`--reserved-top/bottom`) hesaplanarak iç boşluklar (`padding`) verilmelidir[cite: 4, 5].

#### 3. Doku ve Efekt Yönetimi
*   Arka planda yılın en çok dinlenen 3-4 şarkısının renk paletinden harmanlanmış, birbirinin içine akan (gradient) çok yumuşak bir doku kullanılır[cite: 4]. Yazılar bu gradyanın üzerinde `Dark Mode First` kontrastını koruyacak şekilde saf beyaza yakın (off-white) tutulur[cite: 4].

---

### Kart 10: Paylaşım ("The Gallery Placard")

**Konsept:** Kullanıcıya bir istatistik değil, fiziksel bir sanat galerisinde sergilenen lüks bir eserin künye plaketini sunan kapanış sahnesi[cite: 4].

#### 1. Responsive Layout (Yerleşim)
*   **Mobile & Desktop:** Ekranın tam ortasında veya editoryal asimetriye uygun olarak hafif alt-sağda tek bir kutu (plaket) bulunur[cite: 4]. Kapsayıcı sahne `display: flex; align-items: center; justify-content: center; height: 100dvh;` ile plaketi boşlukta (veya odak noktasında) sabitler.

#### 2. Doku ve Efekt Yönetimi (Kanonik Glassmorphism)
*   **Plaket (The Placard):** Keskin köşeli (`border-radius: 2px` - brutalist esinti), yüksek doygunluğa sahip bir Rosso glass panelidir[cite: 4, 5]. 
    ```css
    backdrop-filter: blur(16px) saturate(1.4);
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    ```
*   **Zemin:** Arka plan, dominant tarzın renklerinden türetilmiş, yoğun blur uygulanmış (`blur(32px)`) mistik bir renk bulutudur[cite: 4].

#### 3. Tipografi ve Buton Yasağı
*   **Net Hiyerarşi:** Plaketin içinde sadece kullanıcının adı, `Rosso Annual Archive, Vol. 05` ve toplam dakika bilgisi `Archivo Black` ve `Geist Mono` hiyerarşisiyle jilet gibi basılır[cite: 4, 8].
*   **Kaba Buton Yasaktır:** Ekranın ortasında çirkin bir "Paylaş" veya Instagram butonu bulunmaz[cite: 4]. Bunun yerine, alt şeridin (`sticky bottom`) hemen üzerinde, `Geist Mono` ile küçük, zarif bir etiket (`border-radius: 2px`) yer alır: `TAP TO EXPORT CANVAS`[cite: 4]. *(Not: Canvas işlevi Faz R4'te kodlanacaktır, şu an görsel olarak konumlandırılacaktır[cite: 4]).*

- [ ] Kart 5-10 için gereken RPC'ler: streak, peak day, hourly pattern,
      discovery-by-month — **önce hangilerinin var olduğu ÖLÇÜLECEK**
      (bu turda iki kez uydurma RPC/alan tuzağına düşüldü)

**FAZ R2 — Aylık motor (parametrik ayrım)**
- [ ] Tek motor üstünde periyoda göre kart seti seçimi
- [ ] Aylık'a özel 5 kart (§"Aylık Recap İçin Seçilecek 5 Kart")

**FAZ R3 — Donmuş payload + worker tazeleme cron'u ✅ CANLIDA (2026-07-20)**
> Sıra öne alındı: Efendim `/recap` listesinin boş kalmasını gördü, kalıcı
> çözüm (canlı türetme değil) tercih edildi.
- [x] Migration **0122** — `recaps` tablosu (RLS: kullanıcı yalnız kendi kaydını
      okur, yazım service_role) + `recap_periods_with_data` (DISTINCT dönem
      listesi DB tarafında, project rules §1.65) + `list_recaps` + `get_recap_by_label`
- [x] ⚠ **Koruma (a)** `upsert_recap_partial` — payload `jsonb ||` ile
      BİRLEŞTİRİLİR, baştan kurulmaz. Eski `build_recap`'in `year_extras`'ı
      sessizce silmesi sınıfı **yapısal olarak** kapatıldı (silmek için açıkça
      null yazmak gerekir). FAZ R1'de yeni kart eklemek eskisini bozmayacak.
- [x] ⚠ **Koruma (b)** `audit_recap_coverage` nöbetçisi — beklenen/yazılan dönem
      sayısı tutmuyorsa cron `success` DEMEZ, `partial` der + eksik etiketleri
      `logger.error` ile yazar ("success ≠ doğru sonuç", project rules §1.5)
- [x] `worker/app/pipeline/recap_runner.py` + `app/cron/recap_refresh.py`
      (`run_type` CHECK'inde `recap_refresh` zaten kayıtlıydı — migration gerekmedi)
- [x] 12 test — ikisi doğrudan yukarıdaki iki korumayı kilitliyor
- [x] Frontend `lib/recap/read.ts` boş kabuktan çıktı → `listRecaps`,
      `getLatestMonthly/YearlyRecap`, `getRecapDetail` gerçek veriyi okuyor
- [x] **Canlı doğrulama:** cron 32 kullanıcı × 494 recap yazdı (0 hata);
      SQL ile teyit edildi (76 yıllık + 418 aylık, Efendim'de 2017→2026 tam)
- [x] Railway cron servisi kaydı — ✅ **2026-07-21'de kuruldu: `0 3 1 * `***
      (ayın 1'i 03:00 UTC). Denetimde bulundu ki servis vardı ama zamanlaması
      yoktu: yalnız deploy günlerinde tetikleniyordu (10/17/20 Temmuz), düzenli
      turu yoktu. Efendim aylık kararı verdi, sabitlendi.

**FAZ R4 (ERTELENDİ) — Export/paylaşım**
- Kart 10'daki canvas render + native share — ayrı onay turu

---

## 5. Yapılmayacaklar

- Journey'e dokunulmaz — Efendim: *"Journey ekranı güzel."*
- Algoritmik yorum cümlesi geri gelmez (kalıcı felsefe kararı)
- `/screenshots` skill'i kullanılmaz — Efendim: *"inanılmaz yavaş."*
Görsel doğrulama Efendim'in ekran görüntüleri + Lighthouse ile
- Ben tek başıma kart kompozisyonu tasarlamam — kurgu Efendim'in



Efendimin istek ve notları:

## Bence önce şunu yasaklayalım.

- ❌ Saat dağılımı
- ❌ Tür pasta grafiği
- ❌ Dakika grafiği
- ❌ En çok dinlenen gün grafiği
- ❌ Haftalık çizgi grafik

Bunların hepsi dashboard işi. recap ve jounrey tamamen özgün ve eşsiz olmalı. 



- **Scroll kesinlikle YASAK** (Yükseklik yönetimi karta bırakılamaz, her şey tek viewport'ta bitecek).
- **Algoritmik hikaye/yorum cümlesi YASAK** ("Harika bir yıl geçirdin" yok).
- **"Boş kutu içinde yalnız sayı" veya "Ham değişken isimleri" YASAK** (Editorial poster ruhu).



istediğim şey şu değil:

> "Sana hissettirelim."

Benim istediğim:

> **"Veriyi o kadar iyi sunalım ki hissi kullanıcı kendi çıkarsın."**

Bu çok farklı.

Ve bence daha doğru.

---

Mesela ben bunu istemem.

> "Bu yıl yalnızdın."

Hayır.

Bu AI uydurması gibi durur.

Ama bunu isterim.

> **122 gün üst üste aynı sanatçıyı dinledin.**

↓

Kullanıcı kendi yorumlasın.

---

Ya da

> "Bu yıl değiştin."

yerine

> **Ocak ayında %12 Rock dinlerken Kasım ayında %61 Indie dinliyordun.**

Bırak kullanıcı düşünsün.

---

Aslında design dokümanında da aynı karar var.

> **Algoritmik hikâye anlatıcılığı yok.**

Bu bence doğru karar.

---

## Ben olsam Recap'i tamamen şu mantıkla kurarım.

### Kart 1

**Görsel Metafor:** Minimalist ve Premium Bir "Kitap Kapağı" veya "Prestijli Dergi (Editorial Issue) Kapağı".

- **Fikir:** Bu kart bir veri kartı değil, bir *kapı*. Kullanıcıya bu yılın onun hayatında hacimli, yaşanmış ve bitmiş bir "cilt" (volume) olduğunu hissettirmeli.
- **Tasarım & Düzen:**
  - Ekranın tam ortasında veya asimetrik olarak sol kenara yaslanmış devasa, jilet gibi net bir `2025` (veya ilgili yıl) yazısı. Font kesinlikle `Archivo Black` (Poster ölçeğinde, cesur ve brutal).
  - Yıl sayısının hemen altında, çok küçük, sanki bir yayınevi veya dergi sayısının logosuymuş gibi duran `Geist Mono` fontuyla yazılmış bir etiket: `ROSSO // VOLUME 05` veya `ANNUAL ARCHIVE`.
- **Arka Plan (Background Artist):** Zaten elimizde olan vibe kartları kullanılır, ham ve çiğ bir şekilde arkaya basılmaz. Kapak görseli tam viewport’u kaplar ancak üzerine uygulanan **tek katmanlı progressive blur** ve yoğun bir **dark-mode scrim/gradient** sayesinde soyut, derin ve rengini görselden alan lüks bir kumaş veya doku hissiyatı verir.
- **Motion:** `AnimatePresence` ile sayfa reveal olduğunda, arka plan rengi yavaşça soft bir spring animasyonuyla açılırken, `2025` yazısı adeta kağıda basılıyormuş gibi sert ve kararlı bir opaklık geçişiyle (fade-in) ekrana oturur.

---

### Kart 2

Dakika

Şarkı

Sanatçı

Tür

**Görsel Metafor:** "The Manifesto Poster" / "The Festival Line-up" (Festival Afişi veya Bildiri Manifestosu).

- **Fikir:** Madem ki bu kart yılın en büyük 4 metriğini (Dakika, Şarkı sayısı, Sanatçı sayısı, Baskın Tür) tek ekranda topluyor; o zaman bunu Dashboard'daki gibi kutucuklara bölerek "form" gibi sunamayız. Bunu tek bir tipografik manifestoya, bir festival afişinin en üstündeki devasa isim sıralamasına dönüştürmeliyiz.
- **Tasarım & Düzen:**
  - Ekran yukarıdan aşağıya doğru akan, aralarında hiçbir çizgi veya border-radius kutusu olmayan, saf whitespace (boşluk) ile ayrılmış 4 dev satırdan oluşur.
  - Sayılar ve birimler devasa ve brutal bir kompozisyon oluşturur:
    Markdown
    ```
    29,367 MINS LOGGED.
    2,220 TRACKS PLAYED.
    810 ARTISTS DISCOVERED.
    ROCK DOMINANCE.

    ```
    (Not: Buradaki metinler algoritmik bir yorum içermez, sadece verinin ham adıdır.)
  - **Tipografi:** `Archivo Black` poster ölçeği. Satırlar ekrandan taşmayacak şekilde `clamp()` ve `cqw` birimleriyle dikeyde ve yatayda mükemmel şekilde hizalanır, asla scroll oluşturamaz.
- **Stil & Kontrast:** Yazıların arkasındaki görsel, bu 4 büyük verinin oluşturduğu kontrastı ezmemelidir. `Dark Mode First` felsefesine sadık kalınarak, arka planda sadece çok hafif `glassmorphism` parlama efektleri taşıyan, derin siyah ve füme tonlarında bir zemin yer alır. Sayıların opaklığı `%100` iken, yanlarındaki birim etiketleri (`MINS LOGGED`) `%50` opaklıkta kalarak hiyerarşi yaratır.
- **Motion:** Kart açıldığında, bu 4 satır yukarıdan aşağıya doğru birer şelale gibi, 200ms'i aşmayan çok hızlı bir stagger efektiyle sırayla ekrana düşer (`spring: { stiffness: 380, damping: 34 }`).

---

### Kart 3

Top 5 Artist

**Görsel Metafor:** "The Line-up Grid" / Premium Konser Posterleri Serisi

- **Fikir:** 5 sanatçıyı alt alta listelemek yerine, ekranı kaplayan asimetrik bir poster düzeni kuruyoruz. Sanatçıların fotoğrafları doğrudan tasarımın zeminini oluşturuyor.
- **Tasarım & Düzen:**
  - Ekran, dikeyde yan yana duran 5 ince sütuna (`flex-direction: row`) bölünür. Çerçeve, border veya shadow **kesinlikle yok**.
  - Her bir sütun, bir sanatçıyı temsil eder ve arka planında o sanatçının press-kit fotoğrafı (`object-fit: cover`) yer alır.
  - **Tipografik Hiyerarşi:** Sütunların içinde, en altta `sticky` şeridin hemen üzerinde sanatçıların isimleri dikey olarak (`writing-mode: vertical-lr`) `Archivo Black` fontuyla devasa boyutlarda yazar. İsimlerin hemen altında küçük bir `Geist Mono` etiketle toplam dinleme sayısı (`1,240 PLAYS`) yer alır.
  - **Kontrast Güvencesi:** Fotoğrafların üstündeki dikey metinlerin okunabilmesi için, her sütunun altına yoğun bir siyah scrim gradient yerleştirilir (`linear-gradient`).
- **Motion (Etkileşim):** Sayfa ilk açıldığında 5 sütun ekranın ortasından dışa doğru bir yelpaze gibi spring animasyonuyla açılır. Kullanıcı bir sütunun üzerine geldiğinde (hover veya mobilde tap), o sütun hafifçe genişlerken diğerleri daralır, böylece o sanatçının fotoğrafı daha çok görünür olur.

---

### Kart 4

Top 5 Songs 

**Görsel Metafor:** "The Vinyl Sleeves" / Raf Kağıdı Poster Tasarımı (Plak Kapağı Kompozisyonu)

- **Fikir:** Kart 3 ile aynı tasarım kararlarını (5 dikey/yatay bölünme, büyük görsel odağı ve net sayılar) koruyoruz, ancak bu kez yönü ve geometrik dokuyu değiştirerek "plak rafları" hissiyatı yaratıyoruz.
- **Tasarım & Düzen:**
  - Kart 3'teki dikey sütunlar yerine, bu kartı yatay 5 satıra (`flex-direction: column`) bölüyoruz. Yine ekranın tam viewport'unu kaplayacak şekilde çerçevesiz bir yerleşim.
  - Her satır bir şarkıyı temsil eder. Arka planda o şarkının ait olduğu albüm kapağı yer alır. Ancak burada **desen ve stil ayrışmasını** devreye sokuyoruz: Şarkı kartlarında arka plan görsellerinin üzerine daha yoğun bir `Glassmorphism` **paneli** oturtuyoruz. Görseller camın arkasında (yoğun `blur(24px)`) soyut birer renk patlamasına dönüşür.
  - **Tipografik Hiyerarşi:** Bu yatay satırların solunda devasa puntolarla şarkının adı (`Archivo Black`), sağında ise yine `Geist Mono` ile dinlenme sayısı yazar.
  - **Renk & Desen Ayrışması:** Şarkıların ait olduğu tarza göre belirlenen `genre-palettes` gradyanları, glassmorphic satırların zemin rengini (back-tint) hafifçe boyayarak Kart 3'teki çiğ fotoğraf odağından daha mistik ve grafiksel bir dokuya geçiş sağlar.
- **Motion (Etkileşim):** Kart açıldığında, bu 5 yatay satır yukarıdan aşağıya doğru bir stor perde gibi stagger efektiyle (200ms'in altında) birbirinin ardına düşerek tam viewport'u kaplar.

---

### Kart 5

En çok keşfettiğin ay. 

**Görsel Metafor:** "The Discovery Archive" / Kürasyon Kataloğu veya Dergi İndeksi

- **Fikir:** Keşif verisini klasik bir grafik yerine, bir müzik dergisinin o ayki "Yeni Yetenekler" veya "Bağımsız İndeks" kapağı gibi sunmak.
- **Tasarım & Düzen:**
  - **Sol Bölüm (Editorial Poster):** Ekranın sol yarısını tamamen kaplayan devasa bir ay ismi (Örn: `DECEMBER`) yazar. Font `Archivo Black` poster ölçeğindedir. Bu yazının hemen altında `Geist Mono` fontuyla brutali bir etiket bulunur: `220 NEW ARTISTS DISCOVERED`.
  - **Sağ Bölüm (Hero Discoveries):** Sağ yarımda üst üste binen, çerçevesiz ve keskin köşeli iki büyük asimetrik blok yer alır.
    - *Üst Blok (Top 1 Discovery Song):* Şarkının albüm kapağı arka planı oluşturur (`object-fit: cover`), üzerinde `Glassmorphism` paneliyle şarkının adı ve dinlenme sayısı yazar.
    - *Alt Blok (Top 1 Discovery Artist):* Sanatçının press-kit fotoğrafı yer alır, dikey veya yatay keskin bir tipografi ile sanatçının adı basılır.
- **Motion:** Kart reveal olduğunda, sol taraftaki devasa ay ismi spring animasyonuyla ekrana otururken, sağ taraftaki keşif blokları bir fotoğraf albümü slaytı gibi sağdan sola doğru kayarak yerleşir.

---

### Kart 6

En uzun seri. 

**Görsel Metafor:** "The Unbroken Chain" / Duolingo'dan İlham Alan Minimalist Kıvılcım ve Zaman Matrisi

- **Fikir:** Duolingo’nun o amansız, süreklilik hissi veren "seriyi bozmama" alevini/kıvılcımını alıp Rosso'nun lüks ve karanlık `Dark Mode First` estetiğine uyarlıyoruz.
- **Tasarım & Düzen:**
  - **Hero Eleman (The Streak Counter):** Ekranın tam ortasında, neredeyse tüm viewport'u kaplayan, içi boş (outline) devasa bir sayı: `122`. Sayının hemen arkasında, `progressive blur` ile oluşturulmuş, turuncu/kor ateş renginde soyut bir ışık patlaması (kıvılcım metaforu) yer alır, ancak bu patlama kirli bir leke gibi değil, tek katmanlı maskelenmiş bir parlama olarak durur.
  - **Alt Başlık (Zaman Aralığı):** Sayının hemen altında `Geist Mono` fontuyla sert, brutal bir etiket içinde serinin başladığı ve bittiği net tarih yazar: `OCT 12 — FEB 11 // UNBROKEN STREAK`.
  - **Doku:** Arka planda, serinin sürdüğü günleri sembolize eden çok küçük, mikro boyutta yan yana dizilmiş 122 adet parlayan nokta veya çizgi (`grid layout`) minimalist bir doku oluşturur.
- **Motion:** Kart açıldığında arkadaki 122 adet mikro nokta çok hızlı bir şekilde sırayla yanar (stagger) ve en son merkezdeki devasa `122` sayısı bir spring darbesiyle öne doğru fırlayarak parlar.

---

### Kart 7

En yoğun gün. 

**Görsel Metafor:** "The Radar Scan" / Dijital Günlük ve Yoğunluk İndeksi

- **Fikir:** En yoğun günü bir "Hero" kartı yapmaktansa, o günü zamansal bir kırılma anı olarak konumlandırıp, şarkı görsellerini içeriği domine etmeyecek şekilde (küçük plak pulları veya pullar gibi) tasarlamak.
- **Tasarım & Düzen:**
  - **Üst Bölüm (Dev Tarih):** Ekranın en üstünde, yan sınırları zorlayan büyüklükte bir tarih mührü yazar: `MARCH 15`. Altında daha küçük puntoyla o günün ham toplam verisi yer alır: `228 MINUTES LOGGED`.
  - **Alt Bölüm (Minimalist Top 3):** Ekranın alt yarısında yan yana veya alt alta dizilmiş 3 adet oldukça minimal, küçük, sert köşeli kare blok yer alır. Bu blokların içinde şarkıların albüm kapakları çok ufak birer ikon/pul gibi kullanılır, tasarıma baskın gelmez. Yanlarında sadece `Geist Mono` ile şarkı isimleri yazar.
  - **Stil:** Arka plan tamamen düz, derin bir siyah zemin (`Dark Mode First`). Odak tamamen tepeye basılan devasa tarihte ve onun yarattığı tipografik boşluktadır (whitespace). Görseller sadece o günün "kanıtı" niteliğinde minik detaylar olarak kalır.
- **Neden İş Yapar?** Kart 3 ve Kart 4'teki devasa görsel şöleninden sonra bu kartın tamamen karanlık, boşluklu ve minimal görselli bir yapıya bürünmesi, kullanıcının recap ritminde harika bir nefes alma ve odaklanma anı yaratır. Tam viewport kısıtlamasına dikeyde hiçbir yük bindirmez.

---

### Kart 8

Saat dağılımı. 

### "The Soundscape Horizon" (Güneş / Işık Çizgisi)

Veriyi zamana göre tekil sayı olarak değil, günün evrelerine yayılan bir "atmosfer" olarak sunan tam ekran tipografik yerleşim.

- **Görsel Konsept:** Ekranın tam ortasında yatay, ince, minimalist bir ışık çizgisi (Horizon). Bu çizgi günün 24 saatini temsil eder.
- **Veri Gösterimi:** Kullanıcının en çok dinleme yaptığı saat dilimleri, bu çizgi üzerinde yukarı ve aşağı doğru genişleyen dikey, yumuşak, `glassmorphism` efektli ışık sütunları veya dalgaları (`waveforms`) oluşturur.
- **Tipografik poster düzeni (Editorial):** Ekranın sol üstünde devasa (`clamp()` ile ölçeklenmiş) bir `Archivo Black` fontuyla en yoğun olunan zaman aralığı yazar: `02:00 — 04:00`
- **Alt Başlık (Geist Mono):** `MIDNIGHT REVERB` veya `DAWN BREAK` gibi sadece zaman diliminin atmosferik adını taşıyan sert köşeli minimal bir etiket.
- **Neden İş yapar?** Klasik bir "grafik" okumuyorsun; zemin rengi ve ortadaki ışık kırılması, o saatlerdeki müzik dinleme yoğunluğunu soyut bir poster gibi yüzüne çarpıyor.

---

### Kart 9

Yılın özeti.

### "The Grid Matrix Poster" (Bento Brutalism)

Dokümanda bahsedilen "Bento hücreleri" mantığını Journey'den ödünç alıp Story Recap'in çerçevesiz tam viewport dünyasına uyarlama. Ama kutu çizgisiz, sadece boşluklarla (Whitespace).

- **Layout & Görsel Düzen:** Çerçeve, border-radius veya shadow **kesinlikle yok**. Ekran 4 görünmez hayali kareye bölünür.
- **Veri Gösterimi:**
  - *Sol Üst Hücre:* `29,367` (Altında küçücük `MINUTES LOGGED` etiketi).
  - *Sağ Üst Hücre:* En çok dinlenen günün ham verisi: `MAR 15 / 228 MIN`.
  - *Sol Alt Hücre:* Keşif oranı: `220 NEW ARTISTS`.
  - *Sağ Alt Hücre:* Süreklilik: `122 DAYS STREAK`.
- **Stil & Renk:** Arka planda yılın en çok dinlenen 3-4 şarkısının renk paletinden türetilmiş, birbiri içine akan yumuşak bir `genre-palette` gradyanı olur. Yazılar bu gradyanın üzerinde `Dark Mode First` kurallarına uygun olarak yüksek kontrastlı durur.
- **Neden İş Yapar?** Bilgiler form veya tablo gibi hissettirmez; cesur boşluk kullanımı (`bold whitespace`) sayesinde lüks bir moda dergisinin iç sayfası veya bir festival afişi gibi görünür.

---

### Kart 10

Paylaşım.

**Görsel Metafor:** "The Gallery Placard" / Sanat Galerisi Künye Plaketi

- **Fikir:** Kullanıcı buraya geldiğinde bir "veri özeti" görmez. Bu kart, tüm Recap deneyiminin (o koca yılın) bir sanat galerisinde sergilenen bir esere dönüştüğünü ilan eden **fiziksel bir galeri künyesidir**.
- **Tasarım & Düzen:**
  - **Arka Plan:** Yıl boyunca dinlenen en dominant tarzın renklerinden türetilmiş, yoğun `blur(24px)` uygulanmış, kendi içinde yavaşça dalgalanan mistik bir `genre-palette` gradyanı.
  - **Hero Eleman (The Placard):** Ekranın tam ortasında (veya Editorial estetiğe uygun olarak asimetrik bir köşede), keskin köşeli (`border-radius: 2px`), neredeyse brutalist, yarı saydam ve yoğun doygunluğa sahip (`blur(16px) saturate(1.4)`) tek bir `Glassmorphism` **panel** (plaket) yüzer.
  - **Plaket İçeriği (Tipografi):** Sanat galerilerindeki tablo künyeleri gibi, jilet gibi net bir hiyerarşiyle sadece ham bilgiler yazar:
    Markdown
    ```
    UĞUR ACIELMA
    Rosso Annual Archive, Vol. 05
    2025 // 29,367 Minutes Captured.

    [ ARCHIVO BLACK / GEIST MONO ]

    ```
  - **Aşağı Kaydırma / Buton Yasağı:** Ekranın hiçbir yerinde "Paylaş" yazan bir buton **YOKTUR**. Bunun yerine, alt şeridin (`sticky bottom`) üzerinde, `.navZones` alanına dokunmayacak şekilde konumlandırılmış, neredeyse sert köşeli, minimalist bir etiket (`border-radius: 2px`) yer alır: `TAP TO EXPORT CANVAS` veya `HOLD TO SAVE POSTER`.

### Bu Kart Nasıl Paylaşılacak? (Sistem Nasıl Çalışıyor?)

Kullanıcı ekrandaki o minimalist galeri plaketine dokunduğu (veya basılı tuttuğu) an:

1. **Görsel Doğrulama Kapısı:** Arka planda, tarayıcının görünmeyen bir katmanında HTML elementlerini (`RecapStage`) pure görsele dönüştüren bir canvas render'ı tetiklenir (scroll olmadığı ve her şey tam viewport kilitli olduğu için kusursuz bir 9:16 dikey poster üretilir).
2. **Native Share API:** Mobil cihazlarda doğrudan telefonun kendi paylaşım arayüzü (`navigator.share`) açılır. Kullanıcı hiçbir logo veya çirkin buton görmeden, Rosso'nun o lüks afişini doğrudan Instagram Stories'e fırlatır.

### Neden İş Yapar?

Kullanıcı Instagram'da hikaye paylaştığında, arkadaşları bir "müzik istatistiği" değil, lüks bir tasarım stüdyosunun elinden çıkmış **dijital bir sanat posteri** görür. Rosso'nun sunum kalitesi farkı tam olarak burada mühürlenmiş olur.



Bunlar yıllık recapler içindi tabi.



### Aylık Recap İçin Seçilecek 5 Kart (The Monthly Issue)

#### 1. Kart: Ay Kapağı (The Chapter Entry)

- **Yıllıktan Farkı:** Yıllık karttaki devasa `2025` yerine, o ayın adı poster ölçeğinde ekrana oturur: `JANUARY` veya `AUGUST`.
- **Tasarımsal Değişiklik:** `Geist Mono` etiket kısmı `ANNUAL ARCHIVE` yerine o ayın ait olduğu dönemi belirtir: `ROSSO // ISSUE 01 // 2026`. Arka plan, sadece o ayın en çok dinlenen şarkısının albüm kapağından gelen `genre-palette` renk patlamasıyla beslenir, böylece her ayın kapağı kendine has bir renge bürünür.

#### 2. Kart: Top 5 Artist (The Monthly Line-up)

- **Yıllıktan Farkı:** Yapısal olarak dikey 5 sütundan oluşan "Konser Posteri" metaforu birebir korunur.
- **Tasarımsal Değişiklik:** Aylık veride dinleme sayıları (`plays`) yıllığa göre daha düşük olacağından, sayısal hiyerarşiyi patlatmak yerine `14 PLAYS` gibi ham veriyi daha sakin, dikey `writing-mode` metninin yanına entegre bir biçimde sunarız. Odak tamamen o ay hayatına giren 5 fotoğrafın asimetrik kesişimindedir.

#### 3. Kart: Top 5 Songs (The Monthly Playlist)

- **Yıllıktan Farkı:** Yatay 5 satırdan oluşan "Plak Rafı" metaforu korunur.
- **Tasarımsal Değişiklik:** Aylık periyotta şarkı rotasyonu çok hızlı değiştiği için bu kart ayın gerçek "soundtrack"idir. `Glassmorphism` panellerin arkasındaki yoğun blur (`blur(24px)`), o ayın ruh halini (mood) yansıtan renk geçişini (back-tint) çok daha baskın hale getirir.

#### 4. Kart: Saat Dağılımı (The Soundscape Horizon)

- **Yıllıktan Farkı:** Aylık recap'te kesinlikle olması gereken bir karttır çünkü kullanıcının o ayki yaşam ritmini (Örn: Sınav dönemi gece dinlemeleri veya yaz tatili sabah dinlemeleri) en iyi gösteren şey **günün evreleridir**.
- **Tasarımsal Değişiklik:** Ortadaki ince minimalist ışık çizgisinin (Horizon) üzerindeki dikey `glassmorphism` sütunları/dalgaları, yıllık kurgudaki kadar homojen ve yayvan olmaz; tam tersine o ayın spesifik alışkanlığına göre çok daha sivri ve dar kırılmalar (Örn: Sadece `23:00 — 01:00` arasında devasa bir tepe noktası) gösterir.

#### 5. Kart: Ayın Özeti & Paylaşım (The Mini Matrix)

- **Yıllıktan Farkı:** Yıllıktaki Kart 9 (Bento Matrix) ve Kart 10 (Paylaşım) aylık kurguda **tek bir kartta birleşir**. Hem bir kapanış afişidir hem de kullanıcının tek tıkla o ayı özetleyip paylaşabileceği sahnedir.
- **Tasarımsal Değişiklik:** Görünmez 4 hayali kare (Whitespace) bu kez aya özel ham verilerle beslenir:
  - *Sol Üst:* `2,420 MINS` (Ayın toplam dakikası)
  - *Sağ Üst:* `41 NEW DISCOVERIES` (O ay ilk kez dinlenen şarkı/sanatçı sayısı)
  - *Sol Alt:* `Zirve Gün` (Örn: `JAN 15 / 110 MIN`)
  - *Sağ Alt:* En baskın tür (`INDIE DOMINANCE`)

### Aylık Kurguda Elenen Kartlar ve Nedeni

- ❌ **Dakika/Şarkı/Sanatçı/Tür Manifestosu (Yıllık Kart 2):** Aylık özet için çok fazla yer kaplıyor ve zaten 5. kartta (Mini Matrix) bu verileri minimalist sunuyoruz.
- ❌ **En Çok Keşfettiğin Ay (Yıllık Kart 5):** Dönem zaten bir ay olduğu için mantıksal olarak imkansız.
- ❌ **En Uzun Seri / Streak (Yıllık Kart 6):** 30 günlük bir periyotta streak hissi (Duolingo alevi metaforu) tam potansiyeline ulaşamaz, yıllıkta kalması değerini artırır.
- ❌ **En Yoğun Gün (Yıllık Kart 7):** Aylık Mini Matrix'in sağ alt hücresine ham veri olarak gömüldüğü için ayrı bir kart olarak sunulup ritmi yavaşlatmasına gerek yoktur.

### Özet Mimari Sözleşme

Aylık recap'ler **hızlı, vurucu ve renklere/görsellere (mood) dayalı 5 kartlık** bir akıştır. Yıllık recap ise **sayısal manifestoların ve streak'lerin kırıldığı 10 kartlık dev bir arşiv albümüdür**. İkisinin de ortak noktası: **Sıfır scroll, sıfır yapay zeka cümlesi, maksimum sunum kalitesi.**

---

## Ama fark nerede olacak?

**Veride değil.**

Spotify ile aynı verileri gösterebilirsin.

Fark

- sunumda,
- tipografide,
- geçişlerde,
- görsel kompozisyonda,
- hangi veriyi seçtiğinde olur.

---

Mesela Spotify'ın yaptığı hata şu.

Her kart aynı sistem.

Sayı.

↓

Açıklama.

↓

Arkaplan.

Bitti.

---

Rosso'da her kartın **tek bir fikri** olmalı.

Örneğin:

- Top Artist = konser posteri
- Top Songs = plak rafı
- Top Genres = editorial infografik
- Listening Hours = 24 saatlik saat çemberi
- Discovery = takvim
- Top Day = dev tarih

Yani **her veri kendi görsel dilini bulmalı.**

---

Bence asıl fark burada yaratılır.

**Yorumda değil.**

**Sunum kalitesinde.**

Bence bu, Rosso'nun şu ana kadarki tasarım vizyonuyla da daha uyumlu.

