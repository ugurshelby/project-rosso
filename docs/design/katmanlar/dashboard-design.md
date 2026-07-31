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

## 3. Renk

- **Palet:** kullanıcının seçtiği tema (`renk-paleti.md`) — varsayılan v1.
- **60-30-10 katı:** %60 zemin (`--color-bg`), %30 yapı/metin
  (`--color-bg-elevated`, `--color-text-*`), %10 vurgu (`--color-accent`).
- **Bir viewport'ta TEK bağıran vurgu.** İki accent CTA yan yana durmaz.
- **Renk yalnız token.** Bileşende hardcoded hex YASAK.
- **Ops-teal (`#56B6C2`) burada kullanılmaz** — o Admin'in imzası.

### Sinematik zemin (2026-07-31)

- **Kabuk:** `DashboardShell` içinde sabit `.dash-atmosphere` katmanı + `--color-bg`
  gradyanı (`src/styles/dashboard-atmosphere.css`). Immersive rotalarda CSS ile gizlenir.
- **Palet uyumu:** Işıklar `--color-accent` ve `--color-accent-gold` ile türetilir;
  marketing'in sabit rose/violet/wine paleti **dashboard'a sızamaz**.
- **Kapsam:** `/dashboard`, `/taste`, `/playlists`, `/recap` liste, `/settings`,
  sosyal yüzeyler — tüm standart dashboard rotaları.
- **İstisna:** `/journey` ve `/recap/[period]` story-deck (immersive) — kendi
  tam ekran anlatı zeminleri vardır; kabuk atmosferi kapalıdır.

**Sosyal alt-yüzey farkı:** Keşif/mesajlar/profil aynı paleti kullanır; ayrışma
renkle değil **tipografiyle** yapılır (bkz. §4).

---

## 4. Tipografi

| Rol | Font | Kullanım |
|---|---|---|
| UI iskelet | **Geist** | Gövde, etiket, buton, form |
| Sayısal display | **Bebas Neue** | Büyük istatistik sayıları, süre, sayaç |
| Teknik/mono | **Geist Mono** | Tabular sayı, ID, teknik etiket, eyebrow |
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
- Glow yalnız accent öğelerde ve **seyrek** — her kart parlarsa hiçbiri parlamaz.
- Progressive blur kullanılacaksa: TEK katman blur+gradient+mask, 3 duraklı
  geçiş, alan %35-40 max (bkz. `teknik/progressive-blur-card-design.md`).

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Instagram/Spotify **davranışını** ödünç al | Onların rengini/tipografisini kopyala |
| Boyutla önem belirt (Bento) | 3 eşit kart yan yana diz |
| Tek accent CTA | Ekranda 3 turuncu buton |
| Boşlukla ayır | Kart içine kart iç içe |
| Token kullan | Hardcoded `#F59E0B` |
| Sayılarda Bebas + tabular mono | Sayıları gövde fontuyla yaz |
| Loading/empty/error durumlarını tasarla | Yalnız "mutlu yol"u tasarla |

---

## 11. Sızma yasağı (bu katmanın sınırları)

**Dashboard'a GİRMEZ:** Bodoni Moda (Journey) · Archivo Black display
(Marketing/Story) · ops-teal (`#56B6C2`, Admin) · ritüel/anlatı dili.

**Dashboard'dan ÇIKMAZ:** Bebas Neue sayısal display sosyal ve anlatı
yüzeylerine sızmaz.

---

## 12. Denetim (iş bitince `rosso-frontend` müfettişi bunu çalıştırır)

- [ ] Tüm renkler token mu? (hardcoded hex taraması)
- [ ] Tek accent vurgusu mu, yoksa vurgu enflasyonu mu?
- [ ] Tipografi rolleri doğru mu? Sızma var mı?
- [ ] 8pt ızgarasına oturuyor mu?
- [ ] 3 eşit kart yan yana var mı?
- [ ] Kontrast AA geçiyor mu?
- [ ] `prefers-reduced-motion` var mı?
- [ ] Yatay scroll oluşuyor mu? (mobil dahil)
- [ ] Loading/empty/error durumları var mı?
- [ ] "Bu Instagram klonu" hissi veriyor mu? (özgünlük testi)
