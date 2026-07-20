# Katman design.md'leri + docs/design Yeniden Yapılandırma + Skill Mimarisi

> **Kaynak:** Efendim'in 2026-07-20 talimatları. **Durum:** ⬜ Plan hazır,
> uygulama onay bekliyor. Efendim: *"bu benim için en önemli klasör çünkü amacı
> o harika frontendi oluşturabilmek."*
>
> **Planın kalbi FAZ D0:** beş UI katmanının kendi `design.md` anayasası.
> Her frontend işi ait olduğu katmanın design.md'sine uyar; **skill kullanılsa
> bile skill ona biat eder.** Diğer beş faz bu temele dayanır.

---

## Teşhis — şikâyet doğru, tanı farklıydı

Efendim: *"skills-eski klasöründeki o kendini kanıtlamış skilleri öldürdük,
frontend işlerimizdeki kalite düştü."*

**Ölçüm sonucu (project rules §1.5 — varsayma, ölç):** Skiller **ÖLMEDİ.**
`~/local/skills/` altında **35 skill canlı ve çalışır**, `ui-ux-pro-max`
dahil. `archive/skills-eski/` yalnız projeye yerel bir kopyanın arşivi.

**Gerçek kök neden:** `rosso-frontend/SKILL.md` satır 79-86 —
*"Bilinçli devre dışı: `design-taste-frontend`, `gpt-taste`,
`high-end-visual-design`, `industrial-brutalist-ui`, `minimalist-ui`,
`stitch-design-taste`, `image-to-code`, `imagegen-frontend-*`, `brandkit`,
`ui-ux-pro-max`, `redesign-existing-projects` kullanımdan kaldırıldı...
Rosso frontend işi için tek geçerli kaynak bu skill + docs/design'dır."*

Skill kendini **tek otorite** ilan edip diğerlerine yasak koymuş. Jarvis her UI
işinde bu skill'i açıp yasağı okuyor, güçlü araçlara hiç uzanmıyordu.
**Kayıp yok — kaldırılacak bir duvar var.**

---

## Hedef mimari (Efendim'in kararı)

| Bileşen | Yeni rolü |
|---|---|
| **5 katman `design.md`** | ★ **BAĞLAYICI ANAYASA** — her frontend işi ait olduğu katmanın design.md'sine UYAR. Skill kullanılsa bile **skill buna biat eder.** |
| `rosso-frontend` skill | ❌ tek otorite → ✅ **MÜFETTİŞ**. İş bitince "katmanın design.md'sine uygun mu?" denetler. |
| Genel skiller (35 adet) | ✅ **SERBEST** — göreve göre seçilir, ama design.md'yi ezemez |
| `docs/design/` diğer dosyalar | ✅ **KAYNAK KÜTÜPHANESİ** — stil/teknik detayı buradan beslenir |
| Yeni skill | ❌ **YOK** (Efendim: "var olanlar yeterli") |
| Yönlendirme | ✅ project rules'de katman→design.md + görev→skill eşlemesi |

**Otorite sırası (kesin):**
```
kod  >  katmanın design.md'si  >  rosso-design-system.md  >  stiller/teknik dosyaları  >  genel skiller
```

**Efendim'in çalışma beklentisi:** *"ben bir frontend işi verdiğimde bunu
otomatik olarak uygun skilleri kullanarak design klasörü içeriğinden
yararlanarak yapmanı istiyorum."* → Jarvis sormadan: hangi katman? → o
design.md'yi oku → uygun skill(ler)i seç → uygula → müfettişle denetle.

---

## FAZ D0 — 🔴 BEŞ KATMAN `design.md` (planın kalbi, ÖNCE bu)

Efendim (2026-07-20): *"Rosso'da 4 temel UI katmanı var... Bu 4 katmanın da
kendi design.md dokümanları olmasını istiyorum. Bunlar project rules'de olmalı, her
frontend işinde hangi katmanda iş yapılıyorsa o katmanın design.md'sine uygun iş
yapılmalı, **skill kullanılsa da buna biat etmeli.**"* + mobil için beşincisi.

