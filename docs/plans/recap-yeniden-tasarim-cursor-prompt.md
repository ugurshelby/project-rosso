# Rosso Recap — Cursor Prompt Kiti (ekran ekran)

> **Bu dosya Cursor'a yapıştırılmak içindir.** Efendim her ekranı tek tek
> ilerletecek: önce §A (evrensel kurallar) bir kez verilir, sonra ilgili
> ekranın §B bölümü verilir.
>
> Kaynak talimat: Efendim'in `rosso-recap-redesign-prompt.md` dosyası.
> Bu kit onu **kod gerçekliğiyle** eşleştirir (dosya yolları, gerçek token
> değerleri, kart ↔ dosya haritası ölçülerek çıkarıldı).

---

## A. EVRENSEL KURALLAR — her ekran için geçerli, her seferinde oku

Aşağıdaki bloğu Cursor'a **ilk mesajda** ver. Sonraki ekranlarda "A
bölümündeki kurallar geçerli" demen yeterli.

```
# ROSSO RECAP — EVRENSEL KURALLAR

Sen Rosso projesinde recap ekranlarını yeniden tasarlıyorsun. Aşağıdaki
kurallar TÜM ekranlar için bağlayıcı. Her ekranda tekrar oku.

## 0. Dil ve iletişim
- Bana "Efendim" diye hitap et. Tamamen Türkçe, jargonsuz yaz.
- Rapor biçimi: Ne yaptım → Sonuç → Sıradaki tek adım.
- Ham log yapıştırma; "bu şu demek" diye çevir.

## 1. İşin kapsamı — SUNUM KATMANI
- Veri kaynakları, sorgular, hesaplama mantığı DEĞİŞMEZ.
- `src/lib/recap/`, `src/app/api/analytics/recap/`, worker payload'ları,
  RPC'ler, migration'lar: DOKUNMA.
- Sadece kart bileşenleri ve stilleri değişir.
- TEK İSTİSNA: 11. ekran (kaldırılıyor, yerine yeni ekran).

## 2. Mimari — iki yüzey, ayrı kod
Recap hem WEB'de hem MOBİL uygulamada çalışıyor. İKİSİ AYRI KOD TABANI:

  WEB   : src/components/recap/cards/<kart>.tsx
          + src/components/recap/cards/<kart>.module.css
  MOBİL : apps/mobile/src/components/recap/cards/<kart>.tsx
          (React Native — StyleSheet.create, CSS YOK)

⚠ Mobil React Native'dir. CSS module, `className`, `%` yüzde birimi,
  media query YOKTUR. `StyleSheet.create` + `Dimensions`/`useWindowDimensions`
  kullanılır. Web'deki CSS'i mobile kopyalamaya ÇALIŞMA.

Kart sırası ve dosya haritası (ÖLÇÜLDÜ, src/components/recap/recap-deck.tsx):

  1  Açılış            cover-card
  2  Genel İstatistik  manifesto-card
  3  Top 5 Sanatçı     top-artists-card
  4  Top 5 Şarkı       top-tracks-card
  5  En Çok Keşif Ayı  discovery-card
  6  Streak            streak-card
  7  En Yoğun Gün      peak-day-card
  8  En Yoğun Saatler  soundscape-card
  9  Duygular          mood-card
  10 Saplandığın Şarkı obsession-card
  11 Baştan Sona       top-albums-card   ← KALDIRILACAK
  12 İkinci İstatistik year-matrix-card
  13 Kapanış           placard-card

## 3. Tasarım dili
- "Sinematik" = derinlik, ışık, gradient, blur, kontrollü glow, kart
  yüzeyleri, katmanlanma. Siyah zemine yazı yazmak sinematik DEĞİL.
- Boldluğu her ekranda TEK yere harca: bir "imza elementi" olsun,
  geri kalanı sessiz kalsın.

## 4. Renk — mevcut tokenlar, hardcoded hex YASAK
Gerçek değerler (ölçüldü, src/app/globals.css):
  --bg           #0A0910     (NOT: #09090B DEĞİL)
  --surface      #16141F
  --surface-hi   #1F1C2C
  --accent       #7C5CFF
  --accent-hover #9D84FF
  --on-accent    #0A0910     (accent üstünde BEYAZ metin AA altında kalıyor)

Mobilde karşılığı: apps/mobile/src/theme/tokens.ts → `colors.*`
Yeni font ailesi EKLEME. Palet dışı renk YASAK.

## 5. Metin ekonomisi
- Recap açıklama yapmaz, BİLGİ VERİR.
- "Müzik yaşın 27" yeterli; ne demek olduğunu anlatan cümle SİLİNİR.
- Etiket kısa, sayı büyük. Etiket sadece etiketler.
- Hiçbir ekranda tam cümle / paragraf kalmayacak.

## 6. Hizalama
- Varsayılan MERKEZ. Simetrik, dengeli.
- İSTİSNA: liste/sıralama içeren ekranlar (top 5 gibi) liste düzeninde kalır.

## 7. Doluluk
- Hiçbir ekranın alt yarısı boş kalmayacak.
- İçerik viewport'a göre dikeyde dağıtılacak. Sabit yükseklik varsayımı yok.

## 8. Responsive — KIRMIZI ÇİZGİ
- Yatay taşma (overflow-x) HİÇBİR yerde olmayacak.
- Web'de üç kırılım: mobil (375) · tablet (768) · masaüstü (1440).
- Mobilde `dvh` tabanlı yükseklik, safe-area ve alt gesture bar hesaba katılacak.
- Büyük rakamlar taşmaya en yatkın öğe: `clamp()` + `min-width: 0` +
  gerekirse `overflow-wrap`. Sabit `font-size` ile dev rakam YAZMA.

## 9. Erişilebilirlik ve hareket
- `prefers-reduced-motion` respect edilecek (web: media query,
  mobil: `useReducedMotion`).
- Klavye odağı (focus ring) çalışacak.
- Dekoratif görsellere `aria-hidden`, anlamlı görsellere gerçek `alt`.

## 10. YAPILMAYACAKLAR
- Ekrana açıklama paragrafı eklemek
- Sola hizalı/asimetrik yerleşim (liste ekranları hariç)
- Kapanış ekranında kullanıcı adı
- Arka plan görselini tanınmayacak kadar blurlamak/karartmak
- Yeni font ailesi, palet dışı renk, hardcoded hex
- Alt yarısı boş kalan ekran
- Recap veri mantığına / sorgulara / hesaplamalara dokunmak
- `any` tipi kullanmak (TS strict)

## 11. HER EKRANDA İZLENECEK 5 ADIM (sırayla, atlamadan)

  ADIM 1 — PLAN
    Ne yapacağını 2-3 satırla özetle. ONAY BEKLE. Onaysız kod yazma.

  ADIM 2 — WEB
    src/components/recap/cards/<kart>.tsx + .module.css düzenle.
    Masaüstünde (1440) istenen hâle getir.

  ADIM 3 — RESPONSIVE DENETİM
    Aynı web bileşenini 375 · 768 · 1440'ta tek tek denetle.
    Yatay taşma, kırpılan metin, üst üste binen öğe, kenara dayanan
    rakam ara. Bulduğun her sorunu düzelt.
    ⚠ "Muhtemelen sorun yoktur" deme — üç genişliği de fiilen kontrol et.

  ADIM 4 — MOBİL UYGULAMA
    apps/mobile/src/components/recap/cards/<kart>.tsx dosyasını
    AYNI tasarım kararlarıyla güncelle. React Native karşılıklarını kullan.
    Web CSS'ini kopyalama — RN'de çalışmaz.

  ADIM 5 — GÖZDEN GEÇİR + DOĞRULA + LOG
    a) Yaptığın düzenlemeleri baştan oku, hata varsa düzelt
    b) Şu komutları çalıştır ve GEÇTİĞİNİ GÖR:
         npm run type-check
         npm run lint
         npm run test
         npm run mobile:type-check
       Hata varsa DÜZELT, "muhtemelen geçer" deme.
    c) logs/YYYY-AA-GG.md dosyasına 2-3 satır ekle:
       hangi ekran · ne değişti · neyi ölçtün
    d) Bana rapor ver: Ne yaptım → Sonuç → Sıradaki tek adım

## 12. Ölçüme güven, kaynağa değil
Bir yorum satırı veya belge bir davranış iddia ediyorsa, koda dökmeden
önce doğrula. Örnek: 8. ekranın kodunda "bar grafik REDDEDİLİR" yazıyor
ama ekranda bar grafik var — yorum bayat. Kod ne yapıyorsa gerçek odur.
```

