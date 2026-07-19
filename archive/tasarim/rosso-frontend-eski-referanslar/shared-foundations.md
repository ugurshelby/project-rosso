# Rosso — Ortak Temeller (Shared Foundations)

> **Katman:** Tüm katmanlar (Marketing · Dashboard · Recap&Journey · Admin) bu kurallara uyar.
> **Kaynak:** `docs/design/rosso-design-system.md` (canlı kanonik). Bu dosya o dokümanın
> katman-üstü bölümlerinin **birebir taşınmış** hâlidir; içerik değiştirilmemiştir.
> Çelişkide **canlı doküman** geçerlidir.
> **Katman seçimi:** `../SKILL.md` (router). Katman-özel kurallar: `dashboard.md`,
> `recap-journey.md`, `marketing.md`, `admin.md`.
>
> İçindekiler: §0 öncelik · §1 vibe · §2 renk/token · §3 tipografi · §4.1 8pt ·
> §5 yüzeyler/Liquid Glass · §5.2 frame · §6.0 uppercase yasağı · §6.1 buton ·
> §6.4 source attribution · §7 erişilebilirlik · §8 motion tabanı · §10 forgiving UI ·
> §11 mimari · PR kontrol listesi.
>
> Not: Bölüm numaraları orijinal `rosso-design-system.md` numaralandırmasını korur;
> "bkz. Bölüm X" çapraz referansları o dokümana göredir.

---

## 0. ÇELİŞKİ ÇÖZÜMÜ & ÖNCELİK SIRASI

### Kullanıcı UI Notlarının Önceliği

> **Kritik kural:** Kullanıcının doğrudan verdiği UI notları bu dosyadaki her kuraldan
> **daha otoritedir**. UI not → codebase'e işlenir → ardından bu dosya notlara göre
> güncellenir. "design.md ne diyor?" sorusu değil, "kullanıcı ne dedi?" sorusu geçerlidir.
>
> Commit `7c86f1b`'deki 6 UI notu bu prensiple işlenmiş ve design.md'ye kanonikleştirilmiştir.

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


## 1. VIBE & KONSEPT: MODERN ENDÜSTRİYEL SOFİSTİKE + MÜZİK RUHU

Rosso iki kişiliği aynı anda taşır ve bunları çatıştırmaz:

*   **Veri laboratuvarı / Hi-Fi tarafı:** Otoriter, sakin, koyu. Sayılar ve
    metrikler tabular (monospace) ve net. Yüzeyler ağır ve fiziksel.
*   **Müzik platformu tarafı:** Kapak görselleri (cover art) merkezde, track
    satırları tanıdık (Spotify/Apple Music ergonomisi), kaynak platformlar
    (Spotify/YT Music/Apple Music) görsel olarak hep belli.


## 2. RENK SİSTEMİ (Dark-First) & DESIGN TOKENS

Rosso **dark-first**tir. Aydınlık mod ikincildir ve **asla** koyu modun invert'i
değildir (Bölüm 7'ye bakın). Saf siyah (`#000000`) yasaktır; halation (göz
yorgunluğu) yaratır ve ucuz görünür. Onun yerine çok koyu, hafif sıcak kömür
(charcoal) kullanılır.

### 2.1 60-30-10 Dağılımı

> **Pedagojik referans:** `docs/design/references/60-30-10-renk-kurali.md` — Samurai Jack kareleri
> ile oran disiplininin görsel kanıtı ve Rosso sayfa denetim listesi.

*   **%60 — Nötr zemin:** `--bg-base` ve yüzey tonları. Sayfanın “nefes aldığı” katman.
    Kullanıcı burada dinlenir; bilgi taşınmaz.
*   **%30 — İkincil / grafit:** Kartlar, kenarlıklar, nav, birincil/ikincil metin blokları.
    Yapısal hiyerarşi burada kurulur — accent değil.
*   **%10 — Accent (Amber):** Birincil aksiyon, aktif durum, **tek** kritik vurgu.
    `--color-accent: #F59E0B`. Asla bu orandan fazla kullanma; aksi halde "premium" hissi kaybolur.

**Samurai Jack'ten pratik ders (UI'ya çeviri):**

