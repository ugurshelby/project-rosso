# Dashboard — design.md (★ BAĞLAYICI)

> **Kapsam:** `/dashboard`, `/taste`, `/playlists`, `/data`, `/settings/*`,
> `/recap` (liste sayfası), `/track/[id]`, `/artist/[name]` + **sosyal**
> (`/discover`, `/messages`, `/u/[username]`, `/profile`).
> **Çapa katman** — katman belirsizse burası varsayılır.
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**
> Çelişki sırası: kod > bu dosya > `rosso-kimligi/rosso-design-system.md` >
> `stiller/` > genel skiller.

---

## 1. Katmanın kimliği

Dashboard, Rosso'nun **oturduğu yer**. Kullanıcı buraya bir defa bakıp
çıkmıyor; her gün dönüyor, veriyle oynuyor, insanlara bakıyor. İki doğası var:

- **Müzik aracı** — istatistik, tür dağılımı, çalma listesi, dinleme geçmişi
- **Sosyal ağ** — profil, keşif, mesaj, takip

Bu ikisi aynı yüzeyde yaşıyor ve **çatışmamalı**.

### Efendim'in sözü (2026-07-20)

> *"Dashboard hem sosyal medya hem müzik olduğu için **Instagram ve Spotify
> aşinalığı** istiyorum. Kullanışlılık, UX anlamında — ve **kopyalama değil,
> özgün kalmaya devam edeceğiz.**"*

**Bunun anlamı — alışkanlık transferi, görsel taklit değil:**

| ✅ Alırız (davranış) | ❌ Almayız (görünüş) |
|---|---|
| Instagram: profil üstte kimlik + altta ızgara; mesaj listesi → sohbet akışı; takip/takipçi sayaçları tıklanabilir | Instagram'ın beyaz teması, mavi tik, gradient logosu |
| Spotify: sol/alt sabit gezinme; liste satırında sıra+kapak+ad+süre; "şimdi çalıyor" şeridi | Spotify'ın yeşili, kendi tipografisi, kart oranları |
| Her ikisi: kullanıcı **nereye dokunacağını tahmin edebilmeli** | Ekran görüntüsü alınınca "bu X'in klonu" denmemeli |

**Test:** Bir ekranı gören kişi *"burayı biliyorum"* demeli ama *"bu Instagram"*
dememeli.

---

## 2. Stil karması

Dashboard tek bir stile ait değil; üç stilin ölçülü karışımı:

| Stil | Oran | Nerede | Dosya |
|---|---|---|---|
| **Bento Grid** | %50 | Ana ızgara, istatistik kartları, taste blokları | `stiller/bento-grid.md` |
| **Card-Based** | %30 | Liste satırları, profil kartları, playlist kartları | `stiller/card-based.md` |
| **Glassmorphism** | %20 | Yükseltilmiş yüzeyler, modal, nav — **ölçülü** | `stiller/glassmorphism.md` |

**Karma kuralı:** Bento düzeni kurar, Card içeriği taşır, Glass yalnız
*yükselen* öğelerde görünür. Glass'ı zemine yayma — o zaman derinlik ölür.

---

## 3. Renk — TEK PALET: Deep Violet

**Palet seçici YOKTUR** (2026-08-01). Dört seçilebilir tema (Green Butter,
Amber Dark, Monokrom, Roland & Clay), `PaletteProvider`, `PalettePicker` ve
`rosso-palette` storage anahtarı kaldırıldı. Tek palet, tek dil.

Tüm renkler **tek dosyada** CSS değişkeni olarak tanımlıdır:
`src/app/globals.css` → `:root`. Hiçbir bileşende hardcoded hex kalmaz.

```
--bg            #0A0910      --text          #F4F4F5
--surface       #16141F      --muted         #A5A0B5
--surface-hi    #1F1C2C      --faint         #8B85A6
--border        #2A2637

--accent        #7C5CFF      --on-accent     #0A0910
--accent-hover  #9D84FF      --glow          rgba(124,92,255,.25)

/* veri yoğunluğu rampası — grafik, ısı haritası, bar */
--v1 .85 · --v2 .62 · --v3 .42 · --v4 .26 · --v5 .14   (hepsi 124,92,255)
```

