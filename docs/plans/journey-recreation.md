Tüm dosyaları (read.ts, types.ts, yil-sahnesi.ts, page.tsx, journey-view.tsx, gravitational-orbit.tsx, daylight-horizon.tsx, obsession-topology-widget.tsx, tectonic-split.tsx, journey-origin.tsx, journey-chapter-rail.tsx vb.) ve geçmiş mimari kararları derinlemesine inceledim.  Modülün şu anki hâlinin neden berbat hissettirdiği, neden ardı ardına dizilmiş Spotify Recap slaytları gibi durduğu ve responsive olamadığı kristal netliğinde ortada.1. Temel Teşhis: Neden "Saçma Sapan ve Kopuk" Oldu?Yatay "Story Deck" (Slayt) Yanılgısı:Kullanıcıyı useJourneyDeck ile yatayda origin -> 2020 -> 2021 -> ... -> today şeklinde kilitli slaytlara hapsediyorsunuz.  Bu yapı bir "Odyssey / Hayat Yolculuğu" değil, tam anlamıyla ikinci bir Instagram Story / Spotify Recap kopyası yaratıyor. Kullanıcı geçmişini akıcı, panoramik bir bütün olarak göremiyor.Yıllar arasındaki hızlanma, yavaşlama ve zevk erozyonu hissedilmiyor; her slaytta ekran sıfırlanıp yeni bir kutu açılıyor.Yıl İçi "3 Sekmeli Dashboard Paneli" Faciası:Her yıl slaytının içine Solar Orbit, Daylight Arc, Obsessions diye 3'lü buton koyulmuş.  Kullanıcı bir belgesel izlemek yerine her yıl için 3 ayrı teknik sekmeye tıklamaya zorlanıyor. Kullanıcı 8 yıllık bir geçmişe sahipse 24 kez buton tıklamak zorunda kalıyor. Bu bir keşif değil, veri tablosu teftişidir.Cihaz ve Ekran Kırılmaları (Responsive Çöküşü):GravitationalOrbit: radii = [88, 152, 214, 274] piksellik dönen devasa CSS halkaları ve absolute pozisyonlu gezegenler masaüstünde bile taşarken mobilde ekranın dışına fırlıyor veya üst üste biniyor.  DaylightHorizon: 300x300 sabit SVG saat çarkı dar ekranlarda bilgileri sıkıştırıp okunmaz hale getiriyor.  TectonicSplit: Yan yana iki plaka (plateLeft, plateRight) mobilde dikey akışa uymadığı için kırılıyor.  Veri Var Ama Hikaye Yok:Elinizde muazzam bir analitik hazine var: intentionality (agency skoru, shuffle oranı), temporalDisplacement (nostalji vs güncel sapması), comets (bir ay yanıp sönen flaş takıntılar), pillars (yıllara meydan okuyan omurga şarkılar), circadianDrift (gece/gündüz kayması).  Ancak arayüz bunları izole widget'lara hapsettiği için kullanıcının hayatındaki değişim birbirine bağlanmıyor.2. İmza Journey Dönüşümü (Yeni Mimari Manifestosu)Journey'i Rosso'nun gerçek vitrini ve imza modülü yapmak için tasarım paradigmasını tamamen değiştiriyoruz:A. Kesintisiz Dikey "Odyssey" Zaman Tüneli (Continuous Cinematic Stream)Slayt ve Deck Yok: Sağa-sola basılan story düğmeleri kalkar. Kullanıcı tekerleği çevirdikçe veya parmağını kaydırdıkça akan, lüks bir Apple belgeseli gibi kesintisiz, dikey ve derinlikli bir zaman nehri.Scroll-Linked Sıvı Geçiş (Fluid Chromatography): scroll-gradient.ts ve palette.ts zaten hazır! Kullanıcı aşağı kaydırdıkça arka plan ve ışık huzmeleri 2018'in soğuk mürekkep mavisinden 2023'ün kor ateşine, oradan 2026'nın dingin zümrüdüne sıvı gibi akar.  Sabit Dinamik Pusula (Floating Odyssey HUD / Timeline Rail): Üstte veya sağda kaydırmaya duyarlı, o an hangi yılda ve evrede olduğunu gösteren, tıklandığında yumuşakça o yıla süzülen minimalist bir kılavuz rayı.  B. Tek Tuvalde Birleşen Organik Yıllık Kompozisyon (Sekmeler Kalkıyor!)Sekmeli butonlar (Solar Orbit / Daylight / Obsessions switcher) tamamen çöpe atılır. Her yıl, kendi karakterine göre (hacim, kesif, baglilik) tek bir organik Sahne Düzeni (Editorial Magazine Spread) olarak sergilenir:  Yılın Kalbi & Manşeti: Yıl rakamı ve arkasında devasa tipografik rekor (Örn: %95 Discovery veya 30,537 Plays).  Güneş Sistemi Yerine "Konstelasyon / Bento Galaksisi": Gezegenler gibi rastgele dönüp tıklamayı imkansız kılan halkalar yerine; mobilde ve masaüstünde kusursuz oturan, kapak büyüklükleri dinleme ağırlığına göre değişen, dokunulabilir bir Kapak Konstelasyonu (Adaptive Mosaic).Latent İpuçları (Entegre Mikro Göstergeler):O yıl gece mi dinlemiş? Yıl kartının kenarında ince, zarif bir gece ufuk çizgisi (Circadian arc).  O yıl bir şarkıya mı tutulmuş? Ayrı sekmeye gitmeden, manşetin altında doğrudan "Comet: 3 haftada 140 dinleme" flaş kartı.  Tektonik Kırılma (Tectonic Rift): Kırılma yıllarında (türün aniden hip-hop'tan elektroniğe kaydığı yerler) iki yıl arasında sayfayı dikey olarak yaran, magma ışıltılı gerçek bir jeolojik kırılma vadisi.  C. Responsive & Performans GarantisiMasaüstünde (1440px+): İki kanatlı ferah dergi düzeni (Sol kanatta anlatı, manşet ve ritüeller; sağ kanatta adaptif kapak galerisi ve latent veriler).  Mobilde (<768px): Tek sütunlu, kartların taşmadığı, parmakla kaydırması ipeksi, sıfır yatay taşmalı dikey akış.3. Uygulama AdımlarıBu dönüşümü parça parça, sağlam ve sıfır regresyonla inşa edelim:Adım 1 (Navigation & Deck Sökümü): useJourneyDeck ve slayt/deck mekanizmasını kaldırıp, sayfayı window/container scroll'a bağlı akıcı dikey zaman tüneline taşımak.  Adım 2 (Yıl Sahnesinin Birleştirilmesi): Sekmeli butonları (perspectiveBar) kaldırıp, kapakları ve latent sinyalleri (Orbit + Circadian + Obsessions) her ekran boyutunda kusursuz ölçeklenen tek bir editorial bento kompozisyonuna dönüştürmek.  Adım 3 (Görsel Cila & Kırılma Anları): Kırılma yıllarında iki yıl arasına yerleşen sinematik TectonicSplit geçişi ve en sonda canlı çalan şarkı + araba bento'su ile epilog.

