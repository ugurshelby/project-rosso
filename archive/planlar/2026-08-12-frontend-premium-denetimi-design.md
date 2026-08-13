# Frontend Premium Denetimi — Spec

> **Durum:** ✅ Onaylandı (2026-08-12) — uygulamaya hazır. 6 bölümün tamamı
> (Mobil, Journey, Recap, Dashboard, Marketing, Rosso Kimliği ön-turu) yazıldı,
> tek açık karar (§5.3 Marketing navbar) Efendim tarafından çözüldü.
> Sonraki adım: `writing-plans` ile katman başına uygulama planı.
> **Amaç:** Rosso'nun frontend'ini (web + mobil) "AI slop / basmakalıp" görünümden
> uzaklaştırıp, kendi imzası olan sinematik/premium bir tasarım diline taşımak.
> Bu belge **yalnız tespit + öneri**dir — kod değişikliği içermez. Onaylandıktan
> sonra `writing-plans` ile uygulama planına dönüştürülecek.
>
> **Kapsam:** Recap & Journey · Dashboard · Marketing · Mobil app (tamamı).
> **Kapsam dışı:** Admin paneli (estetik hedefi yok).
> **Yöntem:** Mobil app için kullanıcının paylaştığı ~35 ekran görüntüsü (v0.1.0)
> + kod denetimi. Web katmanları (Journey/Recap/Dashboard/Marketing) için
> **yalnız kod-tabanlı** denetim (chrome-devtools-mcp bu oturumda bağlı değildi,
> kullanıcı görsel taramayı atlayıp koda odaklanmayı istedi). Her katman kendi
> `design.md` anayasasına karşı denetlendi; ilgili tasarım skillerinin
> (react-native-skills, high-end-visual-design, ui-ux-pro-max) prensipleri
> mobil bölümünde sentezlendi. Dört web katmanı paralel arka plan ajanlarıyla
> tarandı.

---

## 1. Mobil App (`apps/mobile`)

### 1.1 Genel tanı — sistem var, benimseme eksik

Rosso'nun mobil "sinematik kimlik sistemi" `docs/design/katmanlar/mobil-design.md`
§19-20'de (2026-08-09/10) zaten tarif edilmiş ve **kod olarak doğru yazılmış**:

- `CinematicBackground` (grain %3,5 + iki radyal ışık + vignette) — `cinematic.tsx`
- Kimlik fontları (Archivo Black / Bebas Neue / Barlow Semi Condensed) —
  `theme/fonts.ts`, gerçekten bundle'a gömülü ve `text.tsx` varyantlarında kullanılıyor
- `shadow.card` token'ı (radius 22, offset 12, opacity .55) — `tokens.ts:186-192`
- `PressableCard` basılınca **scale(0.98)** (opacity değil) — `card.tsx:65-137`
- Tab bar `BlurView` + platform-bazlı yarı-opak taban — `navigation/tab-bar-background.tsx`
- `ArtworkAtmosphere` (artwork→scrim→atmosfer→içerik sırası) — `cinematic.tsx:268-300`

**Sorun tanımda değil, kapsamda.** Sistem bir alt-küme ekranda hiç çağrılmıyor ya
da yarım çağrılıyor — kullanıcının "kolaya kaçıldı" hissi bunun karşılığı.

### 1.2 Bulgu 1 — Atmosfer kapatılmış 6 ekran

`Screen` kabuğu varsayılan olarak `CinematicBackground`'ı otomatik çiziyor
(`screen.tsx:38-49`, `showAtmosphere = true`). Şu ekranlar bunu **elle kapatmış**
(`atmosphere={false}`):

| Ekran | Dosya | Sonuç |
|---|---|---|
| Ayarlar | `SettingsScreen.tsx` | düz zemin, kimlik fontu kullanımı **sıfır** (en üst `heading`) |
| Veri & Bağlantılar | `DataScreen.tsx` | düz zemin, kimlik fontu **sıfır** |
| Otomasyonlar | `AutomationsScreen.tsx` | düz zemin, kimlik fontu **sıfır** |
| Geçmiş | `HistoryScreen.tsx:85` | düz zemin, yalnız `heading` (display/title yok) |
| Journey yıllar listesi | `JourneyYearsScreen.tsx` | düz zemin, yalnız `heading` |
| — | *(TrackDetail/ArtistDetail: atmosfer açık ama `ArtworkAtmosphere` kullanmıyor)* | |

Bu tam olarak ekran görüntülerinde gözlemlenen "Ayarlar, Veri&Bağlantılar,
Otomasyonlar" ekranlarının düz/jenerik görünmesinin kod kanıtı. `mobil-design.md`
§19.1 yalnız Recap/Journey immersive sahnelerini istisna tanımlıyor — bu 6 ekran
istisna listesinde değil, yani kapatılmaları kuralın kendisine aykırı.

**Öneri:**
- 5 ekranda (`SettingsScreen`, `DataScreen`, `AutomationsScreen`, `HistoryScreen`,
  `JourneyYearsScreen`) `atmosphere={false}` kaldırılır, `Screen` varsayılanına
  dönülür.
- Bu 5 ekranın başlıklarında (`Ayarlar`, `Veri & Bağlantılar`, `Otomasyonlar`,
  `Geçmiş`, yıl başlıkları) `Text variant="title"` (Bebas Neue) kullanılır —
  şu an hepsi `heading` (Barlow) veya sistem fontunda kalmış.
