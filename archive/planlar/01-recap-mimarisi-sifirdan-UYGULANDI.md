# Recap Mimarisi — Sıfırdan Kurgu

> **Amaç**: Recap Story-Deck ekranlarını sıfırdan, kırılamaz bir mimariyle yeniden inşa etmek.
> **Ön Not**: Daha önceki "tek bir responsive CSS ile her ekranı çözme" denemeleri başarısız oldu. Aşağıdaki katı kurallara uyarak sistemi inşa edeceğiz.
>
> ---
>
> ## ✅ UYGULANDI (2026-07-25, gece oturumu) — bu belge artık REFERANS
>
> **Plan TAM bitti** — 10 kart + çekirdek gezinme. Belge `archive/planlar/`'a taşındı.
>
> | Madde | Durum |
> |---|---|
> | Kart 1-7 | ✅ kodda ve tarife uygun (cleanTitle, ellipsis yok, 1:1, glass) |
> | **Aksiyon #1** (`useStoryDeck`) | ✅ swipe + otomatik timer + klavye. ⚠ Ayrık Mobile/Desktop DOM **bilinçli UYGULANMADI**: `recap-journey-design.md` §1 çerçevesiz tam-viewport'u zorunlu kılıyor, sabit aspect + iki-DOM'u reddediyor. Otorite: kod > design.md > bu plan. Planın özü (swipe/timer/ortak state) alındı. |
> | Kart 8 (§5.4 Soundscape Horizon) | ✅ **migration 0131** (`recap_hourly_distribution`, Europe/Istanbul, canlı doğrulandı: zirve 15:00) + worker `build_soundscape_payload` (36/36 test) + `SoundscapeCard` (ufuk çizgisi + glass ışık sütunları + atmosferik etiket) |
> | Kart 9 (§5.5 Grid Matrix) | ✅ mevcut payload'dan türetildi (yeni veri yok) |
> | Kart 10 (§5.6 Placard) | ✅ social_profiles adı + manifesto dakika |
>
> Kalan tek şey: **Efendim'in canlı görsel onayı** (Jarvis ekran göremez).
> 🔔 Kart 8 payload'ı yalnız `recap_refresh` cron'u bir sonraki turunda üretilir
> (donmuş payload modeli) — yeni recap'lerde otomatik dolar.

---

## 1. Core Architecture (Ayrık DOM Prensibi)

- **Kural**: Responsive bir CSS mucizesi yaratmaya çalışmayacağız. Cihaz tipine göre tamamen izole edilmiş iki ayrı UI component'i inşa etmelisin.
- **State Management**: `useStoryDeck` adında, state'i, geçişleri, swipe event'lerini ve timer mantığını yöneten ortak bir custom hook yaz.
- **Mobile Layout**: `MobileStoryDeck` component'i yaz. Bu yapı kesinlikle native 100dvh olacak, yatay scroll barındırmayacak ve native swipe hissini verecek.
- **Desktop Layout**: `DesktopStoryDeck` component'i yaz. Bu yapı ekranın merkezine ortalanmış, 4/5 aspect ratio kuralına uyan statik bir kart olacak.

---

## 2. Visual Rules (Görsel ve Aspect Ratio Kısıtlamaları)

- **Yasak**: Full-screen (tam ekran) stretch edilmiş görsel kullanımı KESİNLİKLE YASAKTIR.
- **Görsel Format**: Sanatçı, albüm veya vibe kartı olarak gelen tüm görseller (cover art) kendi orijinal 1:1 aspect ratio formatında ve kırpılmadan (no crop) gösterilecektir.
- **Blurred Background**: Bu 1:1 görselin arkasında kalan boşluklar için, görselin ana renklerinden türetilmiş yüksek kaliteli bir blurred background (bulanık arka plan) katmanı kullanılacaktır.

---

## 3. Screen Typology (Modüler Şablon Sistemi)

Her slayt tek tip bir tasarıma sahip değildir. Backend'den gelecek olan veri modelinde yer alan `layout_type` parametresine göre aşağıdaki üç varyasyondan birini render eden dinamik bir switch yapısı kuracaksın:

- **Type A (The Monument)**: Görsel YOK. Saf veri dominanttır. Ekranda devasa puntolarla (Bebas veya Archivo Black) istatistikler ve etrafında Bodoni fontuyla yazılmış destekleyici editoryal metinler yer alır.
- **Type B (The Editorial)**: Görsel dominanttır. Ekranın merkezinde kurala uygun 1:1 görsel bulunur. Üzerinde veya altında ana hikaye metni yer alır. Ham veri (sayılar) ekranın alt kısımlarında küçük ve zarif bir yan bilgi olarak tutulur.
- **Type C (The Typographic)**: Görsel YOK. Metin ve veri uyum içindedir. Manifestovari, temiz bir dizgi ile okuma odaklı bir layout sunulur.

---

## 4. Ekran Özel İyileştirmeler

### 4.1. Ekran: Ana Özet (Alt-Üst Dengesi ve Doluluk Hissi)

- **Mevcut Durum**: Ekranda sadece 4 veri olması lüks bir boşluk (whitespace) kullanımıdır, ancak "havada asılı" veya "bitmemiş" görünmemesi gerekir. Masaüstündeki yukarı yapışma sorunu ve her iki cihazdaki boşluk hissi var.
- **Çözümler**:
  1. **Masaüstü Alt-Üst Dengesi**: Grid kapsayıcısı tüm dikey viewport'u (`height: 100dvh`) kaplamadığı için yazılar yukarıda toplanmış. Kapsayıcıya `display: grid; align-content: center; height: 80dvh;` (alt/üst navbar boşlukları hariç) vererek bloğu tam ortaya kilitleyin.
  2. **Doluluk Hissi (Separator Kullanımı)**: Rosso tasarım sisteminde "Hiçbir UI bileşeni yalnızca zemin rengi + metin olarak varolamaz... separator ile çerçevelenmiş olmalıdır" kuralı vardır. 4 verinin arasına (masaüstünde yatay ve dikey, mobilde sadece yatay) incecik, `rgba(255,255,255,0.08)` renginde brutalist çizgiler (`border`) çekin. Bu, ekrana sahte veri eklemeden yapısal bir "mimari tablo" doluluğu katacaktır.

---

### 4.2. Ekran: Top 5 Artist (Masaüstü Denge)

- **Mevcut Durum**: Masaüstü versiyonunda 5 sütun harika duruyor ancak dikeyde yukarı itilmiş.
- **Çözüm**: Kapsayıcı `div` elemanına `display: flex; align-items: center; height: 100dvh;` verin. Böylece 5 sanatçı bloğu, tıpkı birinci ekrandaki ağaç görseli gibi ekranın tam dikey merkezine oturacaktır.

---

### 4.3. Ekran: Top 5 Songs (Şarkı İsimleri ve Blur)

Bu ekranın hem veri temizliği hem de CSS kırılmaları açısından ufak bir mühendisliğe ihtiyacı var.

#### 4.3.1. Şarkı İsmi Kırpma (Regex Kuralı)

- **Kural**: Şarkı isimlerindeki "feat.", "remix", "from the movie" gibi kalabalıkları temizleyip saf başlığı bırakmak için arayüze basmadan önce şu basit Regex/Split mantığını uygulayın:
  ```javascript
  const cleanTitle = originalTitle.split(/[\(\[\-]/)[0].trim();
  ```
- **Sonuç**: Bu kod; "Lose My Mind (feat...", "Six Days - Remix", "Cambaz - Saygı1" gibi isimleri anında ilk ayraçtan böler ve geriye sadece temiz "Lose My Mind", "Six Days", "Cambaz" bırakır.

#### 4.3.2. "Nightcal / l" Kelime Kırılma Sorunu (CSS)