| Karede | Rosso'da |
|---|---|
| Geniş sakin zemin (60%) | `--color-bg`, Canvas modu boşluk |
| Yapı/derinlik katmanı (30%) | `--color-bg-elevated`, Bento kart, track list |
| Seyrek yüksek kontrast (10%) | Tek amber CTA veya aktif nav — çoklu badge değil |
| Squint'te tek odak | Sayfada bir birincil aksiyon metni |

**Denetim sorusu (her ekran):** “Bu viewport'ta amber/parlak kaç ayrı şey bağırıyor?”
Cevap **1** (nadiren 2, biri ikincil) olmalı. 3+ → 60:30:10 bozulmuş, minimalizm spec'teki
squint testi de muhtemelen kırılır.

**Yaygın ihlaller (canlı UI teşhisinden):**

- Aynı sayfada hero CTA + footer CTA + nav CTA üçü de accent dolu
- Her feature kartında tag + ikon + vurgulu border
- Dashboard'da tüm metrik kartları eşit accent ağırlığında
- Settings'te çoklu accent paleti seçici (renk bütçesi dağıtır)

> **Codebase kanonik accent'i:** `--color-accent: #F59E0B` (amber). Tasarım dökümanındaki
> "Rosso Garnet" (`--rosso-500: #D23B2E`) gelecekteki palet seçeneği olarak saklanır,
> ancak **aktif production accent AMBER'dir**. globals.css'teki `--color-accent` her
> şeyin single source of truth'udur.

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
  --radius-md:      12px;   /* BUTON & GENEL UI tokeni — her bileşende bu */
  --radius-lg:      16px;
  --radius-xl:      24px;
  --radius-full:    9999px; /* pill nav, badge */
  --shadow-card:    0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px rgba(0,0,0,0.45);
  --shadow-glow:    0 0 0 1px var(--glass-border), 0 0 24px var(--rosso-glow);
}
```

> **Önemli (7c86f1b):** `--radius-md` artık **tüm butonların** tek border-radius
> tokenidir. Landing CTA, sistem butonu, ikon butonu fark etmez — hepsi
> `--radius-md` kullanır. Tek istisna: pill nav/badge için `--radius-full`.
> Bileşen özelinde farklı radius kullanmak bu kuralı ihlal eder.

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


## 3. TİPOGRAFİ — ÜÇLÜ FONT SİSTEMİ

Rosso, **üç font ailesiyle** çalışır. Her birinin rolü katı olarak ayrılmıştır;
birbirlerinin yerine kullanılmaz.

| Değişken | Font | Rol |
|---|---|---|
| `--font-display` (Tailwind `font-display`) | **Archivo** | Hero başlıkları, büyük sayfa H1, sayı metric display'leri |
| `--font-body` (Tailwind `font-body`) | **Hanken Grotesk** | Genel UI metni, paragraf, buton etiketleri |
| `--font-mono` (Tailwind `font-mono`) | **Geist Mono** | ISRC, timestamp, süre (`3:42`), teknik veri |
| `--font-fraunces` | **Fraunces** (500-900 + italic, değişken opsz) | YALNIZ anlatı katmanı (recap & journey büyük başlıklar, ağırlık 700-900 italic) + marketing tek imza kelime (600 italic) — bkz. §1.5. Gövde metninde asla. 2026-07-17: Instrument Serif çok ince/narin kaldığı için Fraunces'a geçildi — yüksek kontrastlı, daha bold/sinematik editorial serif. |

> **Migration notu:** Eski dokümanda "Geist Sans tüm UI" yazıyordu. Bu güncel değil.
> Codebase'de `--font-body = Hanken Grotesk` ve `--font-display = Archivo` aktif.
> Geist Sans korunabilir ama birincil UI font'u değildir.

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


## 4. BOŞLUK & LAYOUT — 8PT İSKELET + ASİMETRİK BENTO

### 4.1 8-Nokta Grid (görünmez iskelet — her zaman geçerli)
*   Tüm padding, margin, yükseklik, genişlik **8'in katı** olmalıdır (8, 16, 24, 32…).
*   Yalnızca ikon-arası mesafe / ince metin boşlukları gibi mikro ayarlar için
    **4pt yarı-adım** kullanılabilir.
*   CSS'te `box-sizing: border-box` **kesin** kuraldır (Tailwind default; override etme).
*   **Mobil container padding: 16px** (varsayılan), küçük tablette 24px. *Eski
    dokümandaki "20px" 8pt grid'i bozduğu için kullanılmaz.*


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


### 5.2 Frame & Separator Sistemi (kanonik — commit 7c86f1b)

> **Kural:** Hiçbir UI bileşeni yalnızca "zemin rengi + metin" olarak varolamaz.
> Her nav item, kart, ve interaktif yüzey; inner border, separator veya hafif yüzey
> yükseltmesi ile **çerçevelenmiş** olmalıdır.

Uygulaması:
- Nav item hover/aktif: `box-shadow: inset 0 0 0 1px var(--color-border)`
- Kart/bento bileşenleri: `border: 1px solid var(--color-border)` veya `--shadow-card`
- Bölüm sonu ayraçları: `border-bottom: 1px solid var(--color-border)`
- Track row: hover'da `border-radius` + `background: var(--color-bg-elevated)`


### 6.0 Büyük Harf (uppercase) Kuralı — YASAK (commit 7c86f1b)

> **Kural:** CSS `text-transform: uppercase` UI etiketlerinde **kesinlikle yasaktır**.
> Büyük/küçük harf kararı içerikten (yazıdan) gelir; CSS'ten dayatılmaz.

**Yasak yerler:** Nav item etiketleri, kart stat label'ları, period/tab seçici etiketleri,
bölüm eyebrow metinleri, buton içi tüm metinler, track satırı metadata metinleri.

**İstisna (marka kimliği — değiştirilemez):**
- `.logoWordmark` / logo marka adı
- Mono eyebrow etiketler (CSS class'ı `.eyebrow` veya `.brand` ile özellikle işaretlenmiş)
- Platform-spesifik rozet isimleri (SPOTIFY, APPLE MUSIC gibi — marka standardı)

Bu istisnaların dışında uppercase görmek **bir bug'dur**, stil tercihi değil.


### 6.1 Buton Hiyerarşisi

**Tüm butonlar `border-radius: var(--radius-md)` kullanır.** İstisna yoktur.
Pill buton yalnızca `--radius-full` ile nav/badge kontekstinde kabul edilir.

| Seviye | Görünüm | Kullanım |
|---|---|---|
| **Primary CTA** | Dolu amber (`--color-accent`), `translateY(-1px)` hover, amber glow, `::after` ring, `:active scale(0.98)` | Sayfadaki tek ana aksiyon |
| **Secondary** | Şeffaf + ince border, hover: amber border + muted bg, `:active scale(0.98)` | İkincil aksiyonlar |
| **Tertiary / text** | Yalnız metin, dolgu yok | SADECE düşük öncelikli inline aksiyon (toast içindeki "Vazgeç" vb.) |

**Primary CTA animasyon spec (kanonik):**
```css
/* hover */
transform: translateY(-1px);
box-shadow: 0 8px 24px rgba(245, 158, 11, 0.35);