**Mevcut `design.md` SİLİNİR** — `archive/tasarim/design.md`'de duran eski
sürüm otorite değildir, sıfırdan kurgulanıyor.

### Beş katman

| # | Katman | Kapsam | Karakter |
|---|---|---|---|
| 1 | **Dashboard** | dashboard, taste, playlists, data, settings, sosyal (keşif/mesajlar/profil) | Çapa katman. Hem **sosyal medya** hem **müzik** → Instagram + Spotify aşinalığı |
| 2 | **Recap & Journey** | `recap/[period]` story-deck ekranları + `/journey` (⚠ `/recap` liste sayfası DEĞİL — o Dashboard) | Anlatı/sinematik. Tam viewport, görsel-ağır |
| 3 | **Admin** | `apps/admin` (ayrı servis) | Operasyon. Ürün amber'i YASAK, ops-teal |
| 4 | **Landing / Marketing** | `/`, `/pricing`, `/blog`, `/help`, hukuki sayfalar | İkna + güven. Tek imza vurgusu |
| 5 | **Mobil (V1)** | `apps/mobile` (Expo) — henüz kod yok | Web'in kopyası değil; platform-native. `05-mobil-v1-teknik-plan.md` ile bağlanır |

### Yöntem — çıkarım, icat değil

Efendim: *"her katman için projede benim birebir söylediklerimi analiz eder,
hepsi için oradan çıkarım yaparsın çünkü hepsi için diyeceğimi dedim, illa ki
bulursun."*