- **Sorun**: Tek bir kelimenin ortadan ikiye bölünmesi, CSS'te yanlış bir kelime kırma komutunun kaldığını gösterir.
- **Çözüm**:
  - Şarkı ismini taşıyan div veya span içindeki `word-break: break-all;` komutunu kesinlikle silin.
  - Bunun yerine: `word-break: normal; overflow-wrap: break-word; hyphens: none; text-wrap: balance;` kullanın.
  - Eğer metin sığmıyorsa küçülmesi için `container-type: inline-size;` kullanarak font boyutunu cqi birimiyle bağlayın veya standart `font-size: clamp(1rem, 4vw, 2rem);` ile esnetin.
  - **Yasak**: Kesinlikle `text-overflow: ellipsis;` (...) kullanmayın.

#### 4.3.3. Masaüstü Arka Plan Blur (Glassmorphism)

- **Sorun**: Mobildeki o muazzam renk sızıntısının (back-tint) masaüstünde olmamasının sebebi, satırların arkasına blur panelinin eklenmemiş olmasıdır.
- **Çözüm**: Masaüstündeki her bir `.song-row` için şu Rosso Glassmorphism spec'ini ekleyin:
  ```css
  backdrop-filter: blur(24px) saturate(1.4);
  background: color-mix(in srgb, var(--color-bg-elevated) 72%, transparent);
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  ```
- **Sonuç**: Bu sayede masaüstündeki siyah boşluklar, tıpkı mobildeki gibi o şarkının kapak rengiyle hafifçe boyanacak ve premium hissi tamamlayacaktır.

#### 4.3.4. Editorial Tipografi ve Sarma

- **Felsefe**: Geniş masaüstü ekranlarında metni tek bir satıra uzatmak jenerik bir tablo (generic data table) hissi yaratır ve göz takibini zorlaştırır. Temizlenmiş şarkı isimlerinin iki veya üç satıra sarılarak solid bir tipografik blok oluşturması, yüksek prodüksiyonlu bir jenerik akışı (cinematic credit roll) veya premium bir dergi tasarımı (editorial layout) estetiği verir.
- **İlham**: Succession veya The Big Short gibi keskin görsel dili olan yapımlardaki tipografi kullanımlarını düşünün; metin sağa doğru uzayıp gitmez, ekranda sert ve kararlı bir blok olarak durur. Şarkı kapağının hemen yanına bu bloğu oturttuğunuzda, o metin boşlukta yüzmez, ağır ve oturaklı bir kütleye (visual anchor) dönüşür.
- **CSS**:
  ```css
  .song-title {
    max-width: 15ch; /* İdeal okuma ve sarılma genişliği */
    line-height: 1.1;
    text-wrap: balance; /* Tipografik denge */
  }
  ```

---

## 5. Kart 5-10: Detaylı Kurgular

Kart 1-4'ün implementasyonu sırasında çıkardığımız dersleri (1:1 oranların korunması, metinlerin kesilmemesi, elemanların boşlukta yüzmemesi ve 100dvh kilitlenmesi) temel alarak, Kart 5, 6 ve 7 için doğrudan koda dökülebilecek yapısal reçeteler hazırladık.

---

### 5.1. Kart 5: En Çok Keşfettiğin Ay ("The Discovery Archive")

- **Konsept**: Bir müzik dergisinin o ayki "Yeni Yetenekler" indeksi gibi kurgulanmış, asimetrik ve tipografi odaklı bir editorial sayfa.

#### 5.1.1. Responsive Layout (Yerleşim)

Bu kartta elemanların havada asılı kalmasını engellemek için görünmez bir **Bento Grid** iskeleti kullanılmalıdır:

- **Mobile**: Dikey akış (`flex-direction: column`). Ekranın üst yarısını devasa ay adı (`DECEMBER`) ve altındaki keşif sayısı (`220 NEW ARTISTS`) kaplar. Alt yarıda ise iki keşif karesi (Şarkı ve Sanatçı) birbiri üzerine hafifçe bindirilmiş (overlap) şekilde asimetrik durur.
- **Tablet & Desktop**: Ekran tam ortadan ikiye bölünür (`grid-template-columns: 1fr 1fr; align-items: center; height: 100dvh;`). Sol tarafta tipografik manifesto sola yaslı dururken, sağ tarafta iki keşif hücresi birbiri ardına dizilir. Ortaya `rgba(255,255,255,0.08)` renginde dikey bir ayraç (separator) çekilerek iki alan birbirinden koparılıp "mimari bir çerçeveye" oturtulur.