- `TrackDetailScreen` ve `ArtistDetailScreen`'a `ArtworkAtmosphere` eklenir —
  `mobil-design.md` §19.5 "dört detay sayfası" listesi (Playlist/Şarkı/Sanatçı/
  Albüm) şu an yalnız 2/4 tamam (Album, Mood, Playlist var; Track, Artist yok).

### 1.3 Bulgu 2 — Tür DNA barı: projenin en düz görselleştirmesi

`TasteScreen.tsx:152-183` (stil `genreTrack`/`genreFill`, satır 302-312), ekran
görüntüsündeki "Hip-Hop %22 / Pop %18 / Alternatif %12…" barları — **6px yükseklik,
düz tek renk dolgu, kart sarmalayıcısı yok** (çıplak `View`, `Card` içine gömülü
ama kendisi kart değil). Glow, gradient, interaktivite sıfır.

Web karşılığı (`genre-dna.module.css`) aynı veri için: her tile kendi rengiyle
**iki katmanlı radial glow**, üst kenarda 2px neon çizgi + `box-shadow` glow,
`backdrop-filter: blur(12px)`, hover'da lift+glow, tıklanabilir accordion detay
paneli. Aradaki fark ölçülebilir ve tek bir ekranda somutlaşıyor: **bu, "mobil
web'in gerisinde" iddiasının en net kanıtı.**

Buna karşılık `HourlyBarChart` (`components/charts/hourly-bar-chart.tsx`,
"Günün hangi saatinde" grafiği) zaten sofistike: `dataRamp` yoğunluk rengi, zirve
saat accent ile işaretli, genişletilmiş dokunma alanı, erişilebilirlik etiketi.
**Yani proje içinde referans kalite zaten var — Tür DNA barı ona yükseltilmeli,
sıfırdan icat edilmesi gerekmiyor.**

**Öneri:** Tür DNA barı `HourlyBarChart` ile aynı disiplinde ortak bir
`GenreDnaBar` bileşenine taşınır:
- Her satır kendi tür rengiyle ince (1-2px) üst ışık çizgisi alır (web'in
  neon-çizgi mantığının RN karşılığı — `mobil-design.md` §19.2 "ışık tek yönlü"
  kuralına uyarak, her yöne yayılan glow değil).
- Track zemini `surfaceHi` yerine hafif iç gölgeli bir kap olur (Double-Bezel
  tekniği — bkz. §1.6).
- Dokunulunca (varsa) genişleyip tür detayını gösterme — TasteScreen zaten
  `Card` içinde olduğu için bu bir "kartın içinde ikinci seviye etkileşim"
  olur, mevcut layout'u bozmaz.

### 1.4 Bulgu 3 — Kart/liste satırı ayrışması: genel olarak sağlam, iki istisna

`CinematicCard` yaygın ve doğru kullanılıyor: `SocialScreen`, `NotificationsScreen`,
`CreatePlaylistScreen`, `MoodScreen`, `TrackDetailScreen`, `ArtistDetailScreen`,
`ProfileScreen`, `TasteScreen` (emphasis kartları). Düz `Card` (bir kademe hafif)
`TasteScreen`'in DNA/saatlik-ritim kartlarında ve `ProfileScreen`'in ayar
kartlarında kullanılıyor — bu bilinçli bir seviye ayrımı, sorun değil.

**Tek gerçek istisna:** `HistoryScreen.tsx:210-244` ızgara hücreleri — `Pressable`
+ ham `View` (`styles.cell`), hiçbir kart sarmalayıcısı yok. Kapak görseli zaten
görsel ağırlık taşıdığı için bu bir tasarım kararı olabilir, ama `HistoryScreen`
aynı zamanda atmosfer de kapalı (Bulgu 1) — iki eksiklik üst üste binince ekran
"çıplak ızgara" hissi veriyor.

**Öneri:** Atmosfer düzeltmesi (1.2) tek başına bu ekranı byük ölçüde toparlar;
ayrıca hücrelere ince `hairlineWidth` kenarlık + üstten hafif ışık eklenmesi
(`mobil-design.md` §20.4 kenarlık ilkesi) yeterli, ağır bir `CinematicCard`
sarmalayıcısı gerekmez (kapak zaten görsel yoğunluğu taşıyor).

### 1.5 Bulgu 4 — küçük token tutarsızlığı

`components/ui/list.tsx:171-172` — `StatusPill` uyarı/hata renklerinde satır içi
hardcoded `rgba(245,158,11,0.16)` / `rgba(239,68,68,0.16)` kullanıyor. Token
dosyasında `warning`/`error` renkleri tanımlı ama opaklık varyantı token'lanmamış.

**Öneri:** `tokens.ts`'e `warningSubtle`/`errorSubtle` (ya da genel
`withOpacity(color, 0.16)` yardımcı fonksiyonu) eklenir, `list.tsx` ona geçer.
Küçük ama "renk = yalnız token" disiplinini tamamlar.

### 1.6 Sentez — skillerden gelen somut teknikler

`high-end-visual-design` ve `ui-ux-pro-max` skillerinden Rosso'nun mevcut
kimliğiyle **çelişmeyen, onu ileri götüren** iki teknik öne çıkıyor:

