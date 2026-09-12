# Recap — Sinematik Yeniden Tasarım (8 ekran)

> **Durum:** Taslak — Efendim'in onayı bekleniyor.
> **Kapsam:** Yalnız **web** (`src/components/recap/cards/`). Mobil
> (`apps/mobile`) bu işin parçası DEĞİL — web bittikten sonra ayrı bir
> iş olarak senkronize edilir (`mobil-design.md` §0: "web nasılsa app de
> öyle", ama önce web'in kendisi sabitlenmeli).
> **Bağlayıcı otorite:** `docs/design/katmanlar/recap-journey-design.md`
> (Story Recap anayasası). Efendim'in notları **niyet** olarak esas alınır;
> notlardaki somut öneri design.md ile çakıştığında (glow her yöne yayılır,
> "kirli leke" riski, vb.) design.md'nin **eşdeğer, aynı duyguyu veren**
> karşılığı kullanılır — bkz. §0 "Çeviri kuralı".

---

## 0. Önce netleştirilmesi gereken şey: ekran görüntüleri BAYAT

Efendim'in yüklediği 8 ekran görüntüsü web'in mobil tarayıcıdaki görünümü,
ama **bu gece (`e2c0b6f`, 03:19) ve önceki günlerde** (`2026-08-10`) bu
kartların çoğu zaten değiştirildi. Kod okuması bunu doğruluyor:

| Ekran # | Kart | Ekran görüntüsündeki sorun | Kodda GERÇEK durum (şu an) |
|---|---|---|---|
| 9 | mood | Bozuk oval pasta grafik | ✅ **Bu gece yeniden yazıldı** — tek dikey ışık sütunu, baskın duygu hero. Ekran görüntüsü bundan ÖNCEKİ hâl. |
| 10 | obsession | Kapak görseli hiç yok | ✅ **Zaten var** — `coverWrap` hero olarak kurulu, `object-fit: contain`, glow+shadow ile. |
| 8 | soundscape | 18-23 saat kırpık, altta ölü alan | ✅ **2026-08-10'da düzeltildi** — `flex:1` ile dikey alanın tamamını kaplıyor, 24 saat tam çiziliyor. |
| 2/12 | manifesto/year-matrix | Kutulu, dağınık, taşan rakam | ⚠ Kısmen düzeltildi (2026-08-11 taşma notu var) ama **poster ailesi zaten kurulu** (atmosphere+beam+grain+heroHalo) — ekran görüntüsündeki "6 kutu" düzeni artık kodda yok. |

**Sonuç:** Bu spec, ekran görüntülerini değil **güncel kodu** başlangıç
noktası alır. Efendim'in art-direction notları ("derinlik", "poster
kompozisyon", "kalıp kırma") niyet olarak korunur; ama "şu an X kötü çünkü
Y" tespitleri kodda zaten çözülmüşse tekrar yapılmaz — sadece **daha da
ileri götürülür**.

⚠ Bu, işin küçüldüğü anlamına gelmiyor — 8 ekranın 8'i de bu spec'te ele
alınıyor. Sadece başlangıç çizgisi ekran görüntüsünden değil, kodun bugünkü
hâlinden başlıyor.

### 0.1 Çeviri kuralı — Efendim'in notu ↔ design.md çakışması

Efendim'in notlarındaki bazı somut öneriler web CSS'inde teknik olarak
mümkün ama `recap-journey-design.md`'nin **ölçülmüş, bir kez yaşanmış
hatalardan** doğan kurallarıyla çakışıyor. Politika: **niyet korunur, somut
uygulama design.md sınırı içinde eşdeğerine çevrilir.**

| Efendim'in notu | Çakıştığı kural | Bu spec'teki çeviri |
|---|---|---|
| "Kar tanesi efektleri", "toz zerrecikleri" | §9 progressive blur "tek katman" + performans | Grain dokusu (zaten var, `.grain` katmanı) yeterli doku hissi verir; ayrı bir parçacık sistemi (yeni JS/canvas) kurulmaz — maliyet/fayda dengesiz. |
| "Her yöne yayılan ışık hüzmeleri", "aura" | §3 "tek bileşik gradyan", mobil design.md §19.2 "her yöne yayılan glow yasak" | Tek yönlü ışık (üstten/köşeden) + tek bileşik gradyan olarak uygulanır — zaten `atmosphere`/`beam`/`glow` katmanlarının deseni bu. |
| "Diagonal kesik kompozisyon" (ekran 11) | Yok — bu **estetik tercih**, teknik çakışma yok | Uygulanabilir, aşağıda ekran 11'de var. |
| "3D açılı metin" | Yok, ama RN'de karşılığı yok (bu spec zaten web-only) | Web'de `transform: perspective()` ile mümkün, ölçülü kullanılır (tek imza öğesi). |
| "Lav lambası gibi renk akışı" (ekran 9) | §9 "kirli leke" riski — çoklu bulanık katman | Ekran 9 zaten bu gece yeniden yazıldı (tek sütun). Akışkan hissi CSS `background-position` animasyonuyla verilir, canvas/WebGL YOK. |

---

## 1. Genel prensip — tüm 8 ekranda geçerli

1. **Poster aile mirası.** Manifesto (#2) ve year-matrix (#12) zaten ortak
   bir "poster" deseni kuruyor: `atmosphere` (3 radyal gradyan) + `beam`
   (dikey ışık huzmesi) + `grain` (%4.5 doku) + `heroHalo` (rakamın
   arkasında yumuşak parlama). Bu 4 katman **tüm 8 ekranın ortak dili**
   olacak — her kart kendi versiyonunu elle icat etmeyecek, aynı deseni
   kendi verisine uyarlayacak.
2. **Tek imza öğesi kuralı korunur** (mevcut project rules/design.md ruhu):
   her ekranda BİR görsel fikir baskın olur, gerisi sessiz kalır. Efendim'in
   "her yerde kalıp kırma" isteği bunu **çelişki** yaratmayacak şekilde
   okunuyor: kalıp kırılan şey mizanpaj (merkez-kutu yerine kompozisyon),
   imza öğesi ise korunuyor.
3. **`clamp()` + `cqw`/`cqh` disiplini korunur** — sabit `px` ile büyük
   rakam yazılmaz (taşma sicili var, §0 tablosu).
4. **Açıklama cümlesi girmez** (felsefe kararı, `recap-journey-design.md`
   §1) — bu spec'te hiçbir ekrana yorum cümlesi eklenmiyor, yalnız veri +
   etiket.
5. **Kardeş ekran disiplini:** #2↔#12 zaten kardeş; bu spec'te ek kardeşlik
   kurulmuyor (#7 peak-day ve #10 obsession farklı veri şekilleri, ortak
   şablona zorlanmıyor).

---

## 2. Ekran bazlı direktifler

Her ekran: **mevcut durum** (kod, ekran görüntüsü değil) → **hedef** →
**somut değişiklik**. Kabul kriteri her ekranın sonunda.

### Ekran #2 — Manifesto (genel istatistik)
**Dosyalar:** `manifesto-card.tsx` + `.module.css`, paylaşılan
`recap-stat-grid.tsx` (+ `.module.css` yoksa RN tarafı ayrı).

**Mevcut:** Poster ailesi kurulu, hero dakika + `RecapStatGrid` (kutulu
hücreler) altta. Taşma 2026-08-11'de düzeltilmiş.

**Hedef (Efendim'in notu):** "Kutular" hissi hâlâ klasik duruyor —
`RecapStatGrid`'in `border+background` kutu deseni (bkz.
`recap-stat-grid.tsx` `.cell` stili) her ekranda tekrar ediyor ve
"istatistik sayfası" gibi hissettiriyor, "sahne" gibi değil.

**Değişiklik:**
- `RecapStatGrid`'deki kutu çerçevesi (`border` + `background` + kart
  görünümü) kaldırılır; hücreler kendi **konumuyla** ayrışır (kutu değil,
  boşlukla ayrılmış tipografik bloklar). Bu değişiklik `RecapStatGrid`
  ortak bileşeninde yapılır → hem #2 hem #12 otomatik güncellenir (kardeş
  kural).