#### 5.1.2. 1:1 Görsel Koruma ve Kırpılma Önlemi

- Kart 3 ve 4'teki hataya düşmemek için "Top 1 Discovery Song" ve "Top 1 Discovery Artist" görselleri kesinlikle `aspect-ratio: 1 / 1` kilitli kalmalıdır.
- Görseller kutuyu doldurmak için esnetilmez, kendi çerçeveleri içinde net kareler olarak bırakılır (`object-fit: cover` sadece bu 1:1 kare konteynerin kendi içinde kullanılır).

#### 5.1.3. Tipografi ve Hata Önleme

- **Uzun Ay İsimleri**: `SEPTEMBER` veya `NOVEMBER` gibi uzun aylar mobil ekrandan taşmasın diye `font-size: clamp(3rem, 15cqi, 8rem);` (container query) ile sınırlandırılmalı ve `word-break: normal; hyphens: none;` kilitleri açılmalıdır. Asla `ellipsis` (`...`) kullanılmaz.

---

### 5.2. Kart 6: En Uzun Seri ("The Unbroken Chain")

- **Konsept**: Duolingo ateşinden ilham alan, ancak Rosso'nun karanlık ve lüks dünyasına uyarlanmış tek odaklı (Hero) bir başarı manifestosu.

#### 5.2.1. Responsive Layout (Yerleşim)

Bu ekranın amacı "odaklanma"dır. Birden fazla grid hücresi yoktur. Tüm ekran tek bir merkezi `flex` konteyneridir (`justify-content: center; align-items: center;`). Hem mobilde hem masaüstünde içerik ekranın mutlak dikey ve yatay merkezindedir.

#### 5.2.2. Doku ve Efekt Yönetimi (Kirli Leke Kuralı)

- **Mikro Noktalar**: Arka planda serinin günlerini temsil eden 122 nokta, CSS Grid veya bir SVG pattern ile homojen bir arka plan dokusu (texture) olarak döşenir. (Örn: `opacity: 0.1` değerinde `2px` çapında minik amber noktalar).
- **Glow Efekti**: Sayının hemen arkasındaki kor ateş efekti için birden fazla blur katmanı üst üste bindirilmez (kirli leke yaratır). Tek bir `div` elemanına `box-shadow: 0 0 120px 40px var(--amber-glow); opacity: 0.3;` verilerek devasa sayının tam merkezinin arkasına `absolute` olarak kilitlenir.

#### 5.2.3. Tipografi ve Hata Önleme

- **Outline Font**: Devasa sayı (`122`) içi dolu beyaz bir metin değil, "outline" olmalıdır. Bunun için CSS'te `-webkit-text-stroke: 2px rgba(255,255,255,0.8); color: transparent;` tekniği kullanılır. Bu sayede arkadaki kor ışık patlaması sayının içinden geçer.
- **Etiket Sıkışması**: Sayının hemen altındaki `OCT 12 — FEB 11` tarih etiketi, mobilde sayının altına çok yapışmasın diye `margin-top: clamp(2dvh, 4vh, 4dvh);` ile dikeyde esnek olarak ayrılır.

---

### 5.3. Kart 7: En Yoğun Gün ("The Radar Scan")

- **Konsept**: Önceki kartların getirdiği görsel yorgunluğu sıfırlayan, tamamen karanlık zemine (Dark Mode First) dayalı, yoğunlukla değil devasa boşluklarla (whitespace) konuşan bir "nefes alma" anı.

#### 5.3.1. Responsive Layout (Yerleşim)

Bu ekranın karakteri, boşlukların (dead space değil, whitespace) tasarıma hizmet etmesidir:

- **Mobile**: Ekran dikeyde iki eşit parçaya bölünür (`grid-template-rows: 1fr 1fr;`). Üst kısımda devasa tarih ortalı durur. Alt kısımda 3 minimal şarkı hücresi dikey bir liste halinde alt alta, sola dayalı dizilir.
- **Tablet & Desktop**: Üst kısımda tarih ekranın sağ tarafına asimetrik olarak yaslanır (`text-align: right`). Alt kısımda ise 3 şarkı pulu, yatay bir flex satırı halinde (`gap: 4vw`) yan yana sıralanır. Alt ve üst kısımlar arasında dikeyde devasa bir boşluk bırakılır.