**Double-Bezel (nested enclosure) — kart ayrışma zayıflığına doğrudan çözüm.**
Kullanıcının "kartlar zeminden yeterince ayrışmıyor" gözlemi (Ayarlar, Veri &
Bağlantılar, Otomasyonlar ekranlarında) hem atmosfer kapalılığından (1.2) hem de
tek-katmanlı kart yapısından geliyor. Double-Bezel: dış kabuk (hafif zemin +
hairline border + büyük radius) içinde iç çekirdek (kendi arka planı + iç üst
ışığı + biraz küçük radius) — bu, Rosso'nun zaten sahip olduğu `shadow.card` +
üst-ışık kuralına (§20.2) **bir katman daha** ekliyor, yeni bir dil icat etmiyor.
Öncelik: Ayarlar/Veri&Bağlantılar/Otomasyonlar'daki bento kartları.

**4 seviyeli elevation skalası** (ui-ux-pro-max "Dimensional Layering") —
Rosso'nun tek `shadow.card` token'ı yerine, kart hiyerarşisine göre (liste satırı
< kart < öne çıkan kart < modal/sheet) 4 basamaklı bir gölge skalası. Şu an
`Card` ve `CinematicCard` arasında yalnız 2 basamak var; Mood kartı gibi "tek
bilinçli sapma" (§4.1) durumları için 3. basamak faydalı olur.

`react-native-skills` bu turda öncelikle **performans** notu üretti (FlashList,
native driver, memoization) — mevcut kodun zaten `FlatList`+`React.memo`
kullandığı görüldü, bu katmanda estetik değil doğrulama niteliğinde; ayrı bir
performans denetimi gerekmiyor.

### 1.7 Mobil bölüm özeti — öncelik sırası

1. **Atmosfer 5 ekranda açılır** + başlık fontları kimlik varyantına geçer (1.2) — en düşük efor, en yüksek görsel etki.
2. **Tür DNA barı `HourlyBarChart` kalitesine yükseltilir** (1.3) — projenin en görünür "basit" noktası.
3. **HistoryScreen ızgara hücrelerine hafif kenarlık/ışık** (1.4).
4. **Double-Bezel tekniği bento kartlarına uygulanır** (1.6) — kart ayrışma hissini kalıcı çözer.
5. **Track/Artist detaya `ArtworkAtmosphere`** eklenir (1.2).
6. **StatusPill token düzeltmesi** (1.5) — küçük, hızlı.

---

## 2. Journey (web)

### 2.1 Genel tanı — görsel zengin, zamansal durağan

Journey'nin "temel iyi ama potansiyelinde değil" hissinin kod karşılığı net:
**görsel katman** (glow, glass, gradient, tipografi) zaten olgun, **zamansal
katman** (geçiş, hover, giriş animasyonu) neredeyse boş. Kod tabanında
`framer-motion`/`motion/react` import'u **hiç yok** — anayasanın kendi §8'i
"Kart geçişi: `AnimatePresence` + spring `{stiffness:380, damping:34}`" talep
ediyor, bu kural Journey'de **sıfır kez** uygulanmış.

### 2.2 Bulgu 1 — Yıl-yıl geçişte hiç motion yok

`.yearCover` (`journey-view.tsx:253-275`, en görünür sahne) tamamen statik —
`yearNum`/`yearChapter` girişte hiçbir transform/opacity animasyonu almadan
render ediliyor. Scroll-linked motion yalnız `JourneyHero` ve `JourneyOrigin`'de
var (`useSectionScrollProgress`, parallax + fade); yıl blokları bundan
tamamen ayrı. Sonuç: "yılların üst üste bindiği" anlatısı yalnız arka plan
renk akışına kalmış, sahne geçişinde hiç sıçrama/kademe yok.

**Öneri:** Yıl kapağı girişine `AnimatePresence` + kanonik spring
(`{stiffness:380, damping:34}`) eklenir — `journey-view.tsx:253` civarı,
mevcut `useSectionScrollProgress` altyapısına ek bir katman, mimari değişiklik
gerektirmiyor.

### 2.3 Bulgu 2 — Bento hücreleri token'sız ve hover'sız

`.cell` (`journey-view.module.css:145-156`) hardcoded rgba kullanıyor
(`rgba(255,255,255,.07)`, `.12`, `.05`, `.1` — dashboard'un `--glass-fill`/
`--glass-border` token'larına değil). Aynı değerler `.cell`, `.podiumSlot`,
`.shiftPanel`, `.todayStage`'de ayrı ayrı elle tekrarlanmış — tek bir "journey
glass" token/mixin yok. Ayrıca bento hücrelerinde (podyum ve `.shift` sahnesi
dışında) **hiç hover state yok** — masaüstünde kartlar cansız duruyor;
dashboard-design.md §9'un "yükselen öğe gölge alır" ilkesi taşınmamış.

Ek: `cellDiscovery`/`cellVolume` aynı boyutta yan yana dizilmiş
(`journey-view.module.css:138-141`) — dashboard'un kendi "3 eşit kart yasağı"
ruhuna (boyut=önem) aykırı bir mikro-desen, Journey'nin kendi anayasasında bu
kural yazılı olmasa da dashboard'daki daha olgun ilke burada kırılıyor.

