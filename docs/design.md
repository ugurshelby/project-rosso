# PROJECT ROSSO — DESIGN SYSTEM (design.md)

> **AGENT DIRECTIVE:** Bu doküman, Project Rosso'nun UI/UX tasarımı ve frontend
> mimarisi için **tek ve nihai otoritedir** (single source of truth). Tüm layout,
> styling (Tailwind CSS), etkileşim, motion ve routing kararları bu dosyaya
> harfiyen uymak zorundadır. Bu dosya, eski `design-rules.md` ve
> `rosso-design-system.md` dosyalarının birleştirilmiş ve çelişkileri giderilmiş
> halidir; o iki dosya artık geçersizdir (deprecated).
>
> **Konsept tek cümlede:** Rosso, bir üst düzey Hi-Fi donanımı / veri laboratuvarı
> ciddiyetinde hissettiren, ama özünde bir **müzik platformu** (Spotify / Apple
> Music ergonomisi) olduğunu her ekranda belli eden, koyu ve premium bir arayüzdür.
> Hedef: ilk 50 ms'de "lüks" algısı (Halo Etkisi), sıfıra yakın bilişsel yük ve
> erişilebilir, tutarlı bir dil. **Generic "AI slop" arayüzlerden kesinlikle kaçın.**

---

## 0. ÇELİŞKİ ÇÖZÜMÜ & ÖNCELİK SIRASI

Bu doküman içindeki kurallar arasında bir gerilim hissedersen, aşağıdaki ilkeler
nihai hakemdir. Bunlar projenin "ruhu"dur; tek tek kurallar bunlara hizmet eder:

1. **Netlik > süsleme.** Bir efekt bilgiyi netleştirmiyorsa, kaldırılır.
2. **Tutarlılık > tekil yaratıcılık.** Aynı işi yapan iki bileşen aynı görünür.
3. **Erişilebilirlik pazarlık konusu değildir** (Bölüm 7). Hiçbir estetik karar
   kontrast/dokunmatik hedef minimumlarını ihlal edemez.
4. **8pt ritim her zaman geçerlidir** (Bölüm 4). "Asimetri" ve "organik akış",
   8pt iskeletinden sapmak değil; o ritim *içinde* kompozisyon kurmaktır.

> Önemli ayrım: Eski dokümanlardaki **"Anti-Grid / organik akış"** ifadesi,
> 8pt grid'i terk etmek anlamına **gelmez**. Görünmez **boşluk ritmi** her zaman
> 8pt'dir; "anti-grid" yalnızca *kompozisyonun* tekdüze, eşit kartlı tablolardan
> kaçınıp asimetrik Bento düzenleri kullanması demektir. (Bkz. Bölüm 4.)

---

## 1. VIBE & KONSEPT: MODERN ENDÜSTRİYEL SOFİSTİKE + MÜZİK RUHU

Rosso iki kişiliği aynı anda taşır ve bunları çatıştırmaz:

*   **Veri laboratuvarı / Hi-Fi tarafı:** Otoriter, sakin, koyu. Sayılar ve
    metrikler tabular (monospace) ve net. Yüzeyler ağır ve fiziksel.
*   **Müzik platformu tarafı:** Kapak görselleri (cover art) merkezde, track
    satırları tanıdık (Spotify/Apple Music ergonomisi), kaynak platformlar
    (Spotify/YT Music/Apple Music) görsel olarak hep belli.

İki ilke bu kişilikleri birleştirir:

*   **Bilişsel Akıcılık (Cognitive Fluency):** Lüks, sıkıştırmayla değil, stratejik
    negatif boşlukla elde edilir. Kalabalık menülerden kaçın. **Ama** bu, "her ekran
    bomboş" demek değildir — bkz. Bölüm 4'teki **iki yoğunluk modu** (Canvas vs Index).
*   **Tactile Maximalism (Dokunsal Yüzeyler):** Etkileşimli elemanlar hafif fiziksel
    derinliğe sahiptir. Butonlar basıldığında gerçekten "basılıyormuş" hisseder
    (skeuomorfik press). "Liquid Glass" yüzeyler, arkadaki koyu rengi hafifçe kıran,
    çok ince beyaz/gümüş iç kenarlıklı (inner border) yarı-şeffaf katmanlardır.

---

## 2. RENK SİSTEMİ (Dark-First) & DESIGN TOKENS