#### 5.3.2. Minimalist Pullar (Stamp Sizing)

- Buradaki albüm kapakları Kart 4'teki gibi büyük hero görseller değildir. Çok daha küçük, pul (stamp) boyutundadır: `width: clamp(40px, 6vw, 64px); aspect-ratio: 1/1; border-radius: 2px;`.
- Bu minimallik, tepedeki devasa tarihin (Örn: `MARCH 15`) poster etkisini ezmemek için zorunludur.

#### 5.3.3. Tipografi ve Hata Önleme (Sarma Garantisi)

- **Kesilme Yasağı**: Pulların yanındaki/altındaki şarkı isimleri için `overflow: hidden; text-overflow: ellipsis;` yasaktır.
- Bunun yerine, isimleri saran kapsayıcıya `max-width: 20ch; text-wrap: balance;` verilir. Böylece uzun bir isim varsa (`Cambaz - Saygı1` gibi regex ile temizlense dahi sığmıyorsa), temiz bir şekilde iki satıra sarılır ve editorial kütle hissini korur.

---

### 5.4. Kart 8: Saat Dağılımı ("The Soundscape Horizon")

- **Konsept**: Klasik ve sıkıcı saat kadranlarının veya bar grafiklerinin tamamen reddedildiği, zamanın bir "atmosfer" ve ışık kırılması (waveform) olarak sunulduğu tam ekran tipografik yerleşim.

#### 5.4.1. Responsive Layout (Yerleşim)

Bu kart klasik veri görselleştirme kurallarını yıkar, ekranı bir ufuk çizgisine çevirir:

- **Mobile**: Ekranın tam dikey merkezinden geçen ince, brutalist bir beyaz/gri ufuk çizgisi (horizon) yerleştirilir. Çizginin üzerinde ve altında, sadece yoğun dinleme yapılan saatleri temsil eden dikey ışık sütunları yükselir. Ekranın sol üst köşesine devasa saat aralığı (`02:00 — 04:00`) `absolute` olarak yapıştırılır.
- **Tablet & Desktop**: Ufuk çizgisi tüm genişliği (`100vw`) kaplar. Tipografik manifesto (saat ve atmosferik etiket) sol üstteki boşluğa devasa puntolarla (`clamp(4rem, 10vw, 8rem)`) otururken, ışık dalgaları ekranın sağ/orta hattında yoğunlaşır.

#### 5.4.2. Doku ve Efekt Yönetimi (Glassmorphism Dalgalar)

- **Waveform (Işık Sütunları)**: Sütunlar düz renkli çubuklar değil, arkasındaki zemin rengini büken `backdrop-filter: blur(12px) saturate(1.2);` ve `background: rgba(255,255,255,0.1);` değerlerine sahip glassmorphic panellerdir.
- **Zemin Rengi**: Arka plan, en çok dinleme yapılan o spesifik saat diliminin ruh halini (Örn: Gece için `Midnight Static`, sabah için `Frozen Mist`) yansıtan tek bir genre-palette gradyanı ile kaplanır.

#### 5.4.3. Tipografi ve Hata Önleme

- **Yorum Yasağı**: "Sen bir gece kuşusun" gibi algoritmik yapay zeka cümleleri kesinlikle kullanılmaz. Onun yerine sadece saatin ham verisi ve altına `Geist Mono` ile `MIDNIGHT REVERB` veya `DAWN BREAK` gibi atmosferik bir etiket yazılır.

---

### 5.5. Kart 9: Yılın Özeti ("The Grid Matrix Poster" / Bento Brutalism)

- **Konsept**: Yıllık recap'in final verilerini (Dakika, Zirve Gün, Keşif, Streak) form veya tablo gibi değil, lüks bir moda dergisi veya festival manifestosu gibi "kutu çizgisiz" sunan asimetrik grid tasarımı.