⚠ **Nötr griler kasıtlı olarak saf değil**, morun içine hafifçe kaydırılmış.
Bunları `#09090B` / `#18181B` gibi nötr karşılıklarıyla **değiştirme**.

⚠ **İki token referans paketten SAPAR — ölçüm sonucu, hata değil**
(2026-08-01 müfettiş denetimi, WCAG luminance ile hesaplandı):

| Token | Referans | Rosso | Neden |
|---|---|---|---|
| `--on-accent` | `#FFFFFF` | `#0A0910` | Beyaz metin accent üstünde 4,35:1, **hover'da 2,93:1** — AA ihlali. Koyu metin: 4,56 / 6,78 ✓ |
| `--faint` | `#6E6980` | `#8B85A6` | surface üstünde 3,46:1 — AA altı. Hue korunarak yükseltildi |

**Kural:** Yeni bir renk çifti eklerken kontrastı **hesapla**, göz kararına
güvenme — ve eşiği **en açık zemine** göre seç (`--surface-hi`, yani hover).
Sadece `--bg` üzerinde ölçmek hover durumunu kaçırır.

Eski `--color-*` adları (`--color-accent`, `--color-bg-elevated` …) korundu ve
yukarıdaki kanonik adlara bağlandı — mevcut 200+ kullanım yeri çalışmaya devam
eder. **Yeni kodda kanonik adları kullan.**

### 3.1 Accent nerede kullanılır

Mor yalnızca iki şeyi işaretler: kullanıcının **nerede olduğu** ve **ne
yapabileceği**.

| ✅ Kullanılır | ❌ Kullanılmaz |
|---|---|
| Aktif menü · birincil buton · aktif segment/sekme | Sıra numaraları |
| Focus ring · aktif filtre · seçili durum | Ok işaretleri · dekoratif ikonlar · gövde metni |

