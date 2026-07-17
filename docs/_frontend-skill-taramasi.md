# Frontend / Dizayn Skill Taraması — İnceleme Raporu

> **Tür:** Yalnızca inceleme/rapor. Hiçbir dosya değiştirilmedi, taşınmadı, silinmedi.
> **Tarih:** 2026-07-17
> **Kapsam:** `.agents/skills/` ve `.claude/skills/` altındaki frontend/dizayn skill'leri + `docs/design/` otoritesi.

---

## 0. Önce iki yapısal bulgu (okumadan önce bilinmesi gerekenler)

### 0.1 `.agents/skills/` ile `.claude/skills/` birebir aynı kopyadır
İki klasör symlink/junction **değil**, ama içerik dosya-hash düzeyinde **birebir aynı**. Tarama edilen 13 skill'in tamamı iki klasörde de var ve `SKILL.md`'leri aynı (hash eşleşti). Tek fark:

| Skill | `.agents/skills` | `.claude/skills` |
|---|---|---|
| Taranan 13 frontend skill | var (aynı) | var (aynı) |
| `ui-ux-pro-max` | **YOK** | var |
| `screenshots` (kapsam dışı) | YOK | var |

Yani pratikte tek bir skill kümesi iki kez yer kaplıyor. `ui-ux-pro-max` sadece `.claude/skills`'te.

### 0.2 Rosso'nun kendi otoritesiyle bu skill'ler farklı dünyalardan
- `docs/design/rosso-design-system.md` = **Rosso'ya özgü, canlı, kod ile senkron** otorite (amber accent `#F59E0B`, dark-first, Archivo+Hanken+Fraunces+Geist Mono, 8pt, Liquid Glass, Framer Motion `layoutId` spring `{stiffness:380,damping:34}`).
- Skill'lerin tamamı ise **genel amaçlı, proje-bağımsız şablonlar**. İçlerinde "Rosso" kelimesi hiç geçmiyor; örnek marka olarak Acme/Nexus'tan bahsediyorlar.
- Ayrıca `docs/design/tasarim-skilleri-rehberi.md` bu skill'leri **zaten dokümante etmiş** ve "bunlar Apex / Obsession / EVEREST / FinPilot / The Origin gibi **başka projeler** için" diye örneklemiş. Bu güçlü bir ipucu: skill kümesi bir **kişisel starter/portföy kitinden toptan** gelmiş, Rosso'ya özel seçilmemiş.

### 0.3 Kod tabanında iz taraması (hepsi için geçerli genel sonuç)
- **Git log:** Hiçbir commit mesajı bu skill'lerin herhangi birinin **uygulama** için kullanıldığına referans vermiyor. (`stitch` ve `ui-ux-pro-max` için çıkan commit'ler ya skill kataloğu dokümanı ya da "Stitch design reference" — skill değil, araç referansı.)
- **Skill imza dizeleri src'de aranmış** ve **bulunamamış**: `picsum.photos` (0), `grid-flow-dense` (0), `Satoshi` (0), `Cabinet Grotesk` (0), `Double-Bezel` (0), `Inter` font (0 — çıkanlar "cursor: pointer", "InterestPicker", "interface" gibi yanlış-pozitif).
- **Uyumlu olan tek şey** genel: Rosso `motion/react` kullanıyor (23 dosya) ve `layoutId` (3 dosya) — ama bu Rosso'nun **kendi** design-system'inde kanonik olarak tanımlı; skill'den geldiğine dair kanıt yok. Font seçimi (Archivo/Hanken/Fraunces) hiçbir skill'in önerdiği fontla (Geist/Satoshi/Cabinet) örtüşmüyor.
- **Sonuç:** 13 skill'in hiçbirinde "bu skill'e göre yazılmış kod" izi net değil. Görsel-üretim skill'leri için tek olası dolaylı iz `design-components/art-images/vibe-cards*` PNG'leri olabilir ama hangi skill'in ürettiği **belirsiz**.

---