#### 5.5.1. Responsive Layout (Yerleşim)

Kart 2'nin (Ana Özet) aksine, bu kartta aralara separator (ayraç) veya kutu çizgisi çizilmez. Tasarımın gücü tamamen cesur boşluk (bold whitespace) kullanımından gelir:

- **Mobile**: 4 veri, dikeyde birbirini takip eden ve ekranın sağına/soluna zikzak çizen (text-align ile) bir akışa oturtulur.
- **Tablet & Desktop**: Ekran görünmez bir $2 \times 2$ grid'e (`grid-template-columns: 1fr 1fr; height: 100dvh;`) bölünür. Hücreler kendi içlerinde merkeze değil, grid'in dış köşelerine doğru itilir (Örn: sol üst hücre sola ve yukarı yaslı, sağ alt hücre sağa ve aşağı yaslı) ki ortadaki o devasa "whitespace" bir artı işareti gibi belirginleşsin.

#### 5.5.2. 100dvh ve Scroll Kilidi

- Kartın en büyük riski verilerin ekrandan taşmasıdır. Tüm grid kapsayıcısı kesinlikle `height: 100dvh; overflow: hidden;` ile kilitlenmeli, alt/üst navigasyon bütçeleri (`--reserved-top/bottom`) hesaplanarak iç boşluklar (`padding`) verilmelidir.

#### 5.5.3. Doku ve Efekt Yönetimi

- Arka planda yılın en çok dinlenen 3-4 şarkısının renk paletinden harmanlanmış, birbirinin içine akan (gradient) çok yumuşak bir doku kullanılır. Yazılar bu gradyanın üzerinde `Dark Mode First` kontrastını koruyacak şekilde saf beyaza yakın (off-white) tutulur.

---

### 5.6. Kart 10: Paylaşım ("The Gallery Placard")

- **Konsept**: Kullanıcıya bir istatistik değil, fiziksel bir sanat galerisinde sergilenen lüks bir eserin künye plaketini sunan kapanış sahnesi.

#### 5.6.1. Responsive Layout (Yerleşim)

- **Mobile & Desktop**: Ekranın tam ortasında veya editoryal asimetriye uygun olarak hafif alt-sağda tek bir kutu (plaket) bulunur. Kapsayıcı sahne `display: flex; align-items: center; justify-content: center; height: 100dvh;` ile plaketi boşlukta (veya odak noktasında) sabitler.

#### 5.6.2. Doku ve Efekt Yönetimi (Kanonik Glassmorphism)

- **Plaket (The Placard)**: Keskin köşeli (`border-radius: 2px` - brutalist esinti), yüksek doygunluğa sahip bir Rosso glass panelidir:
  ```css
  backdrop-filter: blur(16px) saturate(1.4);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  ```
- **Zemin**: Arka plan, dominant tarzın renklerinden türetilmiş, yoğun blur uygulanmış (`blur(32px)`) mistik bir renk bulutudur.

#### 5.6.3. Tipografi ve Buton Yasağı

- **Net Hiyerarşi**: Plaketin içinde sadece kullanıcının adı, `Rosso Annual Archive, Vol. 05` ve toplam dakika bilgisi `Archivo Black` ve `Geist Mono` hiyerarşisiyle jilet gibi basılır.
- **Kaba Buton Yasaktır**: Ekranın ortasında çirkin bir "Paylaş" veya Instagram butonu bulunmaz. Bunun yerine, alt şeridin (`sticky bottom`) hemen üzerinde, `Geist Mono` ile küçük, zarif bir etiket (`border-radius: 2px`) yer alır: `TAP TO EXPORT CANVAS`.
  - **Not**: Canvas işlevi Faz R4'te kodlanacaktır, şu an görsel olarak konumlandırılacaktır.

---

## Sonuç: Aksiyon Maddeleri

1. Bu kuralları anladığını onayla ve ilk olarak `useStoryDeck` hook'u ile birlikte DOM ayrımını yapacak olan ana wrapper component'i yazarak işe başla.
2. Ardından Kart 1-4'ü temel alarak Kart 5, 6 ve 7'yi implemente et.