⚠ **İstisna (2026-08-13, Efendim'in doğrudan talimatı — FAZ
DASHBOARD-REDESIGN 2. tur):** sayfanın **tek bir** odak-noktası hero değeri
(`.heroDisplay` — "70 SAAT", `StatBlock`) artık accent alır. Bu eskiden
kesin yasaktı ("istatistik sayıları asla mor almaz"); Efendim bilinçli
olarak revize etti. Genel kural hâlâ geçerli — sıradan istatistik/sıra
numarası sayıları (`.num-data`, `StatBar`, liste `rank`'leri) accent
**almaz**, yalnız gerçek "hero" büyüklüğündeki tek odak sayısı alabilir.

**Kural:** Bir yere mor koymadan önce sor — *"bu bir durum ya da aksiyon mu,
yoksa sayfanın tek hero sayısı mı?"* Değilse `--text` veya `--muted` kullan.

⚠ **Hata/uyarı accent DEĞİLDİR.** Mor "buradasın / bunu yapabilirsin" der;
bir şeyin bozuk olduğunu söylemez. Uyarı ve hata `--color-error` kullanır.
(2026-08-01: playlist kartlarındaki bağlantı uyarısı mor rozetle gösteriliyordu
— Efendim "bu ikon neden var?" diye sordu, çünkü mor bir alarm gibi okunmuyor.)

**Aynı sorun bir kez uyarır.** Bir koşul N öğeyi birden etkiliyorsa (bağlantı
koptu → 17 playlist), her öğeye rozet basma; sayfa başında **tek şerit** göster.
Uyarı çözümü tarif ediyorsa **tıklanabilir olmalı** — `role="img"` bir rozet
kullanıcıya "git şunu yap" deyip yolu açmıyorsa iş yaptırmış olur.
Örnek: `src/components/playlists/disconnected-platform-notice.tsx`

**60-30-10 hâlâ geçerli:** %60 zemin, %30 yapı/metin, %10 vurgu. Bir
viewport'ta TEK bağıran vurgu; iki accent CTA yan yana durmaz.

### 3.2 Işık tek yönlüdür

`box-shadow: 0 0 Xpx accent` biçiminde **her yöne yayılan glow YASAK.**
Kartlarda ışık üstten gelir:

```css
background: linear-gradient(155deg, color-mix(in srgb, #fff 3.5%, var(--elev-2)), var(--elev-2) 52%);
box-shadow: var(--shadow-2), inset 0 1px 0 rgba(255,255,255,.06);
```

Hover'da bir basamak yükselir, üst kenar mora döner:

```css
background: linear-gradient(155deg, color-mix(in srgb, #fff 5%, var(--elev-3)), var(--elev-3) 52%);
border-top-color: color-mix(in srgb, var(--accent) 45%, var(--edge-3));
box-shadow: var(--shadow-3), inset 0 1px 0 color-mix(in srgb, var(--accent-hover) 35%, transparent);
```

Hazır yardımcı sınıf: `.surface-lit` (globals.css). Küçük kontroller
(chip, input, select, tooltip, menü öğesi) düz yüzey kalır — onlarda ışık
gradyanı gürültüdür.

### 3.2-b ★ Yüzey rampası — kart zeminden LUMINANCE ile ayrılır

**(2026-08-13, FAZ ART-DIRECTION — Efendim'in doğrudan talimatı: "kart ile
sayfa arka planı yeterince ayrışmıyor … çözüm daha fazla mor kullanmak
DEĞİL.")**

🔴 **Eski sistemin kırığı ölçüldü:** yalnız iki basamak vardı (`--bg` 14,5%
· `--surface` 19,9%) ve aralarında **5,4 L puanı** fark bulunuyordu; kart
zeminine ayrıca `color-mix(surface 70%, transparent)` uygulanınca gerçek
fark ~3 L puanına düşüyordu. Kartı zeminden ayıran tek şey 1px kenarlık
kalıyordu — yani "yüzey" değil "çizgiyle tarif edilmiş boşluk".

Bugün **dört basamaklı** bir rampa var. Her basamak ~5 L puanı yukarı
çıkar; hue/chroma korunur (nötrler morun içinde kalır), yükseldikçe chroma
hafifçe artar — yükselen yüzey daha çok ışık alır.

| Token | L | Nerede kullanılır |
|---|---|---|
| `--elev-0` | 14,5% | Sayfa zemini |
| `--elev-1` | 20,5% | Liste satırı, chip, input, sekme şeridi |
| `--elev-2` | 25,5% | **KART — varsayılan seçim** |
| `--elev-3` | 30,5% | Modal, popover, dropdown, tek öne çıkan hero kart |

Yanında kenarlık (`--edge-1/2/3`) ve gölge (`--shadow-1/2/3`) rampaları
gelir. Hazır sınıflar: `.surface-1` · `.surface-2` · `.surface-3`
(tıklanabilirse `.is-interactive` ekle).

**Kurallar:**

1. **Kenarlık yüzeyi TANIMLAMAZ**, yalnız kenarı keskinleştirir. Yüzeyi
   tanımlayan şey luminance farkıdır. Bir kartı yalnız `border` ile
   ayırıyorsan yanlış yapıyorsun.
2. **Yükseklik üç sinyalle birden anlatılır:** zemin luminance'ı + gölge +
   üst kenardaki ince ışık çizgisi. Üçü olmadan kart "yapıştırılmış"
   görünür.
3. **Şeffaflık kullanıyorsan opaklığı %85'in altına indirme.** Cam yüzeyde
   bile (`.surface-glass`) zemin `--elev-2`'nin %88'i; daha düşük değer
   kartı zemine geri gömer (eski %68 hatası).
4. ⚠ **Zemin açıldıkça metin eşikleri yeniden hesaplanır.** §3'ün "eşiği
   EN AÇIK zemine göre seç" kuralı burada ısırdı: rampa gelince `--faint`
   (63,4%) yeni en açık zeminde `--elev-3` üzerinde 3,88:1'e düştü — AA
   altı. 67,4%'e çekildi (elev-3'te 4,53 ✓). **Yeni bir basamak eklersen
   tüm metin token'larını o basamağa karşı yeniden ölç.**

`--color-bg-elevated` · `--color-surface` · `--color-border` alias'ları
rampaya bağlandı (157 kullanım yeri, 71 dosya — tek tek düzenlenmedi).
Marketing katmanı etkilenmez; kendi scope'unda override ediyor.

### 3.2-c ★ iOS/Apple etkileşim dili (BAĞLAYICI)

**(2026-08-13, Efendim'in doğrudan talimatı: *"sadece UI değil UX ve
kullanım olarak da Apple gibi olmalı… premium hissettirmeli, bütün olmalı,
bir dili olmalı — hem mobil app hem web."*)**

Kaynak: `.claude/skills/apple-design/SKILL.md` (WWDC *Designing Fluid
Interfaces* özeti). Aşağıdakiler **Rosso'da uygulanmış hâlidir**; yeni
yüzey yazarken bunlara uy.

**1. Geri bildirim basma ANINDA gelir, bırakınca değil.**
Her tıklanabilir öğe `:active`te `scale(0.96–0.98)` + `100ms ease-out`
alır. Bekleyen buton ölü hisseder. `-webkit-tap-highlight-color:
transparent` ile tarayıcının gri kutusu kapatılır (kendi geri
bildirimimizin üstüne binip "iki katmanlı" görünüyordu).

**2. Segmented control: seçili segment YÜZER, oyulmaz.**
Ray içeri gömülüdür (`inset` gölge, `radius-full`); seçili segment bir
basamak **AÇIK** yüzeydir (`--elev-3`) + dışarı gölge + üst ışık çizgisi.
🔴 Eskiden `--color-bg-sunken` (zeminden koyu) kullanılıyordu ve "delik"
gibi okunuyordu — iOS'ta mantık tam tersidir. Seçili segment **dolu accent
DEĞİLDİR**: üç segmentli bir şeritte accent dolgu, §3.1'in tek-vurgu
bütçesini tek başına tüketir.

**3. Spring: bounce yalnız momentum varsa.**
`bounce: 0, duration: 0.3–0.4` varsayılandır (kritik sönümlü). Overshoot
yalnız gesture momentum taşıdığında (flick, sürükleme bırakma) kullanılır
— bir sekmeye *dokunmak* momentum taşımaz.

**4. Yüzen chrome translucent materyaldir, opak şerit değil.**
Header/composer/toast/tab-şeridi: `backdrop-filter: blur(20–24px)
saturate(180%)` + yarı saydam zemin. Sert 1px ayraç yerine ince ışık
çizgisi (`box-shadow: 0 1px 0 rgba(255,255,255,.06)`).

**5. Modal mobilde SHEET'tir.** `≤640px`te alttan yükselir
(`translateY(100%)` → 0), üst köşeler yuvarlak, altı ekrana yapışık,
tepesinde grabber çizgisi. Masaüstünde ortada belirir. Panelin nereden
geldiği belli olmalı (§7 mekânsal tutarlılık).

**6. Liste = inset grouped list.** Satırlar ayrı kutular değil, TEK
yüzeyin içinde ayraçlarla bölünmüş satırlardır. Ayraç **avatarın/ikonun
sağından** başlar (tam boy çizgi listeyi tabloya çevirir). Dokununca
satırın tamamı vurgulanır.

**7. Sohbet: zorla kaydırma YASAK.** Yeni mesaj geldiğinde yalnız
kullanıcı dibe yakınsa (<120px) kaydırılır; yukarıda okuyorsa sessizce
eklenir. Kendi gönderdiği mesaj istisnadır (her hâlükârda dibe iner).

**8. 🔴 Mobilde form alanı `font-size: 16px` ALTINA İNEMEZ.**
iOS Safari daha küçük alana odak gelince sayfayı otomatik zoom'lar ve geri
çıkmaz. `globals.css` sonunda `@media (max-width: 767px)` altında global
kural var; yeni bir input yazarken bunu bozma.

**9. Toggle = iOS switch.** 51×31, tam yuvarlak ray, beyaz yüzen knob,
basılıyken knob uzar. Neo-brutalist sert ofset gölge (`box-shadow: 2px
2px`) KALDIRILDI — Apple dilinde karşılığı yok.

**10. Yuvarlaklık iç içe uyumlu (concentric).** Dış yüzey 28px → iç kart
22px → küçük öğe 16px. `--radius-2xl` kart varsayılanıdır.

### 3.3 Sayfa arka planı düz siyah değildir

Her dashboard sayfasının üstünde, işaretlenemeyecek kadar zayıf **iki radyal
ışık katmanı** bulunur; üstüne düşük opaklıkta grain + vignette
(`pointer-events: none`):

```css
radial-gradient(700px 420px at 88% -6%, rgba(124,92,255,.16), transparent 62%)
radial-gradient(620px 400px at 4% 34%, rgba(59,130,246,.09), transparent 60%)
```

- **Kabuk:** `DashboardShell` → `.dash-atmosphere` (`src/styles/dashboard-atmosphere.css`)
- **Kapsam:** tüm standart dashboard rotaları
- **İstisna:** `/journey` ve `/recap/[period]` story-deck (immersive) — kendi
  tam ekran anlatı zeminleri vardır, kabuk atmosferi kapalıdır

### 3.4 Aktif menü dolu kutu değil, sol kenar çizgisidir

Sidebar'da aktif öğe: **sol kenarda 2px mor çizgi + hafif glow.** Dolgu ve
kenarlık yok. Hover'da yalnızca `--surface` — kenarlık/gölge eklenmez.

### 3.5 Sayılar veri gibi dizilir

İstatistik ve metrik sayıları **mono + `font-variant-numeric: tabular-nums`**,
Türkçe binlik ayraçla (`278.923`). Yardımcı sınıf: `.num-data`.

Display/analytics font (Bebas Neue) yalnız **kimlik anlarında** kalır: büyük
"68 SAAT", recap başlıkları, kimlik kartı. Sıradan bir istatistik sayısı
başlık değil veridir.

### 3.6 Çok renklilik yalnızca veri görselleştirmede

Arayüz tek renklidir. Grafiklerde kategori ayrımı için **sabit altı renk**:

```
hip-hop #8B5CF6 · pop #F59E0B · alternatif #10B981
rock    #3B82F6 · elektronik #EC4899 · r&b #84CC16
```

Bu renkler **kart zeminine, butona veya navigasyona taşınmaz** — yalnız bar,
yüzde ve tür etiketinde görünür. Tabloda olmayan türler mor rampasına düşer
(`src/lib/genre-colors.ts`). Tek renkli grafikler (kronotip, ısı haritası)
`--v1`–`--v5` rampasını kullanır.

### 3.7 Kapağı olmayan içerik boş gri kutu bırakılmaz

Kapak URL'i yoksa şarkı adı + sanatçıdan türetilen **deterministik gradyan**
üretilir: aynı şarkı her zaman aynı kapağı alır. Hue morun çevresinde dar bir
aralıkta kalır (~223–273), üzerine sol üstten gelen zayıf parlaklık ve düşük
opaklıkta baş harf gelir.

Uygulama: `src/lib/cover-fallback.ts` → `CoverArt`'ın `fallbackTitle` /
`fallbackSubtitle` prop'ları. Yeni bir kapak yüzeyi eklerken bunları geç.

### 3.8 Sınırlar

- **Ops-teal (`#56B6C2`) burada kullanılmaz** — o Admin'in imzası.
- Marketing/landing/auth katmanı bu paletten **bağımsızdır**
  (`src/styles/marketing-theme.css`) — iki taraf birbirine sızmaz.
- **Sosyal alt-yüzey farkı:** Keşif/mesajlar/profil aynı paleti kullanır;
  ayrışma renkle değil **tipografiyle** yapılır (bkz. §4).

---

## 4. Tipografi

| Rol | Font | Kullanım |
|---|---|---|
| UI iskelet | **Geist** | Gövde, etiket, buton, form |
| Sayısal display | **Bebas Neue** | YALNIZ kimlik anları: büyük "68 SAAT", kimlik kartı (§3.5) |
| Teknik/mono | **Geist Mono** | **Tüm istatistik/metrik sayıları** (§3.5), ID, teknik etiket, eyebrow |
| Sosyal başlık | **Barlow Semi Condensed** | Profil adı, keşif kartı başlığı, sohbet adı |

**Sızma yasakları (kesin):**
- **Bodoni Moda** (Journey imzası) buraya **girmez**
- **Archivo Black** (Marketing/Story display) buraya **girmez**
- Bebas sosyal yüzeylere sızmaz — orada Barlow SC var

**Ölçek:** Body 16/1.5 · Small 14/1.5 · başlıklar 1.1–1.2 satır yüksekliği.
`text-transform: uppercase` **yasak** (mono eyebrow istisnası hariç).

---

## 5. Layout

- **8pt iskelet** — tüm boşluk/ölçü `--space-*` token'larının katı.
- **Asimetrik Bento** — 12 kolon CSS Grid. **3 eşit kart yan yana YASAK**
  (ritimsiz, ucuz görünür). Boyut = önem.
- **İki yoğunluk modu:**
  - *Canvas* (dashboard ana, taste): geniş nefes, büyük kart, az öğe
  - *Index* (playlist içi, mesaj listesi, veri tabloları): sıkı satır, çok öğe
- **Yatay scroll YASAK** — hiçbir viewport'ta sayfa gövdesi yatay kaymaz
  (geniş tablo/grafik kendi `overflow-x:auto` kabında kayar).

---

## 6. Bileşen temelleri

| Öğe | Değer |
|---|---|
| Buton yarıçapı | `--radius-md` (12px) — **tüm butonlar** |
| Kart yarıçapı | `--radius-lg` (16px) |
| Modal/panel | `--radius-xl` (24px) |
| Pill / rozet / avatar | `--radius-full` |
| Kenarlık | Her bileşen çerçevelenir: `1px solid --color-border` |
| Ayraç | Liste satırları arası hairline; kart içinde boşlukla ayır |

**Kural:** Hiyerarşi **boşlukla** kurulur, kutu içine kutu ile değil.
Kart-içinde-kart-içinde-kart = AI slop.

---

## 7. Kontrast

- Gövde metni ≥ **4.5:1** (WCAG AA), büyük başlık ≥ **3:1**.
- `--color-text-tertiary` yalnız gerçekten ikincil bilgide; gövde metninde
  kullanma.
- Görsel üstündeki metin **her zaman** scrim/gradient ister — çıplak metin
  fotoğraf üstüne konmaz.
- Accent üstü metin `--color-accent-fg` ile yazılır, beyaz varsayılmaz.

---

## 8. Motion

- **Kanonik spring:** `{ type: 'spring', stiffness: 380, damping: 34 }`
- Geçiş süreleri: küçük öğe 150–200ms · kart 250–300ms · sayfa 300–400ms
- Easing: `ease-out` (gerçek dünya sürtünmesi)
- **Yalnız `transform` ve `opacity` animate edilir** — `width/height/top/left`
  yasak (layout recalculation, 60fps ölür)
- Aktif sekme göstergesi: Framer Motion `layoutId` pill
- **`prefers-reduced-motion` her zaman onurlandırılır** — pazarlık yok

---

## 9. Efekt & gölge

- **Liquid Glass:** `--glass-fill` (rgba beyaz %4) + `--glass-border`
  (rgba beyaz %8) + `backdrop-filter: blur(14px)`
- Gölge = **derinlik sinyali**, dekorasyon değil. Yükselen öğe gölge alır,
  zemindeki almaz.
- **Her yöne yayılan accent glow YASAK** (§3.2). Işık üstten gelir; glow yalnız
  küçük durum göstergelerinde (aktif menü çizgisi, nokta rozeti) ve **seyrek**.
- Progressive blur kullanılacaksa: TEK katman blur+gradient+mask, 3 duraklı
  geçiş, alan %35-40 max (bkz. `teknik/progressive-blur-card-design.md`).

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Instagram/Spotify **davranışını** ödünç al | Onların rengini/tipografisini kopyala |
| Boyutla önem belirt (Bento) | 3 eşit kart yan yana diz |
| Tek accent CTA | Ekranda 3 mor buton · sayıya/oka mor ver |
| Boşlukla ayır | Kart içine kart iç içe |
| Token kullan | Hardcoded hex (`#F59E0B`, `#7C5CFF` …) |
| Sayılarda mono + tabular-nums (`.num-data`) | Sayılara accent rengi ver (§3.1) |
| Loading/empty/error durumlarını tasarla | Yalnız "mutlu yol"u tasarla |

---

## 11. Sızma yasağı (bu katmanın sınırları)

**Dashboard'a GİRMEZ:** Bodoni Moda (Journey) · Archivo Black display
(Marketing/Story) · ops-teal (`#56B6C2`, Admin) · ritüel/anlatı dili.

**Dashboard'dan ÇIKMAZ:** Bebas Neue sayısal display sosyal ve anlatı
yüzeylerine sızmaz.

---

## 12. Denetim (iş bitince `rosso-frontend` müfettişi bunu çalıştırır)

- [ ] Tüm renkler token mu? (hardcoded hex taraması — `#fff` gradyan reçetesi
      ve maske `#000`'ı hariç)
- [ ] Accent yalnız durum/aksiyonda mı? Sayı, sıra no, ok mor almış mı? (§3.1)
- [ ] Kart yüzeyleri üstten ışıklı mı, her yöne glow var mı? (§3.2)
- [ ] Aktif menü sol çizgi mi, dolu kutu mu? (§3.4)
- [ ] İstatistik sayıları mono + tabular + `tr-TR` ayraç mı? (§3.5)
- [ ] Kapaksız içerik deterministik gradyan alıyor mu, gri kutu mu? (§3.7)
- [ ] Tek accent vurgusu mu, yoksa vurgu enflasyonu mu?
- [ ] Tipografi rolleri doğru mu? Sızma var mı?
- [ ] 8pt ızgarasına oturuyor mu?
- [ ] 3 eşit kart yan yana var mı?
- [ ] Kontrast AA geçiyor mu?
- [ ] `prefers-reduced-motion` var mı?
- [ ] Yatay scroll oluşuyor mu? (mobil dahil)
- [ ] Loading/empty/error durumları var mı?
- [ ] "Bu Instagram klonu" hissi veriyor mu? (özgünlük testi)

---

## 13. Bildirimler (severity → surface)

> Detay: `docs/design/teknik/bildirim-severity-rehberi.md`

| Severity | Yüzey | Örnek |
|---|---|---|
| Düşük | Toast (≤3 stack) | "Kaydedildi", "Kopyalandı" |
| Orta | Banner (sticky üst) | Spotify cezası, eşitleme gecikmesi |
| Yüksek | Modal | Sil, hesap kapat |
| Pasif | Badge | Okunmamış mesaj |

- Hata rengi accent **değildir** — `--color-error`
- Error toast: `role="alert"` · success/info: `role="status"`
- Modal yalnızca explicit onay gerektiren işlerde

### 13.1 Geri alınabilir yıkım: onay değil "Geri al" toast'ı (2026-08-14)

**Kural:** Listede tekrar eden yıkıcı eylemler (satır başına bir "kaldır" düğmesi)
**onay diyaloğu ile korunmaz** — 2.686 satırlık bir listede her tıklamada modal
açmak sürtünme yaratır ve kullanıcı onayı okumadan tıklamayı öğrenir.
Yerine: eylem hemen uygulanır, **5 saniyelik "Geri al" toast'ı** çıkar.

```tsx
toast('info', `"${title}" beğenilerden kaldırıldı.`, {
  durationMs: 5000,
  action: { label: 'Geri al', onAction: () => geriAl() },
})
```

- `Toast`'ın `action` + `durationMs` seçenekleri bunun içindir (geriye uyumlu;
  seçeneksiz çağrılar aynı davranır).
- Toast hover/odakta **duraklar** — kullanıcı okumaya vakit bulur.
- Aksiyona basılınca toast hemen kapanır (karar verildi, beklemesi anlamsız).
- **Modal hâlâ doğru olan yerler:** tek seferlik ve gerçekten geri alınamaz
  işler (hesap silme, sohbeti bitirme, kritik rıza kapatma).

*Gerekçe: 2026-08-14 kullanıcı testi Ş-29 — beğeniden kaldırma tek tıkla
kalıcıydı, arayüzde geri dönüş yolu yoktu.*

---

## 14. Jakob's Law — rutin UI (2026-08-05)

> Anlatı yüzeylerinde (Recap/Journey/Landing hero) bilinçli sapma serbest; **rutin kontroller** platform beklentisine uyar.

| Kontrol | Beklenen konum |
|---|---|
| Logo | Ana sayfaya döner |
| Profil / ayarlar | Sağ üst (web) · Ayarlar sekmesi (mobil) |
| Birincil nav | Sol sidebar (web) · Alt tab bar (mobil) |
| Arama | `Cmd+K` / üst bar (dashboard) |
| Geri | Sol üst veya platform back gesture |

Yenilik **yalnızca ürün değeri** ekleyen akışlarda (Journey story, Recap slayt) — form, tablo, checkout rutininde değil.

### 14.1 Denetim sonucu (2026-08-05, P8)

| Kontrol | Beklenen | Mevcut kod | Sonuç |
|---|---|---|---|
| Logo | Ana sayfaya döner | `sidebar.tsx` → `/dashboard` | ✅ |
| Birincil nav | Sol sidebar (web) · alt tab (mobil) | `Sidebar` + `BottomNav` | ✅ |
| Profil | Sağ üst (web) · profil sekmesi (mobil) | Web: sidebar alt footer · Mobil: bottom-nav `/profile` | ⚠️ bilinçli sapma |
| Ayarlar | Sağ üst (web) · ayarlar sekmesi (mobil) | Web: üst şerit ⚙ + sidebar madde · Mobil: üst şerit ⚙ | ⚠️ kısmen (mobilde tab yok) |
| Arama | `Cmd+K` / üst bar | Global yok; sayfa-içi (`playlist-library-toolbar`, `playlist-picker-modal`) | ❌ backlog |
| Geri | Sol üst / gesture | `BackButton` (track/artist), chat `←`, wizard `ChevronLeft` | ✅ |

### 14.2 Sapma listesi

**Bilinçli (dokunma):**

| Sapma | Gerekçe |
|---|---|
| Profil sidebar altında (web) | Discord/Slack deseni — nav ile aynı hizada, avatar + isim |
| Ayarlar çift giriş (sidebar + üst ⚙) | `dashboard-shell` Gmail deseni — her sayfada aynı köşe |
| Date/Music mode switch (mobil) | Alt nav alanı kısıtlı; iki deneyim ayrı tab setleri |
| Immersive rotalarda nav gizleme | Journey/Recap story + sohbet thread tam ekran |

**Düzeltilecek / backlog:**

| Sapma | Öneri | Öncelik |
|---|---|---|
| Global arama yok | Üst şeride arama ikonu + `Cmd+K` komut paleti (playlist/track/sayfa) | Orta — ayrı faz |
| Mobil ayarlar bottom-tab değil | Üst ⚙ yeterli mi kullanıcı testi; gerekirse profil alt menüsü | Düşük |
| `Cmd+K` kısayolu | Komut paleti gelince `useEffect` keyboard listener | Komut paleti ile birlikte |