**Öneri:** `.cell` ve kardeşleri `--glass-fill`/`--glass-border` token'larına
geçirilir; podyum/shift sahnesindeki mevcut "yükselen öğe" gölge/glow deseni
(zaten I-FAZ 0-4'te inceltilmiş, bkz. 2.5) diğer bento hücrelerine de taşınır.

### 2.4 Bulgu 3 — Doküman-kod tutarsızlığı: genre-palettes

`recap-journey-design.md` §3 hâlâ "Tür-bazlı gradyanlar (`genre-palettes`)
kart zemininde kullanılır" diyor, ama Journey kodu bunu **hiç import etmiyor**
— `lib/journey/palette.ts` bilinçli olarak **yolculuğun evresine** göre renk
seçiyor (dosya başı yorumu: "7 yıl aynı iki tür dinlenmişse tür-paleti iki renk
arasında gidip gelir, yolculuk hissi kırılır" — 2026-07-25 tarihli felsefe
kararı). Kod doğru ve kasıtlı; **anayasa metni güncellenmemiş.**

**Öneri:** `recap-journey-design.md` §3'teki ilgili cümle, evre-bazlı palet
kararını yansıtacak şekilde güncellenir (kod değişikliği gerekmiyor —
6.1'deki Amber/Violet bulgusuyla aynı sınıf: belge kodu takip etmemiş).

### 2.5 Güçlü yönler (korunacak, referans alınacak)

- **Kırılma sahnesi (`.shift`) ve podyum (`.podium`)** zaten I-FAZ 0-4 revizyon
  geçmişiyle (kod içi yorumlar) inceltilmiş: dinamik accent-renkli gölge/glow,
  hizalama düzeltmesi, sinematik kapanış (`finale`, ufuk ışığı). Bu iki bölüm,
  "potansiyel"in neye benzediğinin kanıtı — 2.3'teki bento düzeltmesi bu
  kaliteyi genele yayma işidir, yeni bir dil icat etmiyor.
- Bodoni Italic + Barlow SC 900 tipografi kombinasyonu tutarlı uygulanmış,
  sızma yok. Tek eksik: boş-durum ekranı (`journey.module.css:31`) imza
  tipografiden kopuk — düşük öncelik.

---

## 3. Recap (web)

### 3.1 Genel tanı — mimari sağlam, iki nokta noktasal

Kullanıcının "çok uğraştık ama küçük sorunlar var" sözü kod tarafında doğru
çıkıyor: `recap-journey-design.md` §1'in bahsettiği 3 kez tekrarlanan viewport
arızasının **ikisi tam düzeltilmiş** (yükseklik birimi tamamen `dvh`/`fixed`,
yükseklik zinciri sağlam), **biri kısmen** (overflow kilidi, bkz 3.2). Kart
tiplerinin sekizi zengin/atmosferik, biri (Kart 7) belirgin şekilde geride.

### 3.2 Bulgu 1 — `html` overflow kilidi ölü kod üzerinden yazılmış

`globals.css:297-303`:
```css
html:has(body.recap-deck-open),
body.recap-deck-open { overflow: hidden; ... }
```
Bu kural tam olarak design.md §1'in "üçüncü arıza" dediği şeyi (yalnız `body`
kilitlenirse `html` kayar) düzeltmek için yazılmış — ama **`recap-deck-open`
sınıfını hiçbir JS set etmiyor** (kod tabanında tek eşleşme bu CSS kuralının
kendisi). Bugünkü gerçek bileşen `RecapStage`, `body.recap-stage-open`
kullanıyor (`recap-stage.tsx:48-49`) ve bu sınıfın kilidi **yalnız `body`'de**
(`recap-stage.module.css:40-42`) — `html:has(body.recap-stage-open)` hiç
tanımlı değil. Sahne zaten `position:fixed` olduğu için pratik etkisi düşük,
ama bu tam olarak anayasanın uyardığı arıza kalıbı: isim değişince eski
düzeltme sessizce devre dışı kalmış.

**Öneri:** `globals.css:297`'deki kural `recap-stage-open` sınıf adına
güncellenir (ya da ölü `recap-deck-open` bloğu silinir ve doğru sınıfla
yeniden yazılır). Küçük, hızlı, riski düşük bir düzeltme.

### 3.3 Bulgu 2 — Kart 7 "En Yoğun Gün" diğer 8 karttan geride

Diğer sekiz kart (cover, manifesto, discovery, streak, obsession, number-one,
placard, top-albums/top-artists/top-tracks) her biri kendine özgü bir atmosfer
katmanı taşıyor (glow/ambient/grain/halo — örn. `manifesto-card.module.css:13-60`
üç katmanlı atmosfer+beam+grain). `peak-day-card.module.css:1-10` ise yalnız
`background: var(--bg)` — hiçbir glow/grain/atmosfer katmanı yok, düz
tipografi + sade `object-fit:contain` üç küçük thumbnail. Deck içinde bu kart
sıraya girince "birden sönükleşen" bir geçiş hissi yaratıyor.

**Öneri:** `peak-day-card`'a, komşu kartlardaki (manifesto/obsession) ölçekte
hafif bir glow/ambient katmanı eklenir — yeni bir teknik icat etmeden, mevcut
deck dilini bu tek karta yayma işi.

### 3.4 Güçlü yönler (korunacak)

- Tür-gradyan + scrim sistemi **tamamen temiz**: kontrol edilen tüm kartlarda
  tek bileşik `background` bildirimi, ayrı katman yok — §3'ün "kirli leke"
  yasağına tam uyum.
- Story-bar ve alt şerit kasıtlı katmanlı derinlik taşıyor (gradient bant,
  `backdrop-filter: blur(10px)` kapat butonu, aktif/görülmüş segment ayrımı) —
  düz değil, zaten iyi işlenmiş.
- Odak halkaları (`focus-visible`) her interaktif öğede var — erişilebilirlik
  boşluğu yok.

---

## 4. Dashboard (web)

### 4.1 Genel tanı — en olgun katman, kalıntı borç ve atomizasyon eksikliği var

Dashboard, dört web katmanı arasında anayasasına en sadık olanı: atmosfer
sistemi, üstten-ışık kart gradyanı, Genre DNA görselleştirmesi (mobil
taramasında referans alınan web versiyonu) hepsi doğrulandı ve iddia edilen
kalitede. Kalan sorunlar iki türde: **kalıntı kod** (kullanılmayan ama duran
eski desenler) ve **atomizasyon eksikliği** (merkezi component'ler var ama
sayfalar onları tutarlı kullanmıyor, kendi paralel implementasyonlarını
yazıyor — Marketing'deki pricing/blog ayrışmasıyla aynı sınıf sorun).

### 4.2 Bulgu 1 — Kullanılmayan "Legacy" 3-eşit-kart bloğu kodda duruyor

`dashboard.module.css:177-181` `.actionsGrid { grid-template-columns:
repeat(3, 1fr) }` — "Legacy — kept for compatibility" yorumuyla, kullanımda
değil ama kod tabanında canlı duruyor. Anayasanın açıkça yasakladığı deseni
barındıran ölü kod, gelecekte yanlışlıkla yeniden kullanılma riski taşıyor.

**Öneri:** Blok silinir. Kullanılmadığı zaten teyit edildi, kaldırılması
riski sıfıra yakın.

### 4.3 Bulgu 2 — Hardcoded `border-radius: 2px` üç yerde

`dashboard.module.css:196,252,294` (`.actionCard`, `.actionIcon`,
`.lastPlayedCard`) `border-radius: 2px` kullanıyor — anayasa §6 kart
yarıçapını `--radius-lg` (16px) olarak sabitliyor, 2px hiçbir token'a karşılık
gelmiyor.

**Öneri:** Üç değer `--radius-lg` veya `--radius-md` token'ına çevrilir
(hangisi görsel olarak daha uygun düşüyorsa — küçük ikon kutusu muhtemelen
`--radius-md`, kart gövdesi `--radius-lg`).

### 4.4 Bulgu 3 — Aynı sayfada üç ayrı "accent üst çizgi" imzası

`dashboard.module.css:891-903` (`.ctaCTA`), `:464` (`recapQuickCard` üst
çizgi, accent %30), `:586` (`insightCard` üst çizgi, accent %25) — üçü aynı
dashboard ana sayfasında. Anayasa §3.1 "bir viewport'ta TEK bağıran vurgu"
diyor; şiddet farklı olsa da üç ayrı yerde tekrarlanan aynı görsel imza (ince
accent çizgi) dikkat bütçesini bölüyor.

**Öneri:** Üçünden en az ikisi nötr bir kenarlığa (`--color-border`) döner,
yalnız birincil CTA accent çizgiyi korur — hangi kartın "birincil" olduğu
ürün kararı, Efendim'e bırakılabilir.

### 4.5 Bulgu 4 — Buton ve toggle atomizasyonu eksik

`button.module.css` merkezi component'i anayasaya tam uyumlu (radius-md,
hover glow, focus ring) ama yalnız **5 dosya** onu import ediyor
(`match-tab.tsx`, `match-filters-panel.tsx`, `spotify-export.tsx`,
`privacy-client.tsx`, `chat-client.tsx`). Dashboard'un en görünür CTA'ları
(`.ctaCTA`, `.recapCardCTA`, `.actionCard`, bento ok ikonları) kendi
`<Link>` + özel CSS yazıyor — görsel olarak spec'e uyuyorlar ama kod
kaynağı ortak değil, gelecekte sürüklenme riski taşıyor. Benzer şekilde
`playlist-library-toolbar.tsx`'teki grid/list ve folder/flat toggle'lar
statik `aria-pressed` class-switch kullanıyor; `period-selector.tsx` ve
`social-client.tsx`'teki `layoutId` kayan pill standardının gerisinde kalıyor.

**Öneri:** Düşük öncelik, kademeli iş — yeni bir CTA yazılırken merkezi
`Button` component'i tercih edilir; toolbar toggle'larına `layoutId` eklemek
ayrı, küçük bir görev olarak plana alınabilir.

### 4.6 Güçlü yönler (referans kalite)

- **Atmosfer + kart ışıklandırma sistemi disiplinli**: `dashboard-atmosphere.css`
  ve üstten-ışık kart gradyanı hemen her sayfada birebir tekrarlanıyor —
  gerçek bir "component şablonu" gibi davranıyor, bu spec'in genel hedefinin
  (§ Kapak) Dashboard'da zaten gerçekleşmiş hâli.
- **Genre DNA web implementasyonu iddia edilen sofistikasyonu taşıyor**:
  `genre-dna.module.css:64-124` blur(12px)+çift radyal gradyan+2px neon üst
  kenar+hover glow+accordion ikinci katman — mobil taramasındaki "web'de
  glow var, mobilde düz bar" bulgusunu doğruluyor ve mobil bölümündeki (1.3)
  hedef kaliteyi somutlaştırıyor.
- Motion sözleşmesi (kanonik spring, `layoutId` pill) var olduğu yerlerde
  tam doğru — `period-selector.tsx`, `social-client.tsx` referans örnekler.

---

## 5. Marketing (web)

### 5.1 Genel tanı — kasıtlı ayrım büyük ölçüde sağlam, üç somut sapma var

Marketing'in "Dashboard'la uyumsuz" hissi incelendiğinde iki farklı kaynağa
ayrılıyor (bkz. §6.2): **meşru ton farkı** (gümüş/rose/violet/wine palet,
Archivo+italik-Geist imza, farklı CTA görsel formülü — hepsi kendi bağlayıcı
belgesinde açıkça öngörülmüş ve kodda sadakatle uygulanmış) ile **gerçek
sapma** (aşağıdaki üç madde). `rosso-design-system.md`'nin özet tablosundaki
"Marketing: Amber accent" ifadesi de **güncelliğini yitirmiş** — gerçek kod
zaten gümüşe geçmiş (`marketing-theme.css:110`), bu §6.1'deki genel kimlik
belgesi sorununun bir başka örneği, kod değil belge düzeltilecek.

### 5.2 Bulgu 1 — `--radius-md` sistemsel ihlali

`rosso-design-system.md` §6.1 "Tüm butonlar `--radius-md` kullanır, istisna
yoktur" diyor (`--radius-md: 8px`). Ama `marketing-surfaces.css:103`
(`.mkt-btn-primary`) ve `marketing.module.css:1228` (`.navCta`/`.ctaPrimary`)
hardcoded `border-radius: 6px` kullanıyor. Marketing kendi içinde tutarlı
(her yerde 6px) ama global token'dan kopuk — `--radius-md` ileride değişirse
marketing sessizce sistemden ayrılır.

**Öneri:** `6px` yerine `--radius-md` token'ı kullanılır. Görsel fark
minimal (8px vs 6px), ama token disiplinini geri kazandırır.

### 5.3 Bulgu 2 — Glassmorphism navbar: teknik paylaşılıyor, sayısal spec sapmış ✅ KARAR ALINDI

`marketing.module.css:108-128` navbar'ı Dashboard ile aynı **teknik**
(backdrop-filter+border+inset shadow) kullanıyor ama `rosso-design-system.md`
§5.1'in kanonik değerleriyle (`blur(24px) saturate(1.4)`) birebir eşleşmiyor
— gerçek kod `blur(28px) saturate(1.15)`, farklı `background`/`border`
formülü. Bu "aynı dili konuşuyor, aynı formülü değil" durumu — kasıtlı bir
karar olarak dokümante edilmemiş, muhtemelen zamanla ayrı ayrı ince ayar
yapılmış.

**Efendim'in kararı (2026-08-12): kanonik değere çekilsin.** Sapma bilinçli
değildi — Marketing navbar'ı `rosso-design-system.md` §5.1'in kanonik
formülüne (`blur(24px) saturate(1.4)` + oradaki `background`/`border`/`shadow`
tarifine) geri çekilir. İki katman aynı teknik parametreyi paylaşır; ton
farkı (gümüş vs mor) yalnız renk ekseninde kalır, geometri/blur ekseninde
kalmaz.

**Uygulama notu:** `marketing.module.css:108-128`'deki `blur(28px)
saturate(1.15)` ve özel `background`/`border` değerleri, §5.1'deki kanonik
CSS bloğuyla değiştirilir. Marketing'in kendi renk token'ları
(`--landing-*`) korunur — yalnız blur/saturate/border sayısal parametreleri
senkronize edilir.

### 5.4 Bulgu 3 — "3 eşit kart yasağı" iki yerde açıkça ihlal ediliyor

`marketing.module.css:1478` (`.featureGrid`, iki grup × 3 özellik kartı) ve
`marketing.module.css:1941` (`.steps`, 3 adım) ikisi de
`grid-template-columns: repeat(3, minmax(0,1fr))` kullanıyor.
`landing-design.md` §7 bunu **doğrudan ve açıkça** yasaklıyor — bu ne kasıtlı
ton farkı ne token sapması, katmanın **kendi yazılı kuralının** doğrudan
ihlali. Bulgular içindeki en kesin/en düşük-belirsizlikli madde.

**Öneri:** İki grid, dashboard'un asimetrik Bento diline uygun (`2fr 1fr`
veya zig-zag) düzene çevrilir — `landing-design.md` §7 ve
`rosso-design-system.md` §4.2'nin kanonik pattern'i doğrudan uygulanabilir.

### 5.5 Bulgu 4 — Pricing sayfası paylaşılan primitiflere bağlı değil

Blog sayfası paylaşılan primitifleri doğrudan kullanıyor (`mkt-eyebrow`,
`mkt-cta-band`, `mkt-btn-primary` — `blog/page.tsx:22,89-105`), tam olarak
`landing-design.md` §4'ün önerdiği model. Pricing ise aynı görsel dili **kendi
local class'larıyla yeniden yazmış** (`.eyebrow`, `.ctaBand*`, `.planCta` —
`pricing.module.css:26-63, 465+`) — aynı gradient/glow formülleri iki kez,
paralel implementasyon. Help sayfası primitifleri doğru kullanıyor ama
`help/page.tsx:38`'de `// TODO: gerçek destek e-postası` placeholder'ı canlıda
duruyor (içerik borcu, tasarım değil, ama not edilir).

**Öneri:** Pricing'in local CSS class'ları kaldırılıp `marketing-surfaces.css`
primitiflerine geçirilir — bu hem tutarlılığı hem bakım kolaylığını sağlar,
tasarım kararı değişmiyor.

### 5.6 Güçlü yönler (korunacak)

- Hero reveal'ın spring'den CSS `cubic-bezier`'a geçişi (`hero-reveal.module.css`,
  2026-08-11 LCP turu) ölçülmüş, gerekçeli bir performans feragati — görsel his
  korunmuş, JS bundle 357KB azalmış. Örnek alınacak bir karar kalitesi.