Rosso **dark-first**tir. Aydınlık mod ikincildir ve **asla** koyu modun invert'i
değildir (Bölüm 7'ye bakın). Saf siyah (`#000000`) yasaktır; halation (göz
yorgunluğu) yaratır ve ucuz görünür. Onun yerine çok koyu, hafif sıcak kömür
(charcoal) kullanılır.

### 2.1 60-30-10 Dağılımı
*   **%60 — Nötr zemin:** `--bg-base` ve yüzey tonları.
*   **%30 — İkincil / grafit:** Kartlar, kenarlıklar, ikincil metin (marka nötralleri).
*   **%10 — Accent (Rosso Garnet):** Birincil aksiyon, aktif durum, vurgular.
    Asla bu orandan fazla kullanma; aksi halde "premium" hissi kaybolur.

### 2.2 Canonical Tokens (CSS Variables)
Tüm renkler CSS değişkeni olarak tanımlanır; bileşenlerde hardcoded hex **yasak**.
Aşağıdaki değerler kanonik başlangıç paletidir (tema dosyasında ayarlanabilir,
ama hiyerarşi/oranlar korunur):

```css
:root {
  /* Zemin & yüzeyler — dark-first */
  --bg-base:        #0A0A0B;  /* sayfa zemini, saf siyah DEĞİL */
  --bg-sunken:      #060607;  /* en alt katman (track list zebra vb.) */
  --surface-1:      #141416;  /* kartlar */
  --surface-2:      #1C1C20;  /* yükseltilmiş kart / popover */
  --glass-fill:     rgba(255,255,255,0.04);  /* Liquid Glass dolgu */
  --glass-border:   rgba(255,255,255,0.08);  /* iç kenarlık (hairline) */

  /* Metin — kırık beyaz, saf beyaz DEĞİL */
  --text-primary:   #F4F4F5;
  --text-secondary: #A1A1AA;
  --text-tertiary:  #71717A;  /* hiyerarşi için ton düşür, grileştirme değil */

  /* Marka: Rosso Garnet (10% accent) — molten/garnet, alarm kırmızısı değil */
  --rosso-700:      #9A2823;
  --rosso-600:      #B8302A;
  --rosso-500:      #D23B2E;  /* birincil accent */
  --rosso-400:      #E25A4D;  /* hover / vurgu */
  --rosso-glow:     rgba(210,59,46,0.35);  /* box-shadow glow */

  /* Enerji / canlı glow: amber (VU-meter / Hi-Fi sıcaklığı) */
  --amber-glow:     #F5A524;
  --amber-glow-soft:rgba(245,165,36,0.30);
  --info-glow:      #3B82F6;  /* data-viz mavi vurgu */

  /* Semantik durumlar — accent kırmızısından AYRI tutulur (Bölüm 7) */
  --success:        #22C55E;
  --warning:        #F5A524;
  --error:          #FF6B57;  /* kasıtlı turuncu-kırmızı: garnet ile karışmaz */

  /* Yarıçap & gölge ölçeği */
  --radius-sm:      8px;
  --radius-md:      12px;
  --radius-lg:      16px;
  --radius-xl:      24px;
  --shadow-card:    0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px rgba(0,0,0,0.45);
  --shadow-glow:    0 0 0 1px var(--glass-border), 0 0 24px var(--rosso-glow);
}
```