- [ ] **Kanıt topla** (project rules §1.5 — varsayma, ölç): `logs/` (30 günlük
      kayıt, Efendim'in birebir cümleleri), `docs/design/*`, `vision/*`,
      `archive/tasarim/design.md`, `rosso-frontend/references/*`, canlı kod
      (`src/app/**`, `*.module.css`, `apps/admin`).
- [ ] Her katman için Efendim'in **birebir sözlerini** çıkar ve design.md'de
      alıntıla — karar "Jarvis öyle uygun gördü" değil, "Efendim şunu demişti"
      olarak gerekçelendirilsin.
- [ ] Katmanın **amacı/içeriği/felsefesi** analiz edilir; ona uygun tasarım
      stilleri (`stiller/`) incelenip **karması** çıkarılır — Efendim:
      *"her katman için uygun dizayn stilleri incelenip onların karması
      çıkarılabilir, daha iyi ve tutarlı bir kural seti için."*

### Her design.md'nin zorunlu içeriği

Efendim'in saydığı temeller + katman karması:
```
# <Katman> — design.md
## Katmanın kimliği     amaç, içerik, felsefe, kime hitap ediyor
## Efendim'in sözleri   birebir alıntılar (kararların dayanağı)
## Stil karması         hangi stiller, hangi oranda (stiller/ dosyalarına atıf)
## Renk                 palet + accent + kontrast kuralları
## Tipografi            font rolleri, ölçek, ağırlık, imza
## Layout               grid, yoğunluk, boşluk, 8pt disiplini
## Bileşen temelleri    kart köşe yuvarlama (radius), border, separator
## Kontrast             metin/arka plan oranları (WCAG + APCA)
## Motion               transition süreleri, easing, spring, reduced-motion
## Efekt & gölge        blur, glow, elevation, glass dozu
## DO / DON'T           katmana özel yasaklar ve zorunluluklar
## Sızma yasağı         bu katmanın imzası hangi katmana geçmez
```

### 🔴 Palet & font kararları — Efendim yetki devretti

Efendim: *"renk paletlerimizden tam memnun değilim, green-butter için turuncu
pek içimi açmadı mesela, öyle istemiş olsam da. Green ve butter ikisi yan yana
güzel renkler ama **dashboard ekranlarındaki kullanımı iyi değil.** Diğer
paletler için de geçerli bu, font seçimleri de öyle, o yüzden **sana bırakıyorum
kararları.**"*

- [ ] Mevcut paletleri (`tokens/colour-palettes.md`, 837 satır) katman katman
      denetle — özellikle **green-butter + amber accent** kombinasyonunu.
      Sorun teşhis edilip **gerekçeli** yeni öneri sunulur.
- [ ] Font seçimleri aynı şekilde denetlenir (Archivo/Hanken/Geist/Fraunces).
- [ ] **Kod değişmez** — bu faz yalnız doküman. Efendim: *"zaten koda dökmeden
      ben hepsini inceleyeceğim için sorun yok, burada özgürsün."*
      Palet/font değişikliği önerilir, Efendim onaylarsa AYRI bir uygulama turu.

### Dashboard'a özel not (Efendim'in açık talimatı)

*"Dashboard hem sosyal medya hem müzik olduğu için **Instagram ve Spotify
aşinalığı** istiyorum. Kullanışlılık, UX anlamında — ve **kopyalama değil,
özgün kalmaya devam edeceğiz.**"*
→ Alışkanlık transferi (kullanıcı nereye dokunacağını bilsin), görsel taklit
değil. Bu ayrım design.md'de açıkça yazılır.

### Nereye konur, nasıl bağlanır

- [ ] Dosyalar: `docs/design/katmanlar/<katman>-design.md` (5 dosya).
- [ ] **project rules'ye katman→design.md tablosu** — her frontend işinde önce
      "hangi katmandayım?" sorulur, o dosya okunur.
- [ ] `rosso-frontend` müfettişi (FAZ D3) denetimini bu dosyalara göre yapar.
- [ ] Mobil design.md ↔ `plans/05-mobil-v1-teknik-plan.md` çift yönlü atıf.
- [ ] `rosso-design-system.md` ile çelişki taranır; çelişki varsa Efendim'e
      bildirilir, tek otoritede birleştirilir (project rules §7).

## FAZ D1 — Klasör yapısı: 11 alt klasör → 4

Mevcut: `colours/ design-techniques/ foundations/ references/ research/
styles/ systems/ tokens/ trends/ typography/` + kökte 4 dosya = 36 dosya.

```
docs/design/
├── README.md          harita + hangi katman → hangi design.md → hangi skill
├── katmanlar/         ★ 5 design.md — BAĞLAYICI (FAZ D0)
│                        dashboard · recap-journey · admin · landing · mobil
├── rosso-kimligi/     Rosso'ya ÖZEL taban: design-system, token, palet, tipografi
├── stiller/           10 stil dosyası (uygulanabilir formata yeniden yazılmış)
├── teknik/            uygulama teknikleri: blur, loading, motion, kurulum
└── referans/          dış referans: Encore, UI ekran spec, trend, UX yasaları
```

**Okuma sırası (her frontend işinde):**
`katmanlar/<katman>-design.md` → gerekiyorsa `stiller/` + `teknik/` →
uygulama → `rosso-frontend` müfettişi.

- [ ] 4 klasör kur, 36 dosyayı sınıflandır.
- [ ] Dosya adları içeriği anlatsın (sayı öneki YOK — o yalnız `plans/` için).
- [ ] Değeri kalmayan/çakışan dosyaları `archive/tasarim/`'e taşı
      (aday: `research/tasarim-ilkeleri-research.md` — kendi başlığında
      *"kanonik tasarım kaynağı değildir"* diyor; `foundations/` vs `systems/`
      çakışması ölçülecek).

### D1.1 — "Karar + seçenek havuzu" birleştirmesi (Efendim'in tespiti)

Efendim: *"renk eşleşmeleri, font seçimleri vs. dökümanları için bu böyle...
typography klasöründe üç döküman var, ikisi seçenek sunmak için biri Rosso'nun
tipografisi için, bunlar bile zaten birleştirilebilir."*

**Ölçüldü — desen doğrulandı:** her konuda bir "Rosso'nun kararı" dosyası +
yanında bir "seçenek havuzu" duruyor:

| Konu | Karar dosyası (otorite) | Seçenek havuzu (birleşecek) |
|---|---|---|
| Tipografi | `typography.md` (267 satır, *"TEK tipografi referansı"*) | `best-font-pairings.md` (57) + `cinematic-fonts-reference.md` (77) |
| Renk | `colour-palettes.md` (837 satır, *"Tek otorite"*) | `best-colour-combos.md` (211) |

- [ ] Seçenek havuzları, karar dosyasının içine **"Havuz / Seçenekler"**
      bölümü olarak taşınır. Karar kısmı üstte (bağlayıcı), havuz altta
      (ilham — *"yeni bir font/palet gerekirse buradan seç"*).
- [ ] Havuz dosyaları silinmez, birleşme sonrası `archive/tasarim/`'e taşınır.
- [ ] **İlke (kalıcı):** Ayrı dosya olmayı hak etmeyen içerik, ait olduğu
      dosyaya bölüm olarak girer. Yeni dosya açmak varsayılan DEĞİL.

## FAZ D2 — 🔴 10 stil dosyası yeniden yazımı (işin ASIL kısmı)

**Sorun ölçüldü:** Dosyalar akademik rapor formatında.
- `Card-Based UI System` (11 satır): tek paragrafa sıkışmış, `\#\#\#\#` bozuk
  kaçış karakterleri, Apple Watch / Google Wallet gibi **Rosso'yla ilgisiz**
  içerik dolu. En kötü durumdaki dosya.
- `Bento Grid` (105 satır): okunabilir ama ~%60'ı felsefe/tarihçe (Japon bento
  geleneği, "Ma" kavramı, WWDC 2023). Kod yazarken uygulanabilir kural çıkarmak zor.