---

## B. EKRAN BAZLI PROMPTLAR

Her biri ayrı ayrı verilecek. Başına şunu ekle:
*"A bölümündeki evrensel kurallar geçerli. Şimdi N. ekran."*

---

### 🟢 1. Ekran — Açılış (`cover-card`)

**DOKUNMA.** Hem webde hem mobilde iyi çalışıyor. Bu ekran için Cursor'a
iş verilmeyecek.

---

### 2. Ekran — Genel İstatistikler (`manifesto-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 2. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/manifesto-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/manifesto-card.tsx

ÖLÇÜLEN MEVCUT SORUNLAR (ekran görüntüsünden doğrulandı):
- MOBİLDE hero rakam "24.162" SAĞDAN VE SOLDAN KESİLİYOR. Sabit/çok
  büyük font ile viewport'a sığmıyor. Bu en kritik kırık.
- Altta üç tam cümle var ve gitmesi gerekiyor:
    "49 farklı tür arasında dolaştın."
    "220 sanatçıyla ilk kez tanıştın."
    "Müzik yaşın 27 — bu şarkıları çıktıkları dönemde senin
     yaşındayken dinleyen biri bugün 27 yaşında olurdu."
- Tasarım yeterince sinematik değil: siyah zemine dizilmiş yazı gibi.