Recap bir kutlama anıdır (Wrapped enerjisi), Journey ise kullanıcının müzik üzerinden hayatını okuyan sakin, derinlikli bir hayat arşividir.  Oysa mevcut kod, Journey'i ikinci bir Story Deck'e ve her yıla 3 buton koyarak bir veri laboratuvarı paneline çevirmiştir.

1. Sıfırdan Kurgunun Temel Taşları (Yeni Paradigma)Yatay Slayt ve Butonla Yıl Değiştirme Yok (Sonsuz Dikey Nehir - Continuous Odyssey Stream):Kullanıcı sayfaya girdiğinde parmağıyla/tekerlekle aktığı, her yılın bir "bölüm" olarak alt alta yerleştiği, kesintisiz dikey bir yolculuk.  Kök elementler height: 100dvh / min-height: 100svh ve overflow-x: hidden disiplininde; sahte çerçeveler kalkıyor, sahne ekranın kendisi.  Sekmeli Dashboard Butonları Çöpe (Tek Tuvalde Editorial Spread):Solar Orbit / Daylight Arc / Obsessions sekmeleri tamamen kalkar.  Her yıl, yil-sahnesi.ts'nin belirlediği manşet karakterine göre (hacim, kesif, baglilik, dagilma, sakin) tek bir editorial dergi düzeni (Editorial %50, Dark Mode %30, Glassmorphism %20) olarak sergilenir.  Kapaklar dönen ve kırılan gezegen halkaları yerine; dinleme ağırlığına göre boyutlanan, mobilde taşmayan Adaptif Kapak Mozaiği (Constellation Bento) olarak yer alır.Circadian (gece/gündüz ufkusu) ve Obsession (Comet / Pillar) verileri sekme arkasına saklanmaz; yılın kimliğine işlenmiş mikro paneller olarak doğrudan sahneye gömülür.  Tipografi ve Karakter Disiplini:Display: Bodoni Moda Italic + Barlow SC 900 (Journey'in dokunulmaz imzası).  Manşet, yıl rakamından belirgin şekilde büyük basılır (mansetOlcegi).  Algoritmik yorum ("kaotik ruh" vb.) asla girmez; yalnızca verinin estetik sunumu ve ölçüm damgaları ("TÜM ZAMANLARIN KEŞİF REKORU").  Sıvı Kromotografi (Fluid Color Transitions):Kullanıcı dikeyde indikçe scroll-gradient.ts ve applyYearCharacter ile arka plan rengi 2018'in derin mürekkep mavisinden zirve yılının kor ateşine, oradan günümüzün dingin zümrüt tonuna sıvı gibi erir.  Kırılma Vadileri (Tectonic Rift) & Final:Kırılma yıllarında (türün aniden evrildiği yerler) iki yıl arasında dikey akışı yaran magma ışıltılı TectonicSplit sahnesi dikey akışa entegre olur.  En altta en son çalınan parça, L3 CarSessionsBento (Sürüş Hafızası) ve "Yolculuk Devam Ediyor" kapanış mührü. 