**Efendim'in kararı: AGRESİF yeniden yazım.**

**⚠ EN KRİTİK KURAL (Efendim, 2026-07-20): Stil TAM GÜCÜYLE yazılır.**
> *"Her dizayn stilini yansıtabilmemiz lazım, aksi halde kullanmamızın anlamı
> yok. Ben zaten 'ya burada glassmorphism istiyordum, çok glassmorphism olmuş'
> demem."*

Yani: dosya, o stili **tam gücüyle uygulayabilmek** için yazılır. Rosso'da bugün
nerede kullanıldığına göre KISITLANMAZ. Efendim "burası glassmorphism olsun"
dediğinde dosya stilin TAMAMINI verebilmeli — proje bugün o stili hiç
kullanmıyor olsa bile. "Fazla olmuş" endişesiyle stil sulandırılmaz.

**"Rosso bağlamı" = "Rosso'da bu stil NASIL uygulanır"** (hangi token, hangi
katman, hangi font ile) — *"Rosso'da şu an nerede var"* DEĞİL. Kod arkeolojisi
gerekmez; token/katman uyumu yeterli.

Her stil dosyası şu iskelete dönüşür:
```
# <Stil Adı> — Rosso Uygulama Rehberi
## Özü            (stili stil yapan 3-5 çekirdek karar — sulandırılmadan)
## Somut değerler (px, ms, oran, easing, blur, opacity — tablo, TAM aralık)
## CSS / Tailwind (kopyalanabilir, Rosso token'larıyla yazılmış)
## Varyasyonlar   (hafif → tam güç: stilin ne kadar ileri gidebileceği)
## DO / DON'T
## Rosso'da uygulama  (hangi token/katman/font ile kurulur; çakışma uyarısı)
```
ÇIKAR: felsefe, tarihçe, akademik atıf, Rosso'yla ilgisiz platform detayı
(Apple Watch, Google Wallet…), tekrar.

- [ ] 10 dosya tek tek yeniden yazılır. **Satır sayısı hedefi YOK** — stilin
      tam gücü neyi gerektiriyorsa o kadar. Kısaltmak amaç değil,
      *uygulanabilirlik* amaç.