### 2.3 Platform Kaynak Renkleri (Source Colors)
Rosso bir müzik platformu olduğunu **kaynak rozetleriyle** belli eder. Her
platformun kendi marka rengi YALNIZCA küçük rozet/çip/ikon olarak kullanılır —
asla geniş UI yüzeyinde değil (yoksa Rosso garnet'i ile çakışır):

```css
--src-spotify:     #1DB954;
--src-ytmusic:     #FF0000;
--src-applemusic:  #FA2D48;  /* genelde pembe-kırmızı gradient ile */
```

> **Kural:** Apple Music ve YT Music kırmızıları, Rosso'nun garnet accent'iyle
> aynı anda geniş alanda **kullanılmaz**. Onlar yalnızca ~16–20px logolu rozetlerde
> yaşar (bkz. Bölüm 6.4 — Source Attribution). Rosso garnet'i (`--rosso-500`)
> kasıtlı olarak daha koyu/molten seçilmiştir ki bu rozetlerden ayrışsın.

### 2.4 Glow & Derinlik
Parlaklık efektleri saf renk değil, yumuşak `box-shadow` + `backdrop-blur` ile
verilir. Glow yalnızca **anlamlı** durumlarda: aktif aksiyon, işlenmekte olan
bileşen (Bölüm 5 — shimmer), veya data-viz vurgusu. Kalıcı/amaçsız glow yasaktır.

---

## 3. TİPOGRAFİ — GEIST + GEIST MONO

Tipografi Next.js'in varsayılanı **Geist** etrafında kurulur. Sayısal/teknik veri
için **Geist Mono** kullanılır — bu, "veri laboratuvarı" kimliğinin temel taşıdır.

*   **Geist Sans:** Tüm UI metni, başlıklar, body, butonlar.
*   **Geist Mono + `font-variant-numeric: tabular-nums`:** ISRC kodları, timestamp'ler,
    süreler (`3:42`), sayaçlar, play count, dosya boyutları. Tablo/liste içindeki
    tüm sayılar hizalı (tabular) olmalı ki zıplama olmasın — müzik platformu
    track süreleri için zorunlu.
*   **Satır uzunluğu:** Paragraf genişliği okunabilirlik için **maksimum 75 karakter**
    (`max-w-[65ch]`–`75ch`).
*   **Satır yüksekliği (line-height):** Font boyutuyla ters orantılı. Küçük/gövde
    metin **1.5–1.6**, büyük sayfa başlıkları **1.1–1.2**.
*   **Hiyerarşi:** Geleneksel grileştirme yerine, ikincil metin ve ikonların
    kontrastını arka planla **aynı hue'yu koruyarak** düşür (`--text-secondary`,
    `--text-tertiary`).
*   **Buton tipografisi:** Buton etiketleri body stilini **kopyalamaz**; optik
    olarak tam merkeze oturtulmuş, amaca yönelik, kilitli line-height'lı özel stil
    kullanır (genelde `font-medium`, hafif sıkı letter-spacing).

### Tip Ölçeği (öneri, 8pt'e oturur)
| Rol | Boyut / LH | Not |
|---|---|---|
| Display | 40–48 / 1.1 | Hero, landing |
| H1 (page) | 32 / 1.15 | Sayfa başlığı |
| H2 (section) | 24 / 1.2 | Bento bölüm başlığı |
| H3 (card) | 18 / 1.3 | Kart başlığı |
| Body | 16 / 1.5 | Varsayılan |
| Small | 14 / 1.5 | İkincil |
| Caption/Mono | 12–13 / 1.4 | Metadata, ISRC, timestamp |

---

## 4. BOŞLUK & LAYOUT — 8PT İSKELET + ASİMETRİK BENTO

### 4.1 8-Nokta Grid (görünmez iskelet — her zaman geçerli)
*   Tüm padding, margin, yükseklik, genişlik **8'in katı** olmalıdır (8, 16, 24, 32…).
*   Yalnızca ikon-arası mesafe / ince metin boşlukları gibi mikro ayarlar için
    **4pt yarı-adım** kullanılabilir.
*   CSS'te `box-sizing: border-box` **kesin** kuraldır (Tailwind default; override etme).
*   **Mobil container padding: 16px** (varsayılan), küçük tablette 24px. *Eski
    dokümandaki "20px" 8pt grid'i bozduğu için kullanılmaz.*

### 4.2 Asimetrik Bento Grid 2.0 (kompozisyon)
Özet kartları ve veri görselleştirmeleri için Japon bento kutularından ilham alan,
**farklı boyutlu** kartlardan oluşan asimetrik düzen kullanılır — ama tüm kartlar
8pt ritmine ve boşluklara oturur (bu yüzden "anti-grid" ile 8pt çelişmez):

*   Kartlar arası `gap: 16–24px`.
*   `border-radius: 12–24px` (kartlar arası tutarlı; bir ekranda tek bir radius ailesi).
*   Sütun sayısı masaüstünde **maksimum 4–5** (karmaşayı önler).
*   Farklı boyutlar 8pt span'lerle kurulur (örn. CSS grid `grid-template-columns`
    + `col-span`), keyfi piksellerle değil.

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

---

## 5. YÜZEYLER, ELEVATION & LIQUID GLASS

Derinlik, gerçek fiziksel katmanlar gibi kurgulanır:

*   **Liquid Glass spec:** yarı-şeffaf dolgu (`--glass-fill`) + `backdrop-blur`
    (12–20px) + çok ince iç kenarlık (`--glass-border`, 1px) + yumuşak gölge.
    Bu, içi boş "ghost" yüzey **değildir** — her zaman bir dolgusu ve kenarı vardır.