- Hiyerarşi netleşir: hero dakika en büyük, altındaki 6 istatistik iki
  farklı ağırlıkta (örn. şarkı/sanatçı sayısı biraz daha büyük, tür/yeni
  sanatçı/müzik yaşı daha sakin) — hepsi aynı boyutta "kutucuk" olmaktan
  çıkar.
- `eyebrow` metni büyütülür, mevcut `0.625rem` çok sessiz kalıyor.

**Kabul kriteri:**
- [ ] `RecapStatGrid`'de kutu/border kalmadı, hizalı tipografik bloklar var
- [ ] Hiyerarşi: hero > birincil 2 istatistik > kalan 4
- [ ] 375/768/1440 taşma yok
- [ ] #12 otomatik olarak aynı deseni alıyor (paylaşılan bileşen)

---

### Ekran #5 — Discovery (en çok keşfettiğin ay)
**Dosyalar:** `discovery-card.tsx` + `.module.css`.

**Mevcut:** Merkez hizalı hero (ay adı + 2 istatistik) üstte, altta iki
örnek (şarkı/sanatçı) yan yana, etiketli (`sampleLabel`).

**Hedef (Efendim'in notu):** Ekran görüntüsündeki asimetri ("sol
metin/sağ görsel dengesizliği") kodda YOK — kart zaten merkez hizalı ve
simetrik yapıda. Efendim'in gerçek isteği burada **derinlik**: iki örnek
görsel düz kare duruyor, "havada süzülen" veya "birbirinin arkasında"
hissi yok.

**Değişiklik:**
- İki örnek kartı hafif üst-üste bindirilir (`transform: translateY` +
  `z-index` farkı, birkaç derece `rotate`) — "albüm standı" hissi, aşırıya
  kaçmadan (±3-4°, poster.md'nin "editorial" ruhuna uygun).
- Ay adı (`ARALIK`) büyütülür, `heroHalo` benzeri bir yumuşak parlama
  arkasına eklenir (poster ailesinden ödünç).
- Kış/dönem hissi için ayrı bir efekt EKLENMEZ (kar tanesi vb. — §0.1
  çeviri kuralı) — mevcut `atmosphere` katmanı yeterli.

**Kabul kriteri:**
- [ ] İki örnek görsel derinlik hissi veriyor (üst üste/açılı), ama okunur
- [ ] Ay adı imza öğesi olarak öne çıkıyor
- [ ] Etiketler ("keşfettiğin şarkı/sanatçı") korunuyor
- [ ] 375/768/1440 taşma yok

---

### Ekran #7 — Peak Day (en yoğun gün)
**Dosyalar:** `peak-day-card.tsx` + `.module.css`.

**Mevcut:** Merkez hizalı, tarih+dakika tek satırda (`·` ayraçlı), altta
numaralı liste (01/02/03).

**Hedef (Efendim'in notu):** Tarih/dakika arası boşluk artırılsın, mor kare
yerine ince çizgi/nokta, liste öğeleri birbirinden uzaklaştırılsın.

**Değişiklik:**
- `.sep` (şu an `·`) ince dikey bir ayraç çizgisine çevrilir (mor değil,
  nötr — mobil design.md §4 "hata/uyarı accent değildir" ilkesiyle
  tutarlı, accent yalnız aktif/tıklanabilir yerde).
- Tarih ve dakika arasına daha net boşluk (`gap` artırılır), dakika
  ikincil ağırlıkta kalır (tarih birincil imza öğesi).
- Liste satırları (`01/02/03`) arası boşluk artırılır; sıra numarası
  büyütülüp arka planda yarı saydam dev rakam olarak da kullanılabilir
  (poster ailesindeki "arkada büyük, önde net" deseninin bir varyasyonu).

**Kabul kriteri:**
- [ ] Tarih/dakika arası boşluk netleşti, mor kare yok
- [ ] Liste satırları birbirinden ayrışıyor
- [ ] 375/768/1440 taşma yok

---

### Ekran #8 — Soundscape (en yoğun saatler)
**Dosyalar:** `soundscape-card.tsx` + `.module.css`.

**Mevcut:** 24 saat tam çiziliyor (2026-08-10 düzeltmesi), dikey alan
tam kullanılıyor, zirve barı `accent` ile vurgulanıyor + `horizonGlow`.

**Hedef (Efendim'in notu):** Başlık büyütülsün, saat aralığı daha net
hiyerarşi, "DJ masası ışıkları" hissi.

**Değişiklik:**
- `.eyebrow` ("EN YOĞUN SAATLERİN") ve `.range` (saat aralığı) arasındaki
  boyut farkı artırılır — `.range` zaten `clamp(2rem, 11cqw, 5rem)` büyük,
  gerçek eksik `.atmosphere` (dönem etiketi, örn. "MORNING STATIC")
  okunabilirliği: mevcut `--accent-hover` rengi zayıf kalabilir, kontrast
  ölçülüp gerekirse ağırlık/boyut artırılır.
  ⚠ **Not:** Ekran görüntüsündeki "MORNING STATIC" ifadesi İngilizce —
  Rosso tamamen Türkçe olmalı (project rules hitap kuralı projenin diline de
  yansır). Bu metnin kaynağı bulunup Türkçeleştirilir
  (`soundscapeAtmosphereLabel` fonksiyonu, `src/lib/recap/soundscape.ts`).
- Zirve barının etrafındaki `horizonGlow` biraz güçlendirilir (DJ ışığı
  hissi), ama §0.1 kuralı gereği tek yönlü/tek katman kalır.

**Kabul kriteri:**
- [ ] Başlık hiyerarşisi netleşti
- [ ] Dönem etiketi (`atmosphereLabel`) Türkçe
- [ ] 24 saat hâlâ tam görünüyor (regresyon yok)
- [ ] 375/768/1440 taşma yok

---

### Ekran #9 — Mood (dinlediğin duygular)
**Dosyalar:** `mood-card.tsx` + `.module.css`.

**Mevcut:** ✅ **Bu gece zaten yeniden yazıldı** — tek dikey ışık sütunu,
baskın duygu hero, atmosfer o duygunun rengine boyanıyor. Ekran
görüntüsündeki bozuk pasta grafik artık kodda yok.

**Bu spec'te yapılacak:** Doğrulama + ince ayar, sıfırdan tasarım DEĞİL.
- Canlıda/dev'de gerçek veriyle görsel doğrulama (yeni kod hiç
  görülmedi — commit atıldı ama Efendim ekranda henüz görmedi).
- Masaüstünde yatay spektruma dönüşüm (commit mesajında "masaüstünde
  yatay spektruma dönüşür" deniyor) — CSS'te bu dönüşüm gerçekten var mı
  kontrol edilir, yoksa eklenir.

**Kabul kriteri:**
- [ ] Efendim yeni tasarımı görüp onaylıyor
- [ ] Masaüstü (900px+) yatay spektrum çalışıyor
- [ ] 375/768/1440 taşma yok

---

### Ekran #10 — Obsession (saplandığın şarkı)
**Dosyalar:** `obsession-card.tsx` + `.module.css`.

**Mevcut:** Kapak görseli zaten hero (`coverWrap`, `object-fit: contain`,
glow+shadow), altta 4 hücrelik istatistik bandı.

**Hedef (Efendim'in notu):** Görsel arka plana yayılsın, şarkı/sanatçı adı
görselden "fırlıyormuş gibi" büyük/outline; görselin rengi (kırmızı ışık
sızıntısı gibi) ekranın geri kalanına yansısın.

**Değişiklik:**
- Kapak görseli **arka plana da** bulanık/karartılmış kopya olarak
  yayılır (`ArtworkAtmosphere` mobil desenin web karşılığı — kapaktan
  türeyen ambient), önplan kapağı (`coverWrap`) net kalır. Bu, design.md
  §9'daki "tek bileşik gradyan" kuralına uyar: arka plan + scrim + kapak
  rengi tek katmanda birleşir, ayrı ayrı stack edilmez.
  ⚠ Dominant renk kapak görselinden **statik** çıkarılamaz (canvas
  pixel-sampling gerekir, yeni bir iş) — bu spec kapsamında renk
  `--accent` sabit kalır, kapaktan otomatik renk çıkarma **kapsam dışı**
  (ayrı karar gerektirir, aşağıda §3'te not edildi).
- Şarkı adı biraz büyütülür ama mevcut `clamp(1.25rem, 5.5cqw, 2rem)`
  zaten poster ölçeğinde — aşırı büyütme "1-2 kelimelik başlık" prensibiyle
  çelişmez ama okunabilirlik sınırını aşmaz.

**Kabul kriteri:**
- [ ] Kapak arka plana da yayılıyor (bulanık, tek katman, kirli leke yok)
- [ ] Önplan kapak hâlâ net/kırpılmamış
- [ ] Kontrast metin üstünde korunuyor
- [ ] 375/768/1440 taşma yok

---

### Ekran #11 — Number One (#1'e ayırdığın süre)
**Dosyalar:** `number-one-card.tsx` + `.module.css`.

**Mevcut:** Merkez hizalı, iki blok (sanatçı saati üstte büyük, şarkı
saati altta küçük), aralarında görünmez bir ayraç.

**Hedef (Efendim'in notu):** İki veri bir "terazi" gibi dengelensin,
diagonal kesik kompozisyon.

**Değişiklik (§0.1 gereği "diagonal kesik" burada teknik çakışma
YARATMIYOR, uygulanır):**
- Kart diyagonal olarak iki bölgeye ayrılır: üst-sol büyük "sanatçı" bloğu,
  alt-sağ "şarkı" bloğu — `clip-path` veya konum bazlı kompozisyon (sert
  bir çizgi değil, yumuşak bir gradyan geçişiyle, "kirli leke" riskinden
  kaçınmak için tek bileşik arka plan).
- Her blok kendi ismini büyük yazar (mevcut `.name` zaten var), sayı daha
  da büyütülür.

**Kabul kriteri:**
- [ ] İki blok görsel olarak dengeleniyor (terazi hissi)
- [ ] Diagonal geçiş "kirli leke" değil, tek bileşik gradyan
- [ ] Veri yalnız biri doluysa (`showArtist` veya `showTrack` false) kart
      bozulmuyor — mevcut koşullu render korunuyor
- [ ] 375/768/1440 taşma yok

---

### Ekran #12 — Year Matrix (yıl özeti)
**Dosyalar:** `year-matrix-card.tsx` + `.module.css`.

**Mevcut:** #2 ile aynı poster ailesi, aynı `RecapStatGrid`.

**Değişiklik:** Ekran #2'de `RecapStatGrid`'e yapılan değişiklik
(kutu kaldırma, hiyerarşi) buraya **otomatik** yansır — kardeş kural,
ayrı iş gerekmez. Bu ekran için ek bir değişiklik listelenmiyor.

**Kabul kriteri:**
- [ ] #2'deki `RecapStatGrid` değişikliği burada da görünüyor
- [ ] 375/768/1440 taşma yok

---

## 3. Kapsam dışı (bu spec'te YOK, ayrı karar gerekir)

- **Mobil (`apps/mobile`) senkronizasyonu.** Web bitince ayrı iş.
- **Kapaktan otomatik dominant renk çıkarma** (ekran #10) — canvas/pixel
  işi, yeni bir teknik karar gerektirir.
- **Ekran #3/#4 (top-artists/top-tracks), #6 (streak), #13 (placard),
  #1 (cover).** Efendim'in bu turdaki notları bu 8 ekranla sınırlı;
  diğerleri dokunulmuyor.
- **`top-albums-card`** zaten deck'ten çıkarılmış (kod doğrulandı,
  `recap-deck.tsx`'te yok) — yeniden ele alınmıyor.

---

## 4. Süreç

Eski `recap-yeniden-tasarim-cursor-prompt.md`'deki 5 adımlı disiplin
(plan→web→responsive denetim→doğrula→log) bu iş için de geçerli, ekran
ekran uygulanır:

1. Bu spec onaylanınca `writing-plans` ile ekran ekran implementasyon
   planı yazılır.
2. Her ekran: değişiklik → 375/768/1440 responsive denetim → sıradaki.
3. Faz sonu: `npm run type-check && npm run lint && npm run test`.
4. `logs/2026-08-11.md`'ye özet, gerekirse `docs/plans/00-rosso-ana-plan.md`.

## 5. Denetim (teslim öncesi, tüm 8 ekran)

- [ ] Hiçbir ekranda açıklama cümlesi yok
- [ ] `RecapStatGrid` kutu deseni kaldırıldı, #2 ve #12 tutarlı
- [ ] Her yöne yayılan glow yok (§0.1 — tek yönlü ışık)
- [ ] Grain/atmosfer tek katman, "kirli leke" yok
- [ ] Soundscape'teki İngilizce etiket Türkçeleşti
- [ ] 3 kırılımda (375/768/1440) hiçbir ekranda yatay taşma yok
- [ ] `prefers-reduced-motion` tüm yeni animasyonlarda onurlandırılıyor
- [ ] `type-check` · `lint` · `test` geçiyor