/* ::after ring */
content: '';
position: absolute;
inset: -3px;
border-radius: calc(var(--radius-md) + 3px);
border: 2px solid var(--color-accent);
opacity: 0;
/* hover'da opacity: 0.4 */

/* :active */
transform: scale(0.98);
```

*   Outline-only "ghost" stili **birincil dönüşüm butonlarında asla** kullanılmaz.
*   Tüm butonlar min. 44×44px dokunmatik hedef (Bölüm 7).
*   **Hover davranışı tüm buton tipleride uniform** — yalnızca primary CTA özel animasyon alır.


### 6.4 Source Attribution (Kaynak Rozeti) — çift amaçlı kural
Her track/event/istatistik, verinin hangi platformdan (Spotify/YT Music/Apple Music)
geldiğini küçük logolu bir **rozetle** gösterir. Bu hem "müzik platformu" kimliğini
güçlendirir hem de Bölüm 9'daki AI **Source Attribution** kuralını karşılar:
AI tarafından üretilmiş/eşleştirilmiş veriler de küçük bir "AI" ikon/etiketiyle
işaretlenir (örn. ISRC eşleşmesi düşük güvenlikliyse).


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

### 8.1 Kanonik Spring Spec (Framer Motion / layoutId)

Tab slider, pill indicator ve shared element geçişlerinde Rosso'nun standart spring'i:

```ts
{ type: 'spring', stiffness: 380, damping: 34 }
```

Daha dramatik geçişler için `stiffness` düşürülebilir, ama `damping: 34` alt sınırdır
(salınımsız spring — Rosso'nun "ağır, otoriter" hissini korur).

### 8.1b Gezinme Tepkisi — NavigationProgress + loading.tsx kapsaması (2026-07-16)

**Kural:** Bir iç linke tıklama ANINDA görsel tepki üretir — hiçbir gezinme
"1-2 sn hiçbir şey olmadan bekleme" hissi veremez. İki mekanizma birlikte:

1. **`NavigationProgress`** (root layout, `components/ui/navigation-progress.tsx`):
   tıklama anında üstte 2px amber çizgi; rota değişince tamamlanır. Asla %100
   yalanı göstermez (82%'de yavaşlar — loading doc "Honest Progress" ilkesi).
   `prefers-reduced-motion`: statik çizgi.
2. **Her dinamik sayfada `loading.tsx`** — sayfanın kaba yerleşimini yansıtan
   Skeleton iskeleti (CLS önleme, loading doc §1 "Layout Kimliği Korunmalı").
   Yeni dinamik route açan herkes loading.tsx'ini de ekler; eksik loading.tsx
   bir bug'dur.

Kaynak teknik: `docs/design/design-techniques/loading-states-process-feedback.md`.

### 8.2 Skeleton Shimmer Sistemi (kanonik — commit a745492)

Tüm yükleme placeholder'ları tek global `@keyframes shimmer` ile çalışır. Her bileşen kendi keyframe'ini **yazmaz** — böylece tüm sayfa aynı anda nefes alır.

```css
@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.shimmer {
  background: linear-gradient(90deg,
    rgba(255,255,255,0.03) 25%,
    rgba(255,255,255,0.08) 50%,
    rgba(255,255,255,0.03) 75%
  );
  background-size: 200% 100%;
  background-color: var(--color-bg-elevated);
  animation: shimmer 1.6s ease-in-out infinite;
}
```

**Kural:**
- Skeleton zemin rengi: `--color-bg-elevated` (`#1C1C20`) — asla açık gri (`#e0e0e0` vb.)
- Typed bileşenler: `<SkeletonCard />`, `<SkeletonTrackRow />`, `<SkeletonStatBento />`
- `prefers-reduced-motion`: animasyon durur, statik `--color-bg-elevated` kalır