*   **Elevation merdiveni:** `--bg-base` → `--surface-1` (kart) → `--surface-2`
    (popover/modal) → glass (overlay). Yükseldikçe blur ve gölge artar.
*   **Skeuomorfik press:** Tıklanabilir yüzeyler basıldığında hafif `scale(0.98)`
    + iç gölge ile "basıldı" hisseder (Bölüm 8 — motion).
*   **Saf siyah / saf beyaz yok:** zeminde charcoal, metinde off-white.

---

## 6. BİLEŞENLER

### 6.1 Buton Hiyerarşisi (Ghost Button kuralı net çözüldü)
Eski "Hayalet Buton Yasağı" ile "Liquid Glass" çelişkisi şöyle çözülür: yasak olan,
**dolgusuz** (yalnız outline) butonun **birincil/ikincil** aksiyon olarak
kullanılmasıdır. Liquid Glass yüzeyler ghost buton değildir (dolgusu vardır).

| Seviye | Görünüm | Kullanım |
|---|---|---|
| **Primary** | Dolu `--rosso-500`, hafif glow, skeuomorfik press | Sayfadaki ana aksiyon (tek olmalı) |
| **Secondary** | Liquid Glass (dolgulu cam + iç kenarlık) | İkincil aksiyonlar |
| **Tertiary / text** | Yalnız metin, dolgu yok | SADECE düşük öncelikli inline aksiyon (toast içindeki "Vazgeç" vb.) |

*   Outline-only "ghost" stili **birincil dönüşüm butonlarında asla** kullanılmaz.
*   Tüm butonlar min. 44×44px dokunmatik hedef (Bölüm 7).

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

### 6.4 Source Attribution (Kaynak Rozeti) — çift amaçlı kural
Her track/event/istatistik, verinin hangi platformdan (Spotify/YT Music/Apple Music)
geldiğini küçük logolu bir **rozetle** gösterir. Bu hem "müzik platformu" kimliğini
güçlendirir hem de Bölüm 9'daki AI **Source Attribution** kuralını karşılar:
AI tarafından üretilmiş/eşleştirilmiş veriler de küçük bir "AI" ikon/etiketiyle
işaretlenir (örn. ISRC eşleşmesi düşük güvenlikliyse).

---

## 7. ERİŞİLEBİLİRLİK (Accessibility-First — pazarlık konusu değil)

*   **Dokunmatik hedef:** Tüm interaktif öğeler **minimum 44×44px** hit alanına
    sahip (görsel daha küçük olabilir ama padding ile 44'e tamamlanır). Aralarında
    en az **8pt** güvenli boşluk; mümkünse merkezleri arası ≥60pt. *(Eski iOS 44 /
    Android 48 ikiliği tek 44px minimuma indirgendi; 48px "konforlu" hedef olarak önerilir.)*
*   **Renk kontrastı:** WCAG 2.1 — gövde metni ≥ **4.5:1**, büyük metin ≥ **3:1**.
    Mümkünse APCA: büyük UI etiketi Lc ~60, gövde ~75, ince/küçük metin ~90.
    Off-white/charcoal paleti bunu karşılar; `--text-tertiary`'yi küçük metinde kullanma.
*   **Sadece renge güvenme:** başarı/hata/uyarı durumları renk + **ikon + metin**.
    Bu yüzden `--error` (turuncu-kırmızı), `--rosso` accent'inden bilinçli ayrıldı.
*   **Focus state:** klavye focus'u her zaman görünür (2px `--rosso-400` halka +
    offset). Outline'ı asla `none` yapma.
*   **Dark mode kuralı:** Aydınlık modu invert ETME. Saf siyah üzerine aşırı doygun
    parlak beyaz koyma (halation); yumuşak gri / off-white / doygunluğu düşük tonlar kullan.

---

## 8. MOTION & ETKİLEŞİM

Animasyon süsleme değil, **bağlam** içindir (Motion Narrative). Hız, easing ve
gölge derinlikleri tasarımın kimliğidir — optimize ederken feda edilmez.

*   **Skeuomorfik press:** tıklamada `scale(0.98)` + iç gölge, ~120ms, `ease-out`.
*   **Shimmer / işlem belirteci:** AI veya veri işleme (ZIP, export, ISRC eşleştirme)
    aktifken **o bileşenin etrafında** Apple Intelligence tarzı hafif renkli parlama
    döner. İşlem bitince **kesinlikle durur** — kalıcı animasyon kullanıcı güvenini zedeler.