GÖSTERİLECEK VERİ (aynı kalıyor, 7 istatistik):
  toplam dinleme süresi · şarkı sayısı · sanatçı sayısı · en baskın tür ·
  farklı tür sayısı · ilk kez tanışılan sanatçı sayısı · müzik yaşı

YAPILACAK:
1. Açıklama paragrafları KALDIRILACAK. Yerine sadece sayı + kısa etiket:
     49  FARKLI TÜR
     220 YENİ SANATÇI
     27  MÜZİK YAŞI
2. Toplam dinleme süresi hero rakam olarak KALACAK, ama artık taşmayacak:
   `clamp()` ile viewport'a bağlan, kabına `min-width: 0` ver.
3. Kalan 6 istatistik kart/hücre yapısında dağıtılacak.
4. Görsel derinlik: ışık, gradient, blur, kart yüzeyi. Düz siyah zemin değil.
5. Web'de taşma düzeltilecek; her kırılım için ayrı grid davranışı.

KABUL KRİTERİ (tek tek işaretle):
[ ] Ekranda tam cümle KALMADI
[ ] 7 istatistiğin tamamı tek bakışta okunuyor
[ ] Hiçbir viewport'ta yatay taşma yok
[ ] Hero rakam 375px'te TAM görünüyor (kesilmiyor)
[ ] 12. ekranla aynı tasarım sistemini kullanıyor (kardeş — bkz. 12. ekran)