## brandkit
- **Konum(lar):** `.agents/skills/brandkit/` ve `.claude/skills/brandkit/` (aynı)
- **Amaç:** Premium marka kimliği **görsel üretimi** — logo sistemleri, marka-guideline board'ları, kimlik deck'leri. Kod üretmez, imaj üretir.
- **Somut mu / soyut mu:** Kısmen somut (3×3 panel sistemi, layout listeleri, palet örnekleri, prompt şablonu) ama tümü **görsel prompt disiplini**; UI token'ı / komponent kuralı vermez.
- **Rosso'da kullanım izi:** belirsiz (Rosso marka-kiti üretmiyor; `vibe-cards` görselleriyle dolaylı ilişki olabilir ama kanıt yok)
- **rosso-design-system.md ile ilişkisi:** ilgisiz (farklı iş — brand board görseli, ürün UI değil)
- **Önerim (sadece gözlem):** Rosso'nun günlük UI işi için muhtemelen gereksiz gibi duruyor; yalnızca ara sıra marka görseli üretimi için tutulabilir.

## design-taste-frontend
- **Konum(lar):** `.agents/skills/design-taste-frontend/` ve `.claude/skills/design-taste-frontend/` (aynı)
- **Amaç:** Landing page / portföy / redesign için "anti-slop" frontend skill'i (v2). Brief okuma, üç dial (VARIANCE/MOTION/DENSITY), gerçek design-system seçimi, çok kapsamlı pre-flight kontrol listesi.
- **Somut mu / soyut mu:** Çok somut — Tailwind v4, `motion/react`, `min-h-[100dvh]`, ikon kütüphaneleri, em-dash yasağı, hero disiplini vb. yüzlerce kesin kural. Frontend skill'leri içinde **en olgun/kapsamlı** olanı.
- **Rosso'da kullanım izi:** yok (net commit/kod izi yok); ruhen uyumlu ama izole edilebilir imzası src'de bulunamadı
- **rosso-design-system.md ile ilişkisi:** çoğunlukla uyumlu, **bir noktada çelişiyor** — bu skill `Fraunces` ve `Instrument_Serif`'i "varsayılan display serif olarak YASAK" ilan ediyor; Rosso ise anlatı katmanında (recap/journey) **Fraunces bold italic'i kanonik olarak zorunlu** kılıyor. Genel anti-slop/dark-mode/motion felsefesi ise örtüşüyor.
- **Önerim (sadece gözlem):** Konsolide "rosso-frontend" skill'i için **en değerli kaynak metin** gibi duruyor; ama Fraunces yasağı gibi Rosso'yla çelişen maddeleri ayıklanmalı.

## design-taste-frontend-v1
- **Konum(lar):** `.agents/skills/design-taste-frontend-v1/` ve `.claude/skills/design-taste-frontend-v1/` (aynı)
- **Amaç:** Yukarıdaki skill'in **eski v1 sürümü**; kendi açıklaması "geriye dönük uyumluluk için saklanıyor, güncel varsayılan v2" diyor.
- **Somut mu / soyut mu:** Somut ama v2'nin daha kısa/eski hâli (aynı dial mantığı, Framer Motion, "Motion-Engine Bento" bölümü). v2'de olan em-dash yasağı, premium-palet yasağı gibi olgun kurallar burada **yok**.
- **Rosso'da kullanım izi:** yok
- **rosso-design-system.md ile ilişkisi:** v2 ile aynı ilişki (uyumlu, `Inter` yasağı vb.), ama v2'nin gelişmiş hâli olduğu için **kendisi v2'ye göre gereksiz tekrar**
- **Önerim (sadece gözlem):** v2 varken muhtemelen gereksiz gibi duruyor (kendi açıklaması bile "yalnızca birebir geriye-uyumluluk için" diyor).

## gpt-taste
- **Konum(lar):** `.agents/skills/gpt-taste/` ve `.claude/skills/gpt-taste/` (aynı)
- **Amaç:** "Awwwards-level" GSAP-ağırlıklı motion mühendisliği; Python-simüle randomizasyon, AIDA yapısı, 2-3 satır hero, gapless bento.
- **Somut mu / soyut mu:** Somut ama dar odaklı — GSAP scroll pinning/stacking/scrubbing, `grid-flow-dense`, meta-label yasağı. Motion kütüphanesi olarak **GSAP** dayatıyor.
- **Rosso'da kullanım izi:** yok (Rosso motion için **GSAP değil `motion/react`/Framer Motion** kullanıyor — `grid-flow-dense` src'de 0 sonuç)
- **rosso-design-system.md ile ilişkisi:** kısmen çelişiyor — motion aracı farklı (GSAP vs Framer Motion); "Inter yasak / Satoshi-Cabinet" font tercihi Rosso'nun Archivo/Hanken'iyle uyuşmuyor. Anti-slop felsefesi ortak.
- **Önerim (sadece gözlem):** Yalnızca GSAP-ağırlıklı özel bir sinematik landing bölümü yapılırsa değerli; genel Rosso işi için muhtemelen gereksiz gibi duruyor. (Rehber dokümanı bunu "IdentityMarquee gibi bölümler için nokta atışı" diye konumlandırmış — yani niş.)