- [ ] Orijinaller `archive/tasarim/stil-raporlari-orijinal/`'e taşınır (silinmez).
- [ ] "Varyasyonlar" bölümü zorunlu: stilin **hafif** ve **tam güç** hâlleri
      ayrı ayrı verilir ki Efendim istediği dozu seçebilsin.
- [ ] Token/katman iddiaları `rosso-design-system.md` ile tutarlı olmalı
      (uydurma token adı yazılmaz) — ama "şu dosyada canlı" arkeolojisi GEREKMEZ.

## FAZ D3 — `rosso-frontend` → müfettiş

- [ ] **Yasak listesi SİLİNİR** (satır 79-86) — kalite düşüşünün kök nedeni.
- [ ] Skill yeniden yazılır: baştan dayatan "router" değil, **sonda denetleyen
      müfettiş**. Estetiği artık skill değil **katmanın design.md'si** tanımlar.
- [ ] Yeni bölüm: **denetim kontrol listesi** — iş bitince çalıştırılır ve
      ölçüt **katmanın design.md'sidir**: renk/token, tipografi imzası, radius,
      kontrast, motion, efekt dozu, 8pt, a11y, **sızma yasağı**, AI-slop yok.
- [ ] Skill'in kendi `references/*.md` dosyaları (5 adet, katman detayı içerir)
      → içerikleri FAZ D0'da `katmanlar/*-design.md`'ye taşınır; skill artık
      **`docs/design/katmanlar/`'a işaret eder**, kendi kopyasını taşımaz
      (tek doğruluk kaynağı — senkronsuzluk riski biter).

## FAZ D4 — project rules skill+doküman yönlendirme kuralı

Efendim: *"her skillin yetenek ve özel uygulama alanına göre belirlenmeli.
Her iş için bir veya birden fazla skill farklı görevlerde kullanılabilir."*

- [ ] project rules'ye **katman → design.md** tablosu (BAĞLAYICI) + **görev → skill**
      eşlemesi (araç seçimi). Taslak — uygulama sırasında skill açıklamaları
      okunarak kesinleşir, **uydurma skill adı yazılmaz**:

| Katman (nerede çalışıyorum) | ★ ÖNCE OKU (bağlayıcı) | Araç: skill(ler) |
|---|---|---|
| Dashboard / sosyal / taste | `katmanlar/dashboard-design.md` | `ui-ux-pro-max` |
| Recap & Journey ekranları | `katmanlar/recap-journey-design.md` | `design-taste-frontend` |
| Admin paneli | `katmanlar/admin-design.md` | `ui-ux-pro-max` |
| Landing / pricing / blog | `katmanlar/landing-design.md` | `design-taste-frontend` + `high-end-visual-design` |
| Mobil (Expo) | `katmanlar/mobil-design.md` | `react-native-skills` |
| — (yardımcı) erişilebilirlik | — | `accesslint-scan` · `web-design-guidelines` |
| — (yardımcı) mevcut UI yükseltme | katmanın design.md'si | `redesign-existing-projects` |
| **HER İŞİN SONUNDA** | **katmanın design.md'si** | **`rosso-frontend` (müfettiş)** |

- [ ] Kural 1: *"Skill kullanılsa bile **katmanın design.md'si bağlayıcıdır** —
      skill onu ezemez, ona biat eder."* (Efendim'in birebir talebi.)
- [ ] Kural 2: *"Stil adı geçen her işte (bento, glassmorphism, swiss,
      editorial…) `docs/design/stiller/` içindeki ilgili dosya OKUNUR."*
- [ ] Kural 3: *"Katman belirsizse **Dashboard** varsayılır (çapa katman)."*

## FAZ D5 — 🔴 Günlük otomatik `docs/design/` sindirimi (KRİTİK, kalıcı süreç)