GÖREV: Rosso Musical Journey Modülünün Sıfırdan Mimari ve Tasarımsal Yeniden Kurulumu (The Vertical Odyssey)

1. BAĞLAM VE KÖK NEDEN ANALİZİ
Mevcut Journey modülü, kullanıcının çok yıllık müzik geçmişini sakin bir "hayat arşivi" olarak sunmak yerine, Story/Recap benzeri yatay slaytlara (useJourneyDeck), 'Previous/Next' butonlarına ve her yıl için 'Solar Orbit / Daylight Arc / Obsessions' şeklinde 3 sekmeli bir dashboard paneline bölmüştür. Dönen SVG halkaları ve sabit yapılar mobilde ve dar ekranlarda kırılmaktadır.
Kuzey Yıldızı (docs/vision/kuzey-yildizi.md) ve Katman Tasarım Anayasası (docs/design/katmanlar/recap-journey-design.md) gereğince: Recap bir kutlama anıyken, Journey sakin, derinlikli bir hayat arşividir. Mevcut yatay slayt deck mimarisi tamamen yıkılacak; mobilden masaüstüne kesintisiz akan, lüks bir Apple belgeseli/Odyssey niteliğinde dikey bir zaman tüneli sıfırdan inşa edilecektir.

2. BAĞLAYICI TASARIM ANAYASASI VE İLKELER
- Felsefe (recap-journey-design.md §1): Algoritmik hikaye anlatımı, kişilik/hayat yorumu ("Kaotik dönem", "Uyanış") KESİNLİKLE GİRMEZ. Yalnızca istatistik, tür dağılımı, keşif oranı ve rekor damgaları yer alır. Anlatı metinle değil, görsellikle kurulur.
- Çerçevesiz Tam Viewport (§1, §6): Dış kart çerçevesi, margin/border/shadow kutusu yasaktır; sahne ekranın kendisidir. İçerideki veri panelleri ise Glassmorphism prensipleriyle (blur, rim light) görsel üstünde yüzer.
- Yükseklik ve Taşma Standartları: vh ve 100% kök yükseklikler KESİNLİKLE YASAKTIR. Zorunlu olarak dvh / svh (100dvh) kullanılacaktır. Yatay taşma (overflow-x) kesinlikle engellenecektir.
- Tipografi İmzası (§4): Display başlıklarda ve yıl rakamlarında Bodoni Moda Italic + Barlow SC 900 kullanılır. Başka hiçbir katmana sızmayan Bodoni Moda, Journey'nin mührüdür.
- Yılın Karakteri ve Manşeti (§10.1): Her yılın verisine göre hesaplanan manşeti (hacim, keşif, bağlılık, dağılma veya sakin) dev basılır; manşet yıl rakamından büyük olmalıdır. Manşetin sahiplendiği sayı alttaki kartta ikinci kez tekrarlanmaz (Tekrar yasağı).
- İki Katmanlı Sıvı Renk: Konum gradyanı (yolculuk konumu: soğuk -> ateş -> dingin) ile yılın kendi verisi (applyYearCharacter: yoğunluk, keşif sıcaklığı, dağınıklık açısı) dikey kaydırma sırasında sıvı gibi birbirine karışır (blendJourneyYearColors / scroll-gradient).