- `.leadEmphasis` imza kelimesi kuralına tam sadakat, sızma yok.
- Token kullanımı ve hardcoded hex disiplini genel olarak temiz (yalnız
  `--radius-md` istisnası, 5.2).

## 6. Rosso Kimliği — katmanlar arası tutarlılık haritası

> Bu bölüm, "Rosso'nun kendi içinde tutarlı bir tasarım dili olmalı, marketing
> dashboard'la uyumlu değil" gözleminin **kural düzeyinde kaynağını** arıyor —
> uygulamayı değil, önce yazılı kuralların kendi aralarında çelişip
> çelişmediğini. Üç kaynak karşılaştırıldı: `rosso-kimligi/rosso-design-system.md`
> (genel kimlik, "birincil tasarım otoritesi" iddiasında), `katmanlar/dashboard-design.md`,
> `katmanlar/landing-design.md`.

### 6.1 Bulgu — kritik: genel kimlik belgesi kodla çelişiyor (accent rengi)

Üç kaynak, üç farklı "doğru" accent rengi tanımlıyor:

| Kaynak | İddia | Durum |
|---|---|---|
| `rosso-kimligi/rosso-design-system.md` §2.1-2.2 | **Amber** (`#F59E0B`) — *"codebase kanonik accent'i AMBER'dir… globals.css'teki `--color-accent` her şeyin single source of truth'u"* | ❌ **Güncelliğini yitirmiş** |
| `katmanlar/dashboard-design.md` §3 | **Deep Violet** (`--accent: #7C5CFF`) — *"Palet seçici YOKTUR, tek palet tek dil"* | ✅ Kodla eşleşiyor |
| Canlı kod — `src/app/globals.css:45` | `--accent: oklch(59.9% 0.230 286.2)` (≈ `#7C5CFF`, mor) | Doğrulandı |