Efendim (2026-07-20): *"Ben Instagram'da falan dolaşırken karşıma güzel
içerikler, UI/UX fikirleri çıkıyor, bunları md hâline getirip design klasörüne
ekliyorum. **Ben söylemesem bile her gün otomatik olarak taranıp** yeni eklenmiş
dokümanlar içeriği okunup düzenlenmeli, uygun yere taşınmalı, uygun şekilde
isimlendirilmeli, uygun biçimde referanslara veya skillere dâhil olmalı."*

**Bu bir tek-seferlik iş değil, KALICI BİR ALIŞKANLIK.** Efendim ham malzemeyi
(Instagram/X/dribbble'dan derlenmiş md) klasöre atar; Jarvis onu sindirir.
İşlenmemiş dosya birikirse klasör çöplüğe döner — bu fazın amacı bunu önlemek.

### Tetikleme
- **Her oturum başında** (Efendim söylemese bile): `docs/design/` altında
  son işlemeden sonra değişmiş/eklenmiş dosya var mı — kontrol et.
- Efendim "yeni doküman ekledim" derse: hemen çalıştır.

### Sindirim akışı (her yeni dosya için)
1. **OKU** — içeriği tam oku, ne olduğunu anla (stil mi, teknik mi, renk mi,
   tipografi mi, referans mı?).
2. **KARAR: yeni dosya mı, mevcut dosyaya bölüm mü?**
   → **Varsayılan: mevcut dosyaya bölüm olarak ekle.** Yeni dosya yalnız
   içerik gerçekten bağımsız bir konu ise (yeni bir stil, yeni bir teknik).
   Efendim: *"bazı dosyaların içeriğini okuyunca 'ya bu zaten bu dokümanın
   içeriğinde, direkt oraya bir kısım olarak eklenebilir' diyebilirsin."*
   - Yeni renk kombinasyonu → `rosso-kimligi/renk-paleti.md` havuz bölümü
   - Yeni font eşleşmesi → `rosso-kimligi/tipografi.md` havuz bölümü
   - Yeni tasarım tekniği → `teknik/` altında yeni dosya
   - Yeni tasarım stili → `stiller/` altında yeni dosya (D2 iskeletiyle)
   - Genel ilham/trend → `referans/trendler.md` bölümü
3. **YENİDEN YAZ** — D2 formatına çevir: felsefe çıkar, somut değer + kod
   örneği + DO/DON'T + Rosso'da nasıl uygulanır. **Tam güç kuralı geçerli.**
4. **ADLANDIR** — ad içeriği anlatsın (`IMG_2847.md` ❌ → `kinetik-tipografi.md` ✓).
5. **BAĞLA** — `docs/design/README.md` haritasına ekle; yeni bir stil/teknikse
   project rules skill→doküman eşleme tablosuna satır ekle (FAZ D4).
6. **HAM DOSYAYI ARŞİVLE** — orijinal `archive/tasarim/ham-ilham/`'a taşınır
   (silinmez — Efendim'in özgün derlemesi).
7. **LOGLA** — `logs/` günlük dosyasına "şu doküman sindirildi, şuraya gitti".

### Kural project rules'ye kazınır
`§1 Her Zaman Kendiliğimden Yaptıklarım` listesine madde eklenir:
> **`docs/design/`'ı sindiririm.** Her oturum başında yeni/değişmiş tasarım
> dokümanı var mı bakarım; varsa okur, doğru yere taşır, uygun formata çevirir,
> haritaya + skill eşlemesine bağlarım. Efendim'in söylemesini beklemem.

- [ ] Sindirim akışını project rules §1'e madde olarak ekle.
- [ ] `docs/design/README.md`'ye "Yeni doküman eklendiğinde" bölümü yaz
      (Efendim ham dosyayı nereye atarsa atsın, akış aynı çalışır).
- [ ] `archive/tasarim/ham-ilham/` klasörünü kur.
- [ ] **Bu turda mevcut işlenmemiş dosya var mı** — ilk sindirim turunu şimdi
      çalıştır (D1/D2 zaten bunu kapsıyor, ama kalıcı süreç olarak da işaretle).

## Verification

- **FAZ D0 (en kritik):**
  - Her design.md için: *"Efendim bu katmanda 'şunu yap' dese, bu dosya tek
    başına yeter mi?"* — renk, font, layout, radius, kontrast, motion, efekt
    hepsi somut değerle yazılı mı?
  - **Çıkarım testi:** her ana karar bir kanıta bağlı mı — Efendim'in birebir
    sözü, canlı kod, ya da açık gerekçe? "Jarvis öyle uygun gördü" YOK.
  - **Sızma testi:** beş dosya çapraz okunur — bir katmanın imzası (Fraunces,
    ops-teal, amber) yanlışlıkla başka katmana geçmiş mi?
  - `rosso-design-system.md` ile çelişki taraması; çelişki → Efendim'e bildir.
  - **Kod değişmez.** Palet/font önerileri doküman olarak sunulur, Efendim
    inceler; uygulama ayrı tur.
- Her fazda: dosya taşıma sonrası **link kontrolü** (0 kırık şart).
- FAZ D2'de: **"tam güç" testi** — her dosya için sor: *"Efendim 'burayı bu stil
  yap' dese, bu dosya tek başına yeter mi?"* Cevap hayırsa dosya eksiktir.
  Token adları `rosso-design-system.md` ile tutarlı olmalı (uydurma token yok);
  ama "bu sınıf şu dosyada canlı" arkeolojisi GEREKMEZ — stil, projede bugün
  kullanılmıyor olsa da tam yazılır.
- FAZ D3'te: skill değişikliği sonrası `rosso-frontend` açılıp okunur —
  müfettiş rolü net mi, yasak kalıntısı kaldı mı.
- FAZ D4'te: project rules'deki skill adları **gerçek skill listesiyle** doğrulanır
  (uydurma skill adı yazılmaz).
- FAZ D5'te: kural project rules §1'e girdi mi (her oturum okunuyor → unutulmaz);
  `archive/tasarim/ham-ilham/` kuruldu mu; `docs/design/README.md` yeni doküman
  akışını anlatıyor mu.
- Kod değişikliği YOK → build/test gerekmez; bu faz tamamen doküman/skill işi.

---

## Bu planın kalıcı bıraktığı dört kural

Uygulama bitse de bunlar yaşamaya devam eder (project rules'ye kazınır):

1. **★ Katman anayasası:** Her frontend işi, ait olduğu katmanın `design.md`'sine
   uyar. **Skill kullanılsa bile skill ona biat eder** — design.md'yi ezemez.
   Katman belirsizse Dashboard varsayılır.
2. **Tam güç:** Stil dosyası, stili tam gücüyle uygulatabilmeli. Projede bugün
   kullanılmıyor olması dosyayı kısıtlamaz.
3. **Bölüm > yeni dosya:** Ayrı dosya olmayı hak etmeyen içerik, ait olduğu
   dosyaya bölüm olarak girer.
4. **Günlük sindirim:** `docs/design/` her oturum başında taranır; Efendim'in
   attığı ham malzeme söylenmeden işlenir.

---

## Uygulama sırası

```
D0  5 katman design.md  ← planın kalbi, ÖNCE bu (diğerleri buna dayanır)
D1  klasör yapısı 11→4 + karar/havuz birleştirmesi
D2  10 stil dosyası yeniden yazımı (tam güç)
D3  rosso-frontend → müfettiş (yeniden kurgu)
D4  project rules katman + skill yönlendirme kuralları
D5  günlük sindirim süreci (kalıcı alışkanlık)
```

**D0 önce çünkü:** müfettişin (D3) denetleyeceği ölçüt, project rules'nin (D4)
işaret edeceği hedef ve stillerin (D2) hizalanacağı taban hep katman
design.md'leridir. Onlar olmadan diğer fazlar dayanaksız kalır.