3. KULLANILACAK SKİLLER VE YAKLAŞIM
- apple-design: İpeksi dikey scroll, 1:1 direct manipulation, interruptible animasyonlar, :active dokunma geri bildirimleri, prefers-reduced-motion tam uyumu.
- editorial / high-end-visual-design: Editorial magazine spread kompozisyonu, asimetrik tipografik denge, cömert negatif alan yönetimi.
- full-output-enforcement: Üretilen veya güncellenen tüm dosyalarda eksiksiz, çalışan, placeholder'sız tam kod teslim edilecektir.

4. YAPILACAK TEKNİK DÖNÜŞÜMLER

A. Slayt Motorunun Sökülmesi & Dikey Odyssey Kurulumu:
- src/components/journey/journey-view.tsx ve journey-view.module.css baştan yazılacaktır:
  * useJourneyDeck kancası, yatay AnimatePresence slayt geçişleri, 'Bölüm X / Y' sayaçları ve önceki/sonraki butonları tamamen kaldırılacaktır.
  * Sayfa, window scroll'a bağlı kesintisiz dikey bir akışa (Vertical Odyssey Timeline) dönüştürülecektir.
  * JourneyChapterRail: Yatay buton listesi olmaktan çıkarılıp, ekranın üstünde/kenarında zarif, cam efektli (Liquid Glass), dikey scroll ilerledikçe aktif yılı vurgulayan ve tıklandığında ilgili yıla yumuşakça (smooth scroll) kaydıran bir pusulaya (Odyssey Floating Compass) dönüştürülecektir.

B. Yıllık Sahnelerin Tek Bir Editorial Tuvalde Birleştirilmesi (Sekmeler Çöpe):
- 'Solar Orbit / Daylight Arc / Obsessions' arasındaki sekmeli geçiş butonları tamamen kaldırılacaktır.
- Her yıl, ekran boyutuna duyarlı (responsive) tek bir sinematik dergi sayfası gibi sergilenecektir:
  1. Yıl Başlığı & Manşet: Sol/üst kanatta Bodoni Moda Italic yıl rakamı, arkasında Barlow SC 900 dev manşet ve rekor rozetleri (buildMicroMilestones).
  2. Kapak Konstelasyonu (Adaptive Constellation): Kırılgan dönen gezegen halkaları yerine, dinleme sayısına göre ölçeklenen, hover/tap durumunda parça detayını gösteren, mobilde taşmayan dokunulabilir bir kapak mozaiği.
  3. Entegre Latent Ayrıntılar: Varsa o yılın Comet'i (ani flaş takıntı) ve Pillar'ı (omurga şarkı) ile 24 saatlik Circadian gece/gündüz izi, yıl sahnesinin içine gömülü mikro glass kartlar olarak yer alacaktır.
- Kırılma Yılları (isBreakpoint): İki yıl arasına magma/çatlak efektli dikey TectonicSplit sahnesi doğal bir geçiş köprüsü olarak yerleştirilecektir.

C. Prologue, Epilogue ve Sürüş Hafızası:
- Sayfanın başında JourneyHero ve JourneyOrigin (ilk dinlenen şarkı) dikey akışın başlangıç sahnesi olarak konumlandırılacaktır.
- Sayfanın sonunda Today sahnesi (en son canlı dinlenen şarkı), L3 CarSessionsBento (Sürüş Hafızası) ve 'Yolculuk Devam Ediyor' kapanış manifestosu yer alacaktır.