*   **Equalizer / müzik mikro-motion:** yalnızca "şu an çalıyor/aktif" durumunu
    anlatır; idle'da statiktir.
*   **Peak-End (zirve-son) mikro-etkileşimleri:** bir task/ZIP işlemi bittiğinde
    tatmin edici, kısa bir kutlama anı (Bölüm 10 — Özet Kartı ile birlikte).
*   **Performans bütçesi:** animasyon/3D (Liquid Glass, mikro etkileşim) yalnız
    **amaçlı geri bildirim** için. `transform`/`opacity` üzerinden çalış (GPU);
    layout-trigger animasyonlardan kaçın. Sayfa performansı tasarımın çekirdek
    parçasıdır — yavaşlatan, anlamsız animasyon yok. `prefers-reduced-motion`'a saygı göster.

---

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

## 10. FORGIVING UI, STATE & GRACEFUL FALLBACKS

Rosso'nun arayüzü cezalandırıcı değil, affedici ve destekleyicidir:

*   **Summary Card kuralı:** Veri işleme bitince kullanıcı asla boş forma dönmez;
    Bento yapısında, ne kadar verinin başarıyla işlendiğini gösteren şık bir
    **Özet Kartı** sunulur (Peak-End).
*   **5 Saniyelik Undo standardı:** Yıkıcı işlemler (proje/veri silme) anında DB'ye
    işlenmez; kullanıcıya **5 sn'lik Undo** (toast veya inline action) verilir.
    Bu, agentic arayüzlerin güven prensibidir.
*   **Boş / yükleniyor / hata durumları:** her liste ve kartın tanımlı empty, skeleton
    (nötr shimmer) ve error state'i olur. Hiçbir ekran "ham boşluk" göstermez.
*   **Graceful 404:** Yanlış URL'de ham 404 yerine, projenin koyu/premium/Liquid Glass
    stiline uygun, kullanıcıyı Dashboard veya Settings'e yönlendiren özel
    `not-found.tsx` zorunludur.

---

## 11. FRONTEND MİMARİSİ & KODLAMA STANDARTLARI

*   **Stack:** React + Next.js **App Router**, Tailwind CSS, **shadcn/ui** standarttır.
*   **Server/Client ayrımı:** Realtime dinlemeler (Supabase `processed_events`,
    progress UI) ve etkileşimli bileşenler `"use client"`; geri kalan mümkün olduğunca
    Server Component.
*   **Routing:** `/settings/export`, `/settings/platforms` gibi rotalar App Router
    klasör yapısına (`page.tsx`) birebir uygun. Her dal için `loading.tsx` /
    `error.tsx` / `not-found.tsx` düşünülür.
*   **Renk = yalnız CSS değişkeni.** Bileşende hardcoded hex yasak; Bölüm 2 token'ları
    kullanılır.
*   **Component fluidity:** `design-components/`'tan React'e aktarımda sabit
    `width`/`height` dayatmaları kaldırılır, Tailwind responsive esnekliği kullanılır.
    **Ama** animasyon hızları, easing eğrileri ve gölge (blur/radius) derinlikleri
    **birebir korunur** — bunlar tasarımın kimliğidir.
*   **Asla "AI slop" / template hissi veren generic UI üretme.** Her ekran bu
    dokümanın token'larına, ritmine ve iki kişiliğine (Hi-Fi + müzik) sadık kalır.

---

### Hızlı Kontrol Listesi (PR'dan önce)
- [ ] Tüm boşluklar 8pt (mikro için 4pt)? `box-sizing: border-box`?
- [ ] Renkler token'dan mı? Saf siyah/beyaz yok mu?
- [ ] Kontrast ve 44px dokunmatik hedef sağlandı mı? Focus görünür mü?
- [ ] Durum bilgisi renk + ikon + metin mi?
- [ ] Bu ekran Canvas mı Index mi — yoğunluk doğru mu?
- [ ] Primary buton tek mi? Ghost buton birincil aksiyonda kullanılmamış mı?
- [ ] Track/data'da kaynak rozeti + tabular-nums var mı?
- [ ] İşlem bitince shimmer durdu mu? Yıkıcı işlemde 5sn Undo var mı?
- [ ] Animasyonlar amaçlı mı, `prefers-reduced-motion`'a saygılı mı?