### 8.4 Perpetual Animasyonlar için Kural

Sonsuz döngü animasyonları (sphere blob, glow pulse, equalizer bar) **izole `'use client'`
yaprak bileşenlerde** ve **`React.memo`** ile sarılmış olarak yaşar. Parent layout
re-render'larından etkilenmemesi zorunludur.

CSS-only perpetual animasyonlar için globals.css'teki `@keyframes` bloğu kullanılır
(`blobA`, `blobB`, `blobC`, `orbSpin`, `glowPulse`, `dotPulse`).
Kanonik hız değerleri için bkz. Bölüm 6.3c.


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


### Hızlı Kontrol Listesi (PR'dan önce)
- [ ] Tüm boşluklar 8pt (mikro için 4pt)? `box-sizing: border-box`?
- [ ] Renkler token'dan mı? Saf siyah/beyaz yok mu?
- [ ] Kontrast ve 44px dokunmatik hedef sağlandı mı? Focus görünür mü?
- [ ] Durum bilgisi renk + ikon + metin mi?
- [ ] Bu ekran Canvas mı Index mi — yoğunluk doğru mu?
- [ ] Primary buton tek mi? Ghost buton birincil aksiyonda kullanılmamış mı?
- [ ] **Tüm butonlar `--radius-md` mi?** Marka istisnası dışında `--radius-full` yok mu?
- [ ] Track/data'da kaynak rozeti + tabular-nums var mı?
- [ ] İşlem bitince shimmer durdu mu? Yıkıcı işlemde 5sn Undo var mı?
- [ ] Animasyonlar amaçlı mı, `prefers-reduced-motion`'a saygılı mı?
- [ ] **`text-transform: uppercase` CSS'e yazılmamış mı?** (Marka istisnası hariç)
- [ ] **Her nav item/kart/bileşen: inner border veya separator var mı?** (Bölüm 5.2)
- [ ] **Tab/period seçici:** border-bottom değil Framer Motion `layoutId` pill mi? (Bölüm 6.3b)
- [ ] **Navbar glassmorphism** spec'e uyuyor mu? (Bölüm 5.1)