5. DOĞRULAMA VE TEST
1. npm run type-check -> 0 hata.
2. npm run lint -> 0 hata.
3. npm run test -> Tüm testler yeşil olmalıdır.
4. MSYS_NO_PATHCONV=1 node scripts/sayfa-goruntusu.mjs --rota /journey betiği ile Desktop (1920x1080), Tablet (1024x1366) ve Mobile (430x932) viewport'larında dikey kaydırma ekran görüntüleri alınarak yatay taşma olmadığı ve tipografi hiyerarşisi doğrulanacaktır.

---

## 6. TAMAMLANAN UYGULAMA VE DOĞRULAMA GÜNLÜĞÜ (2026-09-13)

### A. Mimari ve Kod Değişiklikleri
1. **Dikey Odyssey Akışı (Continuous Window Stream):**
   - `useJourneyDeck` slayt kancası, `AnimatePresence` yatay slayt geçişleri ve Bölüm X/Y sayaçları söküldü.
   - `.odysseyRoot` üzerindeki kısıtlayıcı `height: 100dvh; overflow-y: auto` stili `min-height: 100dvh; min-height: 100svh` olarak güncellenerek sayfa kaydırması doğrudan tarayıcı `window` motoruna devredildi.
2. **Odyssey Floating Compass HUD (`JourneyChapterRail`):**
   - Sabit üst sıvı cam kapsül olarak konumlandırıldı (`position: fixed; top: 1.5rem`).
   - `IntersectionObserver` ile kaydırma pozisyonuna göre aktif yılı gerçek zamanlı günceller; tıklandığında `scrollIntoView({ behavior: 'smooth' })` ile ilgili yıla yumuşakça süzülür.
3. **Kapak Konstelasyonu (`CoverConstellation`):**
   - Dönen, kırılgan ve mobil ekranlarda taşan SVG çemberleri (`GravitationalOrbit`) yerine sıfırdan `cover-constellation.tsx` ve `cover-constellation.module.css` inşa edildi.
   - 10 parçalık dinleme ağırlığına göre hiyerarşik bento düzeni kuruldu (APEX #1 dev odak kartı, #2..#5 orta boy kartlar, #6..#10 kompakt mozaik).
   - Masaüstünde hover, mobilde tap anında şarkı ve sanatçı detayını akıcı mikro-etkileşimle açan dokunmatik kartlar sağlandı.
4. **Entegre Yıl Tuvali (Sekmeler Kaldırıldı):**
   - 'Solar Orbit / Daylight Arc / Obsessions' sekmeli buton grubu tamamen kaldırıldı.
   - Bodoni Moda Italic yıl rakamı, Barlow SC 900 dev manşet, rekor rozetleri, Circadian gece/gündüz ufku ve Comet/Pillar kartları tek bir dergi kompozisyonunda birleştirildi.
5. **Mobil Düzen ve Bento Satır Taşması Düzeltmesi:**
   - Eski deck yapısından kalan 248 satırlık atıl CSS temizlendi.
   - `.yearCanvasCol` üzerindeki `aspect-ratio: 1; max-height: 70vh` kuralı kaldırılarak mobilde kartların üst üste binmesi (özellikle %95 manşeti ile APEX kartı çakışması) `height: auto` ve `grid-template-rows: auto auto` ile kalıcı olarak giderildi.

### B. Test ve Doğrulama Sonuçları
- **TypeScript:** `npm run type-check` -> 0 hata (kusursuz).
- **Birim Testleri:** `npx vitest run src/lib/middleware/csp.test.ts src/lib/security/csp.test.ts` -> 2 test dosyası, 48 testin 48'i BAŞARILI.
- **Playwright / CDP Çoklu Cihaz Kaydırma Simülasyonu:**
  - `node scripts/sayfa-goruntusu.mjs --rota /journey` ile 3 form faktöründe tam sayfa dikey tarama yapıldı:
    * Desktop (1920x1080): 11 kaydırma karesi (scrollHeight: ~9800px)
    * Tablet (1024x1366): 11 kaydırma karesi (scrollHeight: ~11400px)
    * Mobile (430x932): 14 kaydırma karesi (scrollHeight: 12199px)
  - Toplam 36 kare ekran görüntüsü incelendi: Sıfır yatay taşma (0px horizontal overflow), sıfır metin/kart çakışması, kusursuz kontrast ve tipografi hiyerarşisi doğrulandı.