`rosso-design-system.md`'nin kendisi bile bunun farkında — dosyanın en üstünde
"`docs/design/` ile çelişirse `docs/design/` klasöründeki kaynak doküman önce
gelir" diye yazıyor, yani kendi otoritesini zaten `katmanlar/` lehine bırakmış.
**Ama dosya hâlâ yanlış rengi "kanonik" diye anlatıyor** — project rules §6'daki
"duruma göre oku" akışında bu dosyaya rastlayan biri (ya da yeni bir agent)
Amber'e göre kod yazma riski taşır. `docs/design/README.md`'nin kendisi de
"katmanlar/ ★ BAĞLAYICI ANAYASA, rosso-kimligi/ Rosso'ya özel TABAN" diyerek
hiyerarşiyi zaten doğru tarif ediyor — sorun hiyerarşi değil, **taban dosyanın
güncellenmemiş olması.**

**Öneri:** `rosso-kimligi/rosso-design-system.md` §2.1-2.2'deki Amber referansı
Deep Violet ile değiştirilir (ya da paragraf tamamen kaldırılıp "aktif accent
için `dashboard-design.md` §3'e bak" yönlendirmesi konur). Bu, kod değişikliği
değil — yalnız belge güncellemesi, ama yanlış zihinsel model üretmeye devam
ediyor.

### 6.2 Bulgu — Marketing/Dashboard renk kopukluğu: kısmen kasıtlı, kısmen belirsiz

`landing-design.md` §3 açıkça: *"Marketing katmanının görsel dili **Sinematik
Gece**'dir… Dashboard palet seçimi bu katmanı **etkilemez**"* ve **Amber/turuncu
"eski dil, kullanma"** diyor — yani Marketing zaten Dashboard'dan (mor) hem de
eski Amber kimliğinden bağımsız, üçüncü bir ton (**gümüş spot + rose/violet/wine
dekoratif**) seçmiş. Bu **kasıtlı bir ayrım**, dashboard-design.md §3.8 ve
§14'ün "anlatı yüzeylerinde bilinçli sapma serbest, rutin kontroller platform
beklentisine uyar" ilkesiyle tutarlı.

**Ama** kullanıcının "uyumsuz" hissi muhtemelen şuradan geliyor: iki katman
**farklı accent renk ailesi** kullanıyor (mor vs. gümüş) ama **aynı temel
geometriyi** (radius, spring, glassmorphism tekniği) paylaşmaları gerekiyor —
web katman taramaları (§3-5) bu paylaşımın gerçekten simetrik olup olmadığını
(navbar glassmorphism spec'i, buton hover fiziği, CTA `::after` ring deseni)
kod düzeyinde doğrulayacak. Eğer Marketing kendi ayrı bir buton/navbar
implementasyonu yazmışsa (token'ı paylaşmadan), bu "kasıtlı ton farkı"nın
ötesine geçip gerçek bir kopukluk olur — §5'teki Marketing bulgusuna bakılacak.

### 6.3 Bulgu — Mobil'in web'e göre tanım gecikmesi

`mobil-design.md` §4 kendi paletini **Deep Violet** olarak tanımlıyor ve
`apps/mobile/src/theme/tokens.ts`'in web `globals.css`'ten "birebir" alındığını
iddia ediyor — bu doğru ve tutarlı (renk ekseninde kimlik ön-turunda bir
çelişki yok). Asıl gecikme renk değil, **doku/atmosfer/tipografi** ekseninde:
mobil-design.md'nin kendisi bunu §19-20'de zaten "V4'ün yarım bıraktığı"
diye kayıt altına almış ve §1.2-1.7'deki mobil bölümü bunun hâlâ 6 ekranda
sürdüğünü gösterdi. Yani mobil ile web arasında **kural çatışması yok** —
kural aynı, **uygulama gecikmesi var.** Bu, kimlik ön-turunun web-katmanları-
arası bulgularından (6.1-6.2, gerçek kural çelişkisi) kategorik olarak farklı.

### 6.4 Ön-tur özeti — üç farklı tutarsızlık sınıfı

Bu görev boyunca ortaya çıkan bulgular üç ayrı kategoriye ayrılıyor, spec'in
geri kalanı bu ayrımı korur:

1. **Belge güncelliğini yitirmiş, kod doğru** (6.1 — Amber/Violet). Düzeltme:
   yalnız dokümantasyon.
2. **Kasıtlı ton ayrımı, simetrisi doğrulanmalı** (6.2 — Marketing/Dashboard).
   Düzeltme: varsa yalnız paylaşılan teknik (radius/spring/glass) sapmaları.
3. **Kural doğru ve ortak, uygulama eksik/yarım** (6.3 — Mobil geneli, ve
   aslında §1'deki tüm mobil bulguları). Düzeltme: kod, belge değil.

---

## 7. Genel özet ve öncelik sırası

### 7.1 Bulguların üç sınıfı (§6.4'ten hatırlatma)

Bu denetim boyunca çıkan tüm bulgular şu üç kategoriye dağılıyor — uygulama
planı yazılırken bu ayrım korunmalı, çünkü her sınıfın çözümü farklı:

1. **Belge güncelliğini yitirmiş, kod doğru** — yalnız dokümantasyon
   düzeltmesi gerekiyor, risk sıfıra yakın. (§6.1 Amber/Violet, §2.4 Journey
   genre-palettes, §5.1 Marketing Amber tablosu)
2. **Kasıtlı ton ayrımı, teknik simetrisi kısmen sapmış** — tasarım kararı
   doğru, yalnız sayısal parametre senkron değildi. (§5.3 Marketing navbar
   blur/saturate değerleri — ✅ karar alındı, kanonik değere çekiliyor)
3. **Kural doğru ve ortak, uygulama eksik/yarım/kalıntı** — asıl kod
   değişikliği gereken sınıf. (Mobil §1'in tamamı, Journey §2.2-2.3, Recap
   §3.2-3.3, Dashboard §4.2-4.5, Marketing §5.2/5.4/5.5)

### 7.2 En yüksek etki / en düşük efor — önerilen uygulama sırası

Tüm 15 madde artık doğrudan uygulanabilir — açık karar kalmadı.

| # | Madde | Sınıf | Efor | Etki |
|---|---|---|---|---|
| 1 | ✅ Mobil: 5 ekranda atmosfer açılır + başlık fontu (§1.2) | 3 | Düşük | Yüksek |
| 2 | ✅ Marketing: `.featureGrid`/`.steps` 3-eşit-kart düzeltmesi (§5.4) | 3 | Düşük | Orta |
| 3 | ✅ Marketing: navbar glassmorphism kanonik değere çekilir (§5.3) | 3 | Düşük | Orta |
| 4 | ✅ Recap: `html` overflow kilidi sınıf adı düzeltmesi (§3.2) | 3 | Düşük | Düşük (ama arıza sicilini kapatır) |
| 5 | ✅ Dashboard: ölü "Legacy" 3-kart bloğu silinir (§4.2) | 3 | Düşük | Düşük (temizlik) |
| 6 | ✅ Dashboard: hardcoded `2px` radius düzeltmesi (§4.3) | 3 | Düşük | Düşük |
| 7 | ✅ Marketing: `--radius-md` token geçişi (§5.2) | 3 | Düşük | Düşük |
| 8 | ✅ Belge güncellemeleri (§6.1, §2.4, §5.1) — kod dokunulmaz | 1 | Düşük | Orta (gelecek karışıklığı önler) |
| 9 | ✅ Mobil: Tür DNA barı `HourlyBarChart`/web Genre DNA kalitesine yükseltilir (§1.3) | 3 | Orta | Yüksek |
| 10 | ✅ Recap: Kart 7 "En Yoğun Gün" glow/ambient eklenir (§3.3) | 3 | Orta | Orta |
| 11 | ✅ Journey: yıl geçişine `AnimatePresence`+spring eklenir (§2.2) | 3 | Orta | Yüksek |
| 12 | ✅ Journey: bento hücreleri token'a taşınır + hover eklenir (§2.3) | 3 | Orta | Orta |
| 13 | ✅ Marketing: Pricing paylaşılan primitiflere taşınır (§5.5) | 3 | Orta | Düşük (bakım) |
| 14 | ✅ Dashboard: buton/toggle atomizasyonu (§4.5) | 3 | Yüksek | Düşük (uzun vadeli sağlamlık) |
| 15 | ✅ Mobil: Double-Bezel tekniği bento kartlarına (§1.6) | 3 | Yüksek | Yüksek |

### 7.3 Sonraki adım

**Efendim'in kararı (2026-08-12): ayrı bir uygulama planı yazılmayacak.**
Bu spec'in §7.2'deki 15 maddesi doğrudan `docs/plans/00-rosso-ana-plan.md`'a
bir FAZ olarak taşındı (checkbox listesi, aynı efor/etki sırası). Bu dosya
kaynak referans olarak kalır; uygulama ilerledikçe her madde ana plandan
işaretlenip silinir (project rules §5 / `docs/README.md` belge yaşam döngüsü).