## high-end-visual-design
- **Konum(lar):** `.agents/skills/high-end-visual-design/` ve `.claude/skills/high-end-visual-design/` (aynı)
- **Amaç:** "$150k ajans işi" hissi veren premium UI; Double-Bezel nested kartlar, button-in-button, magnetic hover, fluid island nav.
- **Somut mu / soyut mu:** Somut — banned fonts/icons/shadows listesi, nested radius matematiği, cubic-bezier motion, pre-output checklist.
- **Rosso'da kullanım izi:** yok (`Double-Bezel` imzası src'de 0)
- **rosso-design-system.md ile ilişkisi:** kısmen uyumlu — glassmorphism/glow/derinlik ve "AI slop yasak" felsefesi Rosso'nun Liquid Glass diliyle **ruhen örtüşüyor**; ama somut teknikler (double-bezel, Clash Display/PP Editorial fontları) Rosso token'larıyla birebir uyuşmuyor.
- **Önerim (sadece gözlem):** Emin değilim — felsefesi Rosso'ya yakın ama Rosso zaten kendi Liquid Glass/glow spec'ini kanonikleştirmiş, bu skill onun yerine geçmez. İlham kaynağı olarak tutulabilir.

## image-to-code
- **Konum(lar):** `.agents/skills/image-to-code/` ve `.claude/skills/image-to-code/` (aynı)
- **Amaç:** "Önce görsel üret → derin analiz et → sonra frontend kodla" iş akışı (Codex için optimize). Görsel = tasarım kaynağı.
- **Somut mu / soyut mu:** Somut ama çoğu **iş akışı/süreç disiplini** (bölüm başına ayrı görsel, crop etme, hero temizliği); UI token dikte etmez.
- **Rosso'da kullanım izi:** yok
- **rosso-design-system.md ile ilişkisi:** ilgisiz (süreç skill'i; Rosso zaten yerleşik bir design-system'e sahip, image-first workflow ihtiyacı yok)
- **Önerim (sadece gözlem):** Rosso brownfield olduğu için muhtemelen gereksiz gibi duruyor (Rosso'da tasarım kaynağı zaten `docs/design/`, sıfırdan görsel-üret-sonra-kodla akışı gerekmiyor).

## imagegen-frontend-mobile
- **Konum(lar):** `.agents/skills/imagegen-frontend-mobile/` ve `.claude/skills/imagegen-frontend-mobile/` (aynı)
- **Amaç:** Premium mobil uygulama **ekran görseli** üretimi (iOS/Android, phone mockup). Kod yazmaz, imaj üretir.
- **Somut mu / soyut mu:** Çok uzun ve somut ama tümü **görsel-yön** disiplini (platform modu, safe-area, mockup framing, texture); komponent/token vermez.
- **Rosso'da kullanım izi:** belirsiz (Rosso'nun mobil uygulama planı `docs/plans/active/karar-8-mobil-uygulama.md` var ama bu skill'in kullanıldığına dair kanıt yok)
- **rosso-design-system.md ile ilişkisi:** ilgisiz (görsel üretim aracı, ürün kodu/token değil)
- **Önerim (sadece gözlem):** Mobil uygulama görselleri üretilecekse ileride faydalı olabilir; şu an kullanım izi yok, emin değilim.

## imagegen-frontend-web
- **Konum(lar):** `.agents/skills/imagegen-frontend-web/` ve `.claude/skills/imagegen-frontend-web/` (aynı)
- **Amaç:** Web landing/marketing için **bölüm-başına ayrı yatay görsel** referansı üretimi (8 bölüm → 8 görsel). Kod yazmaz.
- **Somut mu / soyut mu:** Çok somut ama **görsel art-direction** disiplini (composition anchor, background mode, hero scale, palet tutarlılığı).
- **Rosso'da kullanım izi:** belirsiz (landing için design referansı üretmiş olabilir ama net kanıt yok)
- **rosso-design-system.md ile ilişkisi:** ilgisiz (görsel referans üretir; ürünün canlı token/kod otoritesi değil)
- **Önerim (sadece gözlem):** Emin değilim — landing keşfi için ara sıra faydalı olabilir; günlük UI işi için gerekli değil.

## industrial-brutalist-ui
- **Konum(lar):** `.agents/skills/industrial-brutalist-ui/` ve `.claude/skills/industrial-brutalist-ui/` (aynı)
- **Amaç:** Ham/mekanik, İsviçre-tipografi + askeri-terminal (CRT) estetiği; veri-ağır dashboard/editorial için.
- **Somut mu / soyut mu:** Çok somut ve **çok opinionated** — sıfır border-radius, gradient/gölge/translucency yasak, mono tipografi, ASCII çerçeveler, scanline efektleri.
- **Rosso'da kullanım izi:** yok
- **rosso-design-system.md ile ilişkisi:** **doğrudan çelişiyor** — Rosso `--radius-md`/`--radius-full` (yuvarlak köşe), Liquid Glass (translucency), glow ve `--shadow-card` (gölge) kullanıyor; bu skill üçünü de **yasaklıyor**. Ayrıca `minimalist-ui` ve `high-end-visual-design` ile de çelişir (biri sıfır-radius/gölgesiz, diğerleri yumuşak/gölgeli).
- **Önerim (sadece gözlem):** Rosso için muhtemelen gereksiz gibi duruyor — estetiği Rosso'nun tam zıttı. (Rehber bunu "Apex F1" projesi için önermiş, Rosso için değil.)

## minimalist-ui
- **Konum(lar):** `.agents/skills/minimalist-ui/` ve `.claude/skills/minimalist-ui/` (aynı)
- **Amaç:** Notion-vari, sıcak monokrom + solgun pastel aksan, düz (flat) editorial arayüz.
- **Somut mu / soyut mu:** Çok somut — hex paletler, `1px solid #EAEAEA` kart kuralı, 8/12px radius, pastel tag renkleri, ağır gölge/gradient/`rounded-full` yasağı.
- **Rosso'da kullanım izi:** yok
- **rosso-design-system.md ile ilişkisi:** kısmen çelişiyor — Rosso **dark-first** (bu skill **beyaz/sıcak-bone light** varsayılan), Rosso glow/Liquid Glass kullanıyor (bu skill gradient/gölge yasak), Rosso amber accent (bu skill "yalnız solgun pastel accent"). Ortak nokta: whitespace/sadeleşme ve AI-klişe-kelime yasağı. `industrial-brutalist-ui` ve `high-end-visual-design` ile de çelişir.
- **Önerim (sadece gözlem):** Emin değilim — rehber dokümanı bunu "Rosso'nun temeli" diye önermiş **ama** varsayılan light+pastel paleti Rosso'nun dark+amber kimliğine ters; yalnızca "boşluk/sadelik felsefesi" alınıp palet Rosso'ya çevrilirse anlamlı. Ham hâliyle çelişkili.

## redesign-existing-projects
- **Konum(lar):** `.agents/skills/redesign-existing-projects/` ve `.claude/skills/redesign-existing-projects/` (aynı)
- **Amaç:** Var olan projeyi Scan→Diagnose→Fix ile premium'a yükseltme; estetik dikte etmez, **audit** yapar.
- **Somut mu / soyut mu:** Somut ama estetik-nötr — 9 kategori halinde "şunu görürsen düzelt" audit listesi (tipografi, renk, layout, state, içerik, kod kalitesi, stratejik eksikler).
- **Rosso'da kullanım izi:** yok (net iz yok) — ama işlevsel olarak Rosso'nun brownfield doğasına en uygun olan
- **rosso-design-system.md ile ilişkisi:** uyumlu (estetik-nötr süreç katmanı; Rosso'nun mevcut token/kurallarını bozmadan üstüne çalışabilir — CURSOR.mdc'deki "sıfır regresyon / brownfield" ruhuyla örtüşür)
- **Önerim (sadece gözlem):** Korunmalı gibi duruyor — Rosso aktif üretimde bir "ağaç" olduğu için audit/yükseltme skill'i en mantıklı katman. Diğer estetik skiller'le birlikte de çalışabilir (çelişmez).

## stitch-design-taste
- **Konum(lar):** `.agents/skills/stitch-design-taste/` ve `.claude/skills/stitch-design-taste/` (aynı)
- **Amaç:** Google Stitch için `DESIGN.md` **üretici** meta-skill; dial-bazlı (Variance/Motion/Density) semantik tasarım sistemi dosyası çıkarır.
- **Somut mu / soyut mu:** Somut ama meta — çıktı şablonu + anti-pattern listesi. Kendi başına UI üretmez, başka araca beslenecek doküman üretir.
- **Rosso'da kullanım izi:** belirsiz — bir commit (`be68c9c`) "from Stitch design reference" diyor, ama bu **Stitch aracının** referans alınması; **bu skill'in** kullanıldığı kesin değil
- **rosso-design-system.md ile ilişkisi:** işlevsel olarak **örtüşür/gereksizleşir** — Rosso'nun zaten canlı, kod-senkron `rosso-design-system.md`'si var; ayrı bir `DESIGN.md` üretmek ikinci bir otorite yaratır (tek-otorite ilkesine ters). İçerik felsefesi (anti-slop, Inter yasak, pure-black yok) uyumlu.
- **Önerim (sadece gözlem):** Emin değilim — yalnızca Google Stitch ile çalışılacaksa anlamlı; Rosso'nun kendi design-system'i varken günlük iş için muhtemelen gereksiz.

## ui-ux-pro-max
- **Konum(lar):** **YALNIZCA** `.claude/skills/ui-ux-pro-max/` (`.agents/skills`'te YOK — bu skill'de iki klasör arasında fark var)
- **Amaç:** Bir **CLI arama/veritabanı aracı** (Python script gerektirir) — 67 stil, 96 palet, 57 font ikilisi, 25 grafik, 13 stack. Estetik dikte etmez, öneri üretir.
- **Somut mu / soyut mu:** Somut ama araç-tipi — `python3 search.py ... --design-system` gibi komutlar + genel a11y/touch/layout kontrol listeleri. Çalışması için Python + skill'in kendi script'leri gerekiyor.
- **Rosso'da kullanım izi:** yok (çıkan commit'ler skill kataloğu dokümanına ait, uygulamaya değil; Python script'inin çalıştırıldığına dair iz yok)
- **rosso-design-system.md ile ilişkisi:** ilgisiz/besleyici — keşif/brainstorm aracı, estetik-nötr; Rosso'nun otoritesiyle çelişmez ama onu da bilmiyor
- **Önerim (sadece gözlem):** Emin değilim — keşif aşamasında faydalı olabilir ama Python script bağımlılığı ve Rosso'nun zaten yerleşik design-system'i düşünülünce günlük işte gereksiz kalabilir. (Tek klasörde olması da "yarım kurulmuş" izlenimi veriyor.)

---

## docs/design/ içeriği (Rosso'nun sabit otoritesi)

### `docs/design/README.md`
`docs/design/` klasörünün haritası. Otorite sırasını net veriyor:
1. `rosso-design-system.md` (proje-özel), 2. `foundations/`, 3. `styles/`+`tokens/`+`references/`, 4. kökteki evrensel ilkeler. Ayrıca klasör içinde **bilinçli yinelenen kopyalar** olduğunu belgeliyor (`colours/` ↔ `references/`, `systems/` ↔ `design.md/` vb.).

### `docs/design/rosso-design-system.md`
Rosso'nun **canlı, kod ile senkron** tasarım anayasası. Öne çıkanlar:
- **Kimlik:** dark-first, "Hi-Fi/veri-laboratuvarı + müzik platformu" çift kişilik, "AI slop kesinlikle yasak".
- **Renk:** 60-30-10; `--color-accent: #F59E0B` (amber) kanonik production accent; saf siyah/beyaz yasak; platform kaynak renkleri yalnız küçük rozette.
- **Tipografi:** Archivo (display) + Hanken Grotesk (body) + Geist Mono (sayı/teknik) + **Fraunces** (yalnız recap/journey anlatı katmanı, bold italic).
- **Layout:** 8pt iskelet + asimetrik Bento; **3 eşit kart yasağı**; iki yoğunluk modu (Canvas vs Index).
- **Yüzey:** Liquid Glass (translucency + inner border + glow), skeuomorphic press.
- **Motion:** Framer Motion `layoutId` pill, kanonik spring `{stiffness:380, damping:34}`.
- **Kritik ilke:** "Kullanıcının doğrudan UI notu bu dosyadaki her kuraldan daha otoritedir." Yani tek-otorite, canlı, koda bağlı bir belge.

### Skill'lerin `rosso-design-system.md` ile toplu ilişkisi

| İlişki | Skiller |
|---|---|
| **Doğrudan çelişiyor** | `industrial-brutalist-ui` (sıfır-radius/gölge/gradient/glass yasağı ↔ Rosso hepsini kullanıyor) |
| **Kısmen çelişiyor** | `minimalist-ui` (light+pastel ↔ Rosso dark+amber+glow), `gpt-taste` (GSAP + Satoshi/Cabinet ↔ Rosso Framer Motion + Archivo/Hanken), `design-taste-frontend` (Fraunces yasağı ↔ Rosso Fraunces zorunlu — ama sadece bu madde) |
| **Ruhen uyumlu (ama genel şablon)** | `design-taste-frontend`, `high-end-visual-design` (anti-slop, dark, motion/react, glow felsefesi) |
| **Uyumlu / estetik-nötr** | `redesign-existing-projects`, `ui-ux-pro-max` |
| **İlgisiz (görsel-üretim / meta)** | `brandkit`, `image-to-code`, `imagegen-frontend-mobile`, `imagegen-frontend-web`, `stitch-design-taste` |

**Skiller arası en büyük çelişki:** `industrial-brutalist-ui` ↔ `minimalist-ui` ↔ `high-end-visual-design`. Üçü de aktifken tutarsız kural verir: brutalist "sıfır radius, gölge/gradient yasak, mono, uppercase"; minimalist "yumuşak radius, pastel, düz, uppercase-yok, ağır gölge yasak ama gölge var"; high-end "büyük radius, diffused gölge zorunlu, glassmorphism/glow". Rosso'nun kendi rehberi (`tasarim-skilleri-rehberi.md`) da zaten "estetik-yön skillerinden aynı anda **sadece biri** aktif olmalı" diyerek bu çelişkiyi teyit ediyor.

---

## Genel Özet

**Kaç skill "gerçekten kullanılıyor" görünüyor:**
- **Net kod/commit izi olan: 0.** 13 skill'in hiçbirinin Rosso kod tabanında doğrulanabilir bir uygulama izi yok. Git log temiz, skill imza dizeleri (`picsum.photos`, `Double-Bezel`, `grid-flow-dense`, `Satoshi` vb.) src'de bulunamadı.
- **Dolaylı/belirsiz iz olan: ~3-4** — görsel-üretim skill'leri (`brandkit`, `imagegen-frontend-web/mobile`) `vibe-cards` PNG'leriyle *olası* ilişkili; `stitch-design-taste` bir "Stitch reference" commit'iyle *olası* ilişkili. Hiçbiri kanıtlı değil.

**Kaç tanesi "hiç iz yok":**
- Kesin iz-yok olarak en net olanlar: `image-to-code`, `industrial-brutalist-ui`, `design-taste-frontend-v1`, `gpt-taste`, `ui-ux-pro-max`. Kalanlar da fiilen iz-yok, sadece bazılarında "belki" payı var.

**En çok çelişenler (birbiriyle):**
- `industrial-brutalist-ui` ↔ `minimalist-ui` ↔ `high-end-visual-design` üçlüsü (radius, gölge, gradient, glassmorphism, font konularında birbirini geçersiz kılıyor).
- Rosso'yla en çok çelişen tek skill: `industrial-brutalist-ui` (doğrudan zıt estetik).

**Büyük resim (gözlem):**
- Bu 13 skill, Rosso için seçilmiş görünmüyor; büyük olasılıkla bir kişisel starter/portföy kitinden **toptan** kopyalanmış (kanıt: `tasarim-skilleri-rehberi.md` bunları Apex/Obsession/EVEREST/FinPilot gibi **başka projeler** için konumlandırıyor; skill'lerde hiç "Rosso" geçmiyor; hepsi iki klasörde birebir çift kayıtlı).
- Rosso'nun **gerçek** frontend otoritesi tektir ve canlıdır: `docs/design/rosso-design-system.md` + `docs/design/` klasörü. Skiller bunun ne yerine geçer ne de onu bilir.
- Konsolidasyon açısından en "hammadde değeri" olan metin `design-taste-frontend` (v2); estetik-nötr süreç değeri olan ise `redesign-existing-projects`. Geri kalanlar ya çelişiyor, ya görsel-üretim (kod-dışı), ya da tekrar/meta.

> **Not:** Yukarıdaki "öneri" satırları yalnızca gözlemdir. Silme/taşıma/birleştirme kararı Efendim'e aittir; bu rapor hiçbir dosyaya dokunmadı.