⚠ Bu ekran 12. ekranın KARDEŞİ. Burada kurduğun kart yapısı, tipografi
  ölçeği ve boşluk ritmi 12. ekranda AYNEN kullanılacak. O yüzden
  yeniden kullanılabilir yaz (ortak bir stat-grid deseni gibi).

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 3. Ekran — Top 5 Sanatçı (`top-artists-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 3. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/top-artists-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/top-artists-card.tsx

MEVCUT DURUM: Genel tasarım İYİ. Büyük değişiklik istemiyorum.

YAPILACAK:
1. 4. ekranla BİREBİR AYNI tasarım sistemine geçecek (kardeş ekranlar).
2. Sanatçı kartlarının arkasında ilgili SANATÇI GÖRSELİ kullanılacak:
   blur + karartma uygulanmış AMA hâlâ görsel olarak algılanabilir.
   Kimin olduğu anlaşılmalı.
3. Her satırda sanatçı + çalma sayısı yeterli. Ek metin YOK.
4. Bu bir sıralama ekranı → liste düzeni korunur (merkez hizalama
   kuralının istisnası).

KABUL KRİTERİ:
[ ] 3. ve 4. ekran yan yana konduğunda aynı tasarımın iki versiyonu gibi
[ ] Arka plan görselleri fark ediliyor (tanınmayacak kadar blurlu DEĞİL)
[ ] Ön plandaki metin kontrastı korunuyor
[ ] Üç kırılımda da taşma yok

⚠ 4. ekranla ortak bir "sıralama satırı" bileşeni/deseni çıkar ki iki
  ekran gerçekten kardeş olsun, iki ayrı kopya olmasın.

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 4. Ekran — Top 5 Şarkı (`top-tracks-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 4. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/top-tracks-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/top-tracks-card.tsx

MEVCUT SORUN: Kart arkasında kapak görselinin blurlu/karartılmış
yansıması İYİ BİR FİKİR, ama blur ve karartma DOZU FAZLA — bazı kapaklar
neredeyse görünmüyor.

YAPILACAK:
1. 3. ekranla BİREBİR AYNI sistem. Tek fark: sanatçı yerine şarkı.
2. Arka plan görselleri blurlu + karartılmış AMA SEÇİLEBİLİR olacak:
   - karartma opaklığı DÜŞÜRÜLECEK
   - blur yarıçapı AZALTILACAK
   - kapağın ne olduğu anlaşılmalı
3. Ön plandaki metin kontrastı korunacak. Gerekirse görselin üstüne
   yerel bir gradient maske (tüm yüzeyi karartmak yerine).
4. Her satırda şarkı + sanatçı + çalma sayısı.

KABUL KRİTERİ:
[ ] Kapaklar tanınıyor
[ ] Metin okunabilirliği bozulmadı (kontrast kontrol edildi)
[ ] 3. ekranla aynı sistem
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 5. Ekran — En Çok Keşfettiğin Ay (`discovery-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 5. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/discovery-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/discovery-card.tsx

ÖLÇÜLEN MEVCUT SORUNLAR:
- Sol hizalı; sol yarıda metin, sağ yarıda iki görsel — dengesiz.
- İki örnek görsel farklı boyutta ve dikeyde kaydırılmış (asimetrik).
- Alt kısımdaki şarkı/sanatçı görsellerinin NEYİN ÖRNEĞİ olduğu
  yerleşimden anlaşılmıyor.
- Ekranın ne anlattığı net değil.

YAPILACAK:
1. Mesaj DOĞRUDAN ve MERKEZ hizalı verilecek:
     En çok keşfettiğin ay: ARALIK
     34  yeni sanatçı
     103 yeni şarkı
2. Simetrik, dengeli düzen. Rastgele yerleşim YOK.
3. Örnek görseller KALABİLİR ama NE OLDUKLARI MUTLAKA ETİKETLENECEK —
   bir-iki kelimelik mikro başlık yeterli:
     "keşfettiğin şarkı" / "keşfettiğin sanatçı"
   Uzun açıklama YOK.
4. İki örnek görsel EŞİT AĞIRLIKTA ve HİZALI olacak. Şu anki
   kaydırılmış/asimetrik yerleşim düzeltilecek.

KABUL KRİTERİ:
[ ] Merkez hizalı ve simetrik
[ ] İki görsel eşit boyutta, aynı hizada
[ ] Her görselin ne olduğu etiketli
[ ] Alt yarı boş değil
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 6. Ekran — Streak (`streak-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 6. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/streak-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/streak-card.tsx

MEVCUT DURUM:
- WEB tasarımı İYİ → büyük değişiklik yapma, koru.
- MOBİL tasarımı KÖTÜ → sinematik etki kayboluyor, ekran "kesintisiz
  devamlılık" hissi vermiyor.

YAPILACAK:
1. Bu ekranda ağırlık MOBİLDE. Web'i bozmadan mobili webdeki sinematik
   hissi koruyacak şekilde yeniden ele al.
2. Gün sayısı HERO element olacak.
3. Süreklilik fikri GÖRSEL olarak hissedilmeli: kesintisiz çizgi / akış /
   ışık gibi bir devamlılık metaforu.
4. Tarih aralığı İKİNCİL, sessiz meta olarak kalacak.

KABUL KRİTERİ:
[ ] Mobil ekran tek başına gösterildiğinde "ara vermeden devam etti"
    hissi veriyor
[ ] Web'deki mevcut kalite BOZULMADI
[ ] Alt yarı boş değil
[ ] Üç kırılımda da taşma yok

⚠ Mobil React Native. Süreklilik metaforu için CSS gradient/animasyon
  kopyalayamazsın; `expo-linear-gradient` ve RN Animated/Reanimated
  karşılıklarını kullan. Animasyon varsa `useReducedMotion` ile durdur.

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 7. Ekran — En Yoğun Gün (`peak-day-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 7. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/peak-day-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/peak-day-card.tsx

MEVCUT SORUN: Bilgi doğru ve kullanışlı ama sola hizalı, yeterince
vurucu değil; o günün en çok dinlenen 3 şarkısının ne olduğu
yerleşimden anlaşılmıyor.

YAPILACAK:
1. MERKEZ hizalama.
2. Tarih ve dakika bilgisi daha büyük, daha vurucu:
     15 MART · 228 DAKİKA
3. 3 şarkı yatay serpiştirme yerine YUKARIDAN AŞAĞIYA NUMARALI LİSTE
   olacak (01 / 02 / 03). Bu bir sıralama, numaralandırma burada
   BİLGİ TAŞIYOR.
4. Listenin ne olduğu TEK KELİMELİK bir başlıkla belirtilecek
   (örn. "o günün ilk 3'ü").

KABUL KRİTERİ:
[ ] Merkez hizalı
[ ] Tarih + dakika imza element olarak öne çıkıyor
[ ] 3 şarkı numaralı dikey liste
[ ] Listenin ne olduğu başlıkla belli
[ ] Alt yarı boş değil
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 8. Ekran — En Yoğun Saatler (`soundscape-card`) ⚠ EN AĞIR İŞ

```
A bölümündeki evrensel kurallar geçerli. Şimdi 8. EKRAN.
Bu, tüm sette EN AĞIR iş. Acele etme.

DOSYALAR:
  web   : src/components/recap/cards/soundscape-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/soundscape-card.tsx
  veri  : apps/mobile/src/lib/recap-soundscape.ts (mobil tarafta yardımcı)

VERİ SÖZLEŞMESİ (değişmeyecek):
  hourly: number[]   → 24 elemanlı, saat başına çalma
  peakHour: number   → 0..23

ÖLÇÜLEN MEVCUT SORUNLAR (mobil ekran görüntüsünden doğrulandı):
- 24 SAATİN TAMAMI GÖRÜNMÜYOR. Eksende sadece 00 · 06 · 12 · 18 var,
  18-23 arası kırpılmış. Bu bir VERİ KAYBI, kozmetik sorun değil.
- Barlar ekranın ALTINA sıkışmış; üstte kocaman ölü alan var.
- Seçili saati işaretleyen daire/çizgi yerleşim olarak yanlış duruyor.
- Webde grafik hem yavaş hem tasarımca zayıf.

⚠ ÖNEMLİ — BAYAT YORUM UYARISI:
  soundscape-card.tsx dosyasının başındaki yorum bloğunda şöyle yazıyor:
    "Klasik saat kadranı/bar grafik REDDEDİLİR — zaman bir ufuk çizgisi"
  Ama ekranda ŞU AN BAR GRAFİK var. Yani yorum bayat, kod onu tutmuyor.
  Yorumu körü körüne takip ETME; ama fikri değerli — "ufuk çizgisi"
  metaforu bu ekranın özgün dili olabilir. Kararı verirken bunu düşün
  ve yorumu gerçeğe uydur.

YAPILACAK:
1. Veri ve fikir korunacak; GÖRSELLEŞTİRME SIFIRDAN ele alınacak.
2. Mobil / tablet / web için AYRI grafik davranışı tasarlanacak —
   aynı grafiğin küçültülmüş hâli DEĞİL.
3. 24 SAATİN TAMAMI görünecek. Eksen etiketleri tutarlı olacak.
   Hiçbir bar kırpılmayacak.
4. Zirve aralık (08:00 — 10:00) grafik üzerinde NET işaretlenecek;
   işaret BARLA HİZALI olacak.
5. Grafik dikeyde daha fazla alan kullanacak, alttaki boşluk kapanacak.
6. Render performansı düzeltilecek: grafik açılışta ANINDA görünecek,
   animasyon varsa hafif olacak (yalnız transform/opacity).

KABUL KRİTERİ:
[ ] 375px'te 24 saatin HEPSİ görünüyor, hiçbiri kırpılmamış
[ ] Eksen etiketleri her kırılımda tutarlı
[ ] Zirve işareti doğru barın üstünde/hizasında
[ ] Grafik dikey alanı dolduruyor, üstte/altta ölü alan yok
[ ] Açılışta anında boyanıyor (ağır giriş animasyonu yok)
[ ] prefers-reduced-motion'da animasyon durmuş
[ ] Üç kırılımda da taşma yok

⚠ Mobilde 24 barı 375px'e sığdırmak dar. Bar genişliğini ve aralığı
  `useWindowDimensions` ile hesapla, sabit px verme. Etiketleri
  seyreltmek serbest (örn. 0/6/12/18/23) AMA BARLARIN HEPSİ ÇİZİLECEK —
  etiket seyreltmek başka, barı kırpmak başka.

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 9. Ekran — Dinlediğin Duygular (`mood-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 9. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/mood-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/mood-card.tsx

ÖLÇÜLEN MEVCUT SORUNLAR:
- Duygular YÜZDELİK PROGRESS BAR olarak veriliyor. Bu sunumu
  BEĞENMEDİM — kaldırılacak.
- Ekranın ALT YARISI TAMAMEN BOŞ; içerik üstte toplanmış.
  (Masaüstünde barlar ekranın ~%55'inde bitiyor, altı boş.)

VERİ: duygu adları + yüzdeleri (örn. COŞKU 33, SEVGİ 27, HÜZÜN 24,
      ÖFKE 14). Veri mantığına dokunma.

YAPILACAK:
1. Progress bar sistemi KALDIRILACAK.
2. Duygular daha sinematik ve ORGANİK bir görselleştirmeyle anlatılacak:
   güçlü renk kullanımı, gradient geçişler, organik/akışkan formlar,
   etkileyici tipografi.
   ⚠ Duygular arasındaki ORAN hâlâ okunabilir olmalı — süsleme uğruna
     bilgiyi kaybetme.
3. Baskın duygu (COŞKU %33) HERO olarak öne çıkacak, diğer duygular
   onun çevresinde dağılacak.
4. Ekranın TAMAMI kullanılacak, alt ölü alan kalmayacak.

KABUL KRİTERİ:
[ ] Progress bar KALMADI
[ ] Oranlar hâlâ okunabiliyor (hangi duygu daha baskın anlaşılıyor)
[ ] Baskın duygu imza element
[ ] Alt yarı dolu
[ ] Palet dışına çıkılmadı (organik form ≠ serbest renk)
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 10. Ekran — Saplandığın Şarkı (`obsession-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 10. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/obsession-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/obsession-card.tsx
  yardımcı: src/components/recap/cards/recap-image.tsx (kapak görseli)

ÖLÇÜLEN MEVCUT SORUN — EN BÜYÜK EKSİK:
  KAPAK GÖRSELİ HİÇ KULLANILMAMIŞ. Ekranda sadece şarkı adı, sanatçı,
  "65 kez · 30 günde" ve üç istatistik var. Masaüstünde sağ yarı
  TAMAMEN BOŞ.

YAPILACAK:
1. Kapak görseli HERO ELEMENT olacak; bütün layout onun etrafında kurulacak.
2. Şarkı adı ve sanatçı kapakla BİRLİKTE konumlanacak.
3. Dinleme istatistikleri (toplam çalma, saat, zirve ay) ALT BANTTA
   toplanacak.
4. Ekranın merkezinde gerçekten ŞARKININ KENDİSİ olmalı — kapak
   kırpılmış bir dekor değil, ANA ÖZNE.

KABUL KRİTERİ:
[ ] Kapak görseli hero, kırpılmamış, ana özne
[ ] Sağ yarı / alt yarı boş değil
[ ] İstatistikler alt bantta düzenli
[ ] Kapak yoksa (veri eksik) ekran ÇİRKİN DÜŞMÜYOR — zarif bir
    yedek durum var
[ ] Üç kırılımda da taşma yok

⚠ Kapak görseli her zaman DOLU DEĞİL. Görsel yoksa ne olacağını
  mutlaka düşün ve yedek durumu tasarla — "genelde vardır" deme.

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 11. Ekran — KALDIRILACAK + yerine yeni ekran (`top-albums-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 11. EKRAN.

⚠ BU EKRAN İKİ AŞAMALI. Önce FİKİR sun, seçimimi bekle. Sonra uygula.

DOSYALAR:
  web   : src/components/recap/cards/top-albums-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/top-albums-card.tsx
  deck  : src/components/recap/recap-deck.tsx (kart listesi burada)
          apps/mobile/src/screens/RecapStoryScreen.tsx (mobil kart listesi)

MEVCUT DURUM: Başlığı "BAŞTAN SONA DİNLEDİKLERİN", 5 şarkıyı saat
cinsinden listeliyor.

KARAR: BU EKRAN KALDIRILACAK.
Gerekçe: recap içinde zaten en çok dinlenen 5 şarkı gösteriliyor;
üstüne "baştan sona dinlediğin 5 şarkı" eklemek kullanıcı için anlamlı
bir değer taşımıyor.

AŞAMA 1 — FİKİR (önce bunu yap, kod YAZMA):
Yerine gelecek ekranı SEN İCAT ETMEYECEKSİN. Mevcut veri modelinden
üretilebilecek 2-3 ALTERNATİF FİKİR öner, ben seçeceğim.

Her fikir şu üç şartı sağlamalı:
  a) Recap'in diğer 12 ekranıyla İÇERİK OLARAK ÇAKIŞMAYACAK
  b) Yeni veri kaynağı GEREKTİRMEYECEK — ya da gereksinimi net yazılacak
  c) Tek cümlelik "bunu öğrendin" değeri taşıyacak

Fikirleri sunmadan önce mevcut veri modelini gerçekten OKU:
  src/lib/recap/read.ts
  src/app/api/analytics/recap/route.ts
  apps/mobile/src/lib/recap-types.ts
Hangi alanların DOLU olduğunu gör; "şu veri olsaydı" diye hayal kurma.
Her fikir için hangi alandan beslendiğini yaz.

AŞAMA 2 — UYGULAMA (fikri seçtikten SONRA):
1. Eski ekran akıştan çıkarılacak (web + mobil, iki deck de).
2. Yeni ekran her iki yüzeyde de kurulacak.
3. ⚠ AKIŞ SAYAÇLARI GÜNCELLENECEK: üstteki nokta/segment göstergesi ve
   alttaki "x / 13" sayacı yeni ekran sayısına göre YENİDEN HESAPLANACAK.
   Sayı HARDCODED KALMAYACAK — dizinin uzunluğundan türetilecek.
   (Not: web'de `recap-deck.tsx` zaten `cards.length` kullanıyor gibi
   görünüyor; mobilde de aynı olduğunu DOĞRULA, varsayma.)
4. Kaldırılan kartın dosyaları ve tipleri artık kullanılmıyorsa temizle;
   ama başka yerden import ediliyorsa DOKUNMA — önce ara, sonra sil.

Şimdi AŞAMA 1: veri modelini oku, 2-3 fikir sun. Kod yazma.
```

---

### 12. Ekran — İkinci İstatistik Ekranı (`year-matrix-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 12. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/year-matrix-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/year-matrix-card.tsx

ÖLÇÜLEN MEVCUT SORUNLAR (mobil ekran görüntüsünden doğrulandı):
- "24.162" rakamı SATIR ORTASINDAN KIRILIYOR → "24.16" / "2" olarak
  iki satıra düşmüş. Okunaksız.
- Ekranın ORTASINDA dev bir boşluk var (yaklaşık %50 ölü alan).
- "15 MART" ve "122 GÜN" en ALT ŞERİDE yapışmış, alt kenardan taşıyor.
- Üstteki yüzey ekranın dışına taşıyor.

GÖSTERİLEN VERİ: toplam dinleme süresi · en uzun seri · en çok keşif ·
                 zirve gün

YAPILACAK:
1. 2. EKRANLA BİREBİR AYNI TASARIM SİSTEMİ. Aynı istatistik ailesinin
   ikinci versiyonu gibi düşünülecek:
     - aynı kart yapısı
     - aynı tipografi ölçeği
     - aynı boşluk ritmi
   ⚠ 2. ekranda kurduğun deseni BURADA YENİDEN KULLAN, kopyalama.
2. Taşan yüzey ve boş alt panel düzeltilecek; içerik dikeyde DENGELİ
   dağıtılacak.
3. Sayılar kenara dayanmayacak, grid içinde hizalı olacak.
4. Büyük rakamlar satır ortasından kırılmayacak.

KABUL KRİTERİ:
[ ] 2. ve 12. ekran yan yana konduğunda aynı şablonun iki içerik
    varyantı olduğu anlaşılıyor
[ ] "24.162" tek satırda, kırılmadan görünüyor (375px'te)
[ ] Ortada ölü alan yok
[ ] Hiçbir sayı alt/yan kenara yapışmıyor
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

### 13. Ekran — Kapanış (`placard-card`)

```
A bölümündeki evrensel kurallar geçerli. Şimdi 13. EKRAN.

DOSYALAR:
  web   : src/components/recap/cards/placard-card.tsx + .module.css
  mobil : apps/mobile/src/components/recap/cards/placard-card.tsx
  görsel: src/components/vibe-cards/vibe-card-art.tsx

ÖLÇÜLEN MEVCUT SORUNLAR:
- Ekranda KULLANICI ADI yazıyor ("Uğur Acıelma") — neden yazdığı belli
  değil ve gerekli değil.
- Vibe Card sadece ARKA PLANDA, çok ağır blurlanmış ve kırpılmış.
  Kapağın ne olduğu ANLAŞILMIYOR.

YAPILACAK:
1. İSİM KALDIRILACAK.
2. Bu bir VEDA / KAPANIŞ ekranı olacak: recap'i güzelce sonlandıran,
   sinematik ve görsel olarak güçlü bir final.
3. Vibe Card ÖNE ÇIKACAK: arka plan dekoru değil, KENDİ KAPAK GÖRSELİ
   BİREBİR, KIRPILMADAN kullanılacak.
   ⚠ Görsel 1:1 kare (1500×1500). En-boy oranını BOZMA.
4. Yanında toplam dinleme süresi ve recap'ten öne çıkan bir-iki genel
   bilgi yer alacak.
5. "Recap arşivine dön" aksiyonu KORUNACAK, tasarımla uyumlu hâle
   getirilecek.

KABUL KRİTERİ:
[ ] Kullanıcı adı YOK
[ ] Vibe Card kırpılmadan, tanınır hâlde, ana özne
[ ] En-boy oranı korunmuş (1:1)
[ ] "Arşive dön" aksiyonu çalışıyor ve erişilebilir (klavye + odak)
[ ] Kapanış hissi veriyor
[ ] Üç kırılımda da taşma yok

Şimdi ADIM 1: planını 2-3 satırla yaz ve onayımı bekle.
```

---

## C. TESLİM KONTROL LİSTESİ (tüm ekranlar bittiğinde)

- [ ] 12 ekranın tamamı mobil / tablet / web'de taşma olmadan çalışıyor
- [ ] 3 ↔ 4 kardeş; 2 ↔ 12 kardeş
- [ ] Hiçbir ekranda açıklama cümlesi yok
- [ ] Merkez hizalama uygulandı (liste ekranları hariç)
- [ ] 8. ekran grafiği yeniden yazıldı, 24 saat tam görünüyor, hızlı açılıyor
- [ ] 9. ekranda progress bar kalmadı
- [ ] 10. ekranda kapak görseli hero
- [ ] 11. ekran akıştan çıktı, sayaçlar dinamik
- [ ] 13. ekranda isim yok, Vibe Card kırpılmadan kullanılıyor
- [ ] `prefers-reduced-motion` ve klavye odağı çalışıyor
- [ ] `npm run type-check` · `lint` · `test` · `mobile:type-check` geçiyor
- [ ] `logs/` güncel
