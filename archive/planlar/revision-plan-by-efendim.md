Aşağıdakilerin her biri birebir benim incelemelerim sonrasında aldığım kararlardır, tüm otorite dosya ve kurallarının üstünde ve önceliklidir. Bu fazlara başlamadan önc cursor'a yaptırmış olduğum yine benim tercihlerim olan renk paletine üçüncü renk olarak turuncu renk ekleme ve genel bir tipografi değişikliği ve iyileştirmesi işlerini de kontrol et, cursorun gözden kçırmış olbileceği alanalrı düzelt, tıpkı green-butter paletine eklediğimiz üçüncü renk olan turuncu gibi diğer paletlerde de iki renkten üç renge 60:30:10 renk kuralı (dökümanımız var bunla ilgili) kullanarak iyileştirme yap, üçüncü renk yoksa hazırda sn palete en uygun olanı seç. Tipografi seçimlerimiz belirlendi yaptığım seçimlerden memnunum. Tüm frontend işleri için rosso-frontend skililini ve docs/design klasöründen ilgili otorite dökümanlarını kullan. 

## Playlist Sayfası – "Sana Göre" Önerileri

Playlist sayfasında bir playlist açıldığında bulunan **"Sana Göre"** öneri alanını geliştirmek istiyorum.

### Arayüz

- Mevcut öneri sayısı 6 yerine **5 şarkı** olsun.
- Öneri alanına bir **Refresh** butonu eklensin.
- Refresh butonuna basıldığında mevcut öneriler yerine yeni alternatif öneriler getirilsin.

---

### Güncelleme Mantığı

Önerilerin hesaplanması anlık yapılmamalı.

Bunun için Railway üzerinde ayrı bir **Cron Service** kurulmasını istiyorum.

Öneriler:

- Günlük olarak yeniden hesaplanabilir.
- Alternatif olarak kullanıcı Refresh butonuna bastığında yeniden hesaplanabilir.
- Bu hesaplama playlist önerileri için ayrı bir servis mantığında çalışmalı.

---

### Öneri Algoritması

Öneriler aşağıdaki öncelik sırasına göre oluşturulsun.

#### 1. Öncelik

Playlist içerisindeki şarkıların **genre dağılımı** en yüksek ağırlığa sahip olsun.

Önerilecek şarkılar öncelikle playlist'in müzikal karakterini yansıtmalı.

---

#### 2. Öncelik

Playlist içerisinde bulunan veya kullanıcının sık dinlediği sanatçıların, kullanıcının henüz çok dinlemediği veya hiç dinlemediği diğer şarkıları önerilebilsin.

Yani sistem sadece:

> "Çok sevdiğin ve bu listede olmayan şarkılar"

mantığında çalışmasın.

Bunun yanında:

> "Sevdiğin sanatçıların henüz keşfetmediğin şarkıları"

da önerebilsin.

Böylece kullanıcı playlistini genişletebilecek yeni parçalar keşfedebilsin.

---

### Katalog Geliştirme

Bunun çalışabilmesi için mevcut katalog yapısı yeterli olmayacaktır.

Katalog yalnızca kullanıcıların kendi müzik verilerine bağlı olmamalı.

Ek olarak doğrulanmış sanatçılar için sistemin kendi kataloğu bulunmalı.

Bu katalog;

- gerçek sanatçıları,
- gerçek track'leri,
- doğru artist-track ilişkilerini,
- genre bilgilerini

içermeli.

Bu katalog zamanla:

- diğer kullanıcıların verileriyle,
- veya daha önce kullandığımız katalog mantığını manuel olarak zenginleştirerek

büyütülebilir.

Yani örneğin benim veya başka bir kullanıcının müzik verisinde bulunmayan ancak doğrulanmış olarak bildiğimiz bir sanatçının tüm şarkıları katalogda yer alabilmeli.

---

### Amaç

Bu yapı sayesinde öneriler yalnızca kullanıcının mevcut dinleme geçmişiyle sınırlı kalmaz.

Sistem, kullanıcının sevebileceği ancak henüz keşfetmediği şarkıları da önerebilir.

Hedef, Spotify benzeri, hatta mümkünse daha güçlü bir playlist öneri sistemi oluşturabilmektir.

## Mobil Navigasyon – Date Mode / Music Mode

Mobil navigasyonu daha verimli kullanmak istiyorum.

Şu an alt navigation bar'da:

- Recap
- Keşfet
- Anasayfa
- Mesajlar
- Profil

bulunuyor.

Ancak Rosso'da bunların dışında önemli sayfalar da var. Örneğin:

- Taste
- Playlist

Bu sayfalara şu anda yalnızca Anasayfa üzerinden erişilebiliyor.

---

## Genel Yaklaşım

Rosso aslında iki farklı deneyim sunuyor:

- Date / Social deneyimi
- Music deneyimi

Bunu mobil navigasyona da yansıtmak istiyorum.

---

## Desktop

Desktop'ta soldaki sidebar yeterince geniş olduğu için mevcut yaklaşım korunabilir.

Gerekirse tüm ana sayfalar sidebar'da görünmeye devam edebilir.

Bu değişiklik öncelikli olarak mobil navigasyon için düşünülmeli.

---

## Mobil Navigation

Navigation bar toplam 5 öğeden oluşmaya devam etsin.

Bazı sekmeler sabit kalsın.

### Sabit Sayfalar

Bu üç sayfa her iki modda da aynı konumda kalmalı.

1. Recap
2. Anasayfa
3. Profil

Konumları değişmemeli.

---

## Date Mode

Varsayılan sosyal deneyim.

Sıralama şu şekilde olsun:

- Recap
- Keşfet
- Anasayfa
- Mesajlar
- Profil

Bu mevcut davranış korunabilir.

---

## Music Mode

Müzik odaklı deneyim.

Sıralama:

- Recap
- Taste
- Anasayfa
- Playlist
- Profil

Bu modda:

- Keşfet yerine Taste
- Mesajlar yerine Playlist

görünmeli.

---

## Mod Değiştirme

Mobil navigation için iyi düşünülmüş, sade ve doğal hissettiren bir **mode switch** tasarlanmasını istiyorum.

Bu switch sayesinde kullanıcı:

- Date Mode
- Music Mode

arasında kolayca geçiş yapabilmeli.

Switch'in tam konumunu ve görsel çözümünü mevcut tasarım diline göre sen değerlendir.

---

## Amaç

Mobilde sınırlı alan nedeniyle bütün sayfaları aynı anda göstermek yerine, kullanıcının o anki kullanım amacına göre iki farklı navigasyon katmanı sunmak istiyorum.

Böylece hem sosyal özellikler hem de müzik özellikleri ana navigasyonda yer alabilir, ancak ekran kalabalıklaşmaz.

## Homepage – Mikro Düzenlemeler

Homepage genel olarak istediğim seviyeye geldi. Bu değişiklikler tamamen küçük UX ve görsel tutarlılık düzenlemeleri.

---

## 1. Hero İstatistik Kartları

Sayfanın en üstündeki 4'lü istatistik alanında şu bilgiler yer alıyor:

- Şarkı
- Sanatçı
- Tür
- Dinleme

Şarkı, Sanatçı ve Dinleme kartları istediğim gibi çalışıyor; yalnızca toplam değeri gösteriyorlar.

Ancak **Tür** kartında örneğin:

> Hip Hop, Pop, Alternative Rock +46

şeklinde ek bilgiler gösteriliyor.

Bu detay kaldırılsın.

Kart yalnızca toplam tür sayısını göstersin.

Örneğin:

> **50 Tür**

Bu dört kart aynı hiyerarşiye sahip olmalı. Sadece tek kartın ekstra bilgi göstermesi görsel dengeyi bozuyor.

---

## 2. Dinlemelerim Kartı

Dinlemelerim bölümünde bulunan filtreler:

- Haftalık
- Aylık
- Yıllık
- Tüm Zamanlar

korunabilir.

Ancak istatistiklerde şu anda:

- Toplam Dinleme Süresi
- Toplam Şarkı
- Toplam Sanatçı
- Toplam Playlist

gösteriliyor.

Playlist sayısını şu anda güvenilir şekilde hesaplayamadığımız için burada yer almasının anlamı yok.

Playlist istatistiği kaldırılsın.

Kartta yalnızca:

- Toplam Dinleme Süresi
- Toplam Şarkı
- Toplam Sanatçı

gösterilsin.

---

## 3. En Çok Dinlenenler

Top 5 Track ve Top 5 Artist listelerinde eksik bir etkileşim bulunuyor.

Şu anda sadece liste olarak görünüyorlar.

Bunlar, Son Dinlenenler bölümündeki davranışla aynı olmalı.

Yani:

- Track adına tıklanınca Track Detail sayfası açılmalı.
- Artist adına tıklanınca Artist Detail sayfası açılmalı.

Bu davranış Son Dinlenenler ile tutarlı hale getirilsin.

---

## 4. Son Güncelleme Bilgisi

Sayfanın üst kısmında:

> Son Güncelleme • 2 saat önce

ve yanında Yenile butonu bulunuyor.

Buradaki süre şu anda kullanıcının en son dinlediği şarkının zamanı gibi algılanabiliyor.

Bu yanlış bir algı oluşturuyor.

Burada gösterilmesi gereken bilgi:

**Verilerin sisteme en son ne zaman çekildiği / senkronize edildiği** olmalı.

Örneğin kullanıcı Yenile butonuna bastığında veri başarıyla güncellenirse bu alan hemen:

> Az önce

şeklinde değişmeli.

Yani burada son dinleme zamanı değil, son veri senkronizasyon zamanı gösterilmeli.

---

## Not

Bunların dışında Homepage'in mevcut yapısından memnunum.

Dinleme Dağılımı, Platform Dağılımı, Müzik Zevkim ve yönlendirme kartları mevcut halleriyle korunabilir.

## Keşif Sayfası – Filtre Paneli Düzenlemeleri

Keşif sayfasındaki **Eşleşme / Öneri** yapısından ve gelen içeriklerden memnunum.

Yapılmasını istediğim değişiklikler yalnızca **Eşleşme** sekmesindeki filtreleme paneli ile ilgili.

---

## Genel Amaç

Filtreleme paneli şu an işlevsel olsa da hem UX hem de UI açısından zayıf kalıyor.

Kullanımı yeterince akıcı değil ve Rosso'nun genel tasarım kalitesinin gerisinde hissediliyor.

Bu paneli daha modern, daha kullanıcı dostu ve daha rahat kullanılabilir hale getirmek istiyorum.

Panelin mevcut tasarım diline uyacak şekilde yeniden ele alınmasını istiyorum.

---

## 1. Yaş Aralığı

Şu anda minimum ve maksimum yaş değerleri klavye açılarak giriliyor.

Bu yöntem kaldırılsın.

Dating uygulamalarında olduğu gibi çift uçlu bir **range slider** kullanılsın.

Kullanıcı:

- minimum yaşı
- maksimum yaşı

kaydırarak belirleyebilmeli.

Bu çok daha doğal ve hızlı bir kullanım sağlayacaktır.

---

## 2. Aynı Şehir

"Aynı şehir" filtresi mevcut haliyle uygun.

Toggle olarak kalabilir.

---

## 3. İlgi Alanları

Filtre panelinde iki farklı ilgi alanı mantığı bulunuyor.

Burada yalnızca:

**Karşı tarafta görmek istediğim ilgi alanları**

kalsın.

Benim kendi ilgi alanlarım burada yer almamalı.

Çünkü onlar zaten Profil sayfamda tanımlanıyor.

Filtre ekranının amacı benim bilgilerimi düzenlemek değil, karşı tarafta aradığım özellikleri belirlemek olmalı.

---

## 4. Maksimum Seçim Uyarısı

İlgi alanlarında bulunan:

> "En fazla 5 tane seçebilirsin"

uyarısı kaldırılsın.

Arayüzde bu metne ihtiyaç yok.

---

## 5. UI Düzenlemesi

Filtre paneli genel olarak fazla metin odaklı duruyor.

Rosso'nun diğer ekranlarına kıyasla görsel olarak daha zayıf hissediliyor.

Şunlara dikkat edilmesini istiyorum:

- Filtre grupları birbirinden daha belirgin ayrışmalı.
- Kartlar arka plandan daha net ayrılmalı.
- Başlıklar daha güçlü bir hiyerarşiye sahip olmalı.
- Boşluk (spacing) yeniden değerlendirilmeli.
- Kullanıcı filtreleri daha rahat tarayabilmeli.
- Genel görünüm daha premium hissettirmeli.

Mevcut panelin tamamı, Rosso'nun tasarım diliyle uyumlu olacak şekilde yeniden değerlendirilsin.

---

## 6. Emoji Kullanımı

Rosso genelinde emoji tabanlı bir görsel dil kullanıyoruz.

Filtre paneli tasarlanırken bu dil korunmalı.

Emoji kullanımına uygun, modern ve sade bir tasarım oluşturulmalı.

---

## Not

Bu istekler yalnızca **Eşleşme** sekmesindeki filtreleme paneli için geçerlidir.

Keşif sayfasının geri kalan yapısından ve Eşleşme / Öneri ayrımından memnunum.

## Mesajlar Sayfası – Düzenlemeler

Mesajlar sayfasının genel yapısından memnunum. Keşif sayfasıyla aynı tasarım dilini taşıyor ve genel kullanım deneyimi başarılı.

Yapılmasını istediğim değişiklikler aşağıdaki maddelerle sınırlı.

---

## 1. Toggle Tasarımı

Mesajlar sayfasındaki toggle, Keşif sayfasındaki toggle ile aynı tasarım dilini kullanmalı.

Şu anda burada aktif durumda yeşil vurgu kullanılıyor.

Bu doğru değil.

Aktif vurgu rengi, Keşif sayfasındaki gibi **turuncu** olmalı.

İki sayfa aynı tasarım sisteminin parçası gibi hissettirmeli.

---

## 2. Sohbet İşlemleri

Sohbet ekranında bulunan işlemler kontrol edilmeli.

- Sohbeti Bitir
- Şikayet Et
- Engelle

Bu işlemlerin tamamının gerçekten doğru şekilde çalıştığı test edilmeli ve eksik davranışlar varsa düzeltilmeli.

---

## 3. Mobil Mesaj Yazma Deneyimi

Mobilde mesaj kutusuna dokunulduğunda klavyenin açılması doğru davranış.

Ancak klavye açıldığında zaman zaman yerleşim bozuluyor.

Özellikle kontrol edilmesi gereken nokta:

- Mesaj giriş alanı klavyenin üzerine doğru konumlanmalı.
- Alt navigation bar klavyeyle birlikte yukarı taşınmamalı.
- Kullanıcı mesaj yazarken klavye ile mesaj kutusu arasında navigation bar görünmemeli.

Davranış, Instagram DM veya benzeri modern mesajlaşma uygulamalarındaki deneyime yakın olmalı.

---

## 4. Genel UX

Mesajlaşma deneyimi genel olarak sade kalmalı.

Amacımız ekstra özellik eklemek değil.

Instagram DM mantığındaki gibi:

- hızlı,
- akıcı,
- temiz,
- dikkat dağıtmayan

bir sohbet deneyimi sunmak.

Bu nedenle mevcut yapıyı koruyarak yalnızca UX ve responsive davranışlar gözden geçirilsin.

---

## Not

Bunların dışında Mesajlar sayfasında genel bir değişiklik istemiyorum.
Mevcut yapı korunabilir.

## Taste (Zevkin) Sayfası – Düzenlemeler

Taste sayfası bence Rosso'nun en karakteristik sayfalarından biri. Genel tasarım dili ve içerik yapısından memnunum. Yapılmasını istediğim değişiklikler aşağıdaki maddelerle sınırlı.

---

## 1. Kimliğin Bölümü

Sayfanın üst kısmındaki **"Kimliğin"** bölümü başarılı.

Burada kullanıcıya ait üç temel keyword gösteriliyor (örneğin: Derin, Gelgit, Daimi).

Bu üç kelime, kullanıcının müzik kimliğinin temel yapı taşlarını temsil ediyor.

Her kelimeye tıklandığında detay panelinin açılması mevcut haliyle korunabilir.

Ancak bu üç keyword'ün kart tasarımı daha güçlü hale getirilmeli.

İstediğim yaklaşım:

- Glassmorphism kullanılabilir.
- Aktif tema ile uyumlu olmalı.
- Arka planları mevcut halinden daha karakteristik görünmeli.
- "Kimliğin" bölümünün en dikkat çeken öğeleri bu üç keyword olmalı.
- Kartlar premium ve öne çıkan bir his vermeli, ancak genel tasarım dilinden kopmamalı.

---

## 2. Divider'lar

Sayfa genelindeki ince ayırıcı çizgiler (divider) fazla soluk kalıyor.

Özellikle liste yapılarında dikkatlice bakılmadığında neredeyse görünmüyorlar.

Bunlar biraz daha belirgin hale getirilsin.

Amaç:

- Liste yapısını daha okunabilir yapmak.
- Section ayrımlarını daha net hissettirmek.
- Görsel hiyerarşiyi güçlendirmek.

Bu değişiklik sayfa genelindeki divider'lar için geçerli.

---

## 3. Şu An & Değişmeyenler

Bu bölümler mevcut halleriyle başarılı.

Sadece yukarıda belirtilen divider düzenlemesi burada da uygulanabilir.

Bunun dışında herhangi bir değişiklik istemiyorum.

---

## 4. Chronotype

Chronotype kartının mevcut tasarımından memnunum.

Herhangi bir değişiklik yapılmasına gerek yok.

---

## 5. Tür DNA'sı

Tür DNA'sı bölümü de mevcut haliyle başarılı.

Korunabilir.

---

## 6. Dönemsel Evrim

Bu bölümü kaldırmak istiyorum.

Şu an yeterince anlamlı bir değer üretmiyor.

Özellikle Yıldız Sanatçılar bölümüyle yeterince ayrışmıyor ve benzer bilgiler sunuyormuş hissi oluşturuyor.

Bu nedenle **Dönemsel Evrim** bölümü tamamen kaldırılsın.

Akış şu şekilde devam etsin:

- Tür DNA'sı
- Yıldız Sanatçılar

---

## 7. Yıldız Sanatçılar

Bu bölüm mevcut haliyle başarılı.

Sadece sayfanın geri kalanıyla tutarlı olacak şekilde divider düzenlemesi burada da uygulansın.

Bunun dışında herhangi bir değişiklik istemiyorum.

---

## Not

Bunların dışında Taste sayfasının mevcut yapısından memnunum.

Sayfanın genel tasarım dili, bilgi mimarisi ve içerik yapısı korunabilir.

## Playlist Sayfası – Düzenlemeler

Playlist sayfasının genel yapısından memnunum. Sayfa hem bilgi mimarisi hem de genel tasarım dili açısından başarılı. Yapılmasını istediğim değişiklikler aşağıdaki maddelerle sınırlı.

---

## 1. Platform Filtresi Kaldırılsın

Şu anda sayfanın üst kısmında:

- Tümü
- Spotify
- YouTube Music
- Apple Music

şeklinde platform filtreleri bulunuyor.

Bu bölüm tamamen kaldırılsın.

Playlistleri platforma göre filtrelemek bu seviyede gerekli değil.

Ayrıca platform renkleri ve buton tasarımı genel tasarım dilini zayıflatıyor.

Bu alan kaldırılarak sayfa daha sade hale getirilmeli.

---

## 2. Araçlar Bölümü Yukarı Taşınsın

Sayfanın en altında bulunan araçlar bölümü:

- Platformlar Arası Taşı
- Playlist Oluştur
- Otomasyonlar

şu an çok aşağıda kaldığı için yeterince görünür değil.

Bu araçlar daha üst konuma taşınmalı.

Yeni akış şu şekilde olmalı:

- Hero alanı
- Araçlar
- Playlist arama ve kontrol alanı
- Playlist listesi

Böylece araçlar kullanıcı tarafından çok daha erken fark edilir.

---

## 3. Üst Bilgi Kartı

Sayfanın en üstünde bulunan özet alanı korunabilir.

Örneğin:

- Playlistler
- Tüm platformlardaki kütüphane
- Toplam playlist sayısı
- Platform sayısı
- Toplam şarkı sayısı

Bu bölüm sade ve başarılı. Herhangi bir değişiklik istemiyorum.

---

## 4. Playlist Kontrol Alanı

Araçlar bölümünün altında şu yapı devam etmeli:

- Playlist ara
- Sırala
- Grid / Compact görünüm

Bu yapı korunabilir.

---

## 5. Filtre Butonu

Mobil görünümde mevcut kontrol satırında küçük bir boş alan bulunuyor.

Bu alana yeni bir **Filtrele** butonu eklenebilir.

Önerilen yapı:

- Playlist Ara
- Sırala
- Grid / Compact Toggle
- Filtrele

Desktop tarafında ise mevcut yerleşime uygun olacak şekilde aynı mantık korunabilir.

Filtreleme panelinin tasarımını mevcut tasarım diliyle uyumlu olacak şekilde sen değerlendirebilirsin.

---

## 6. Sayfa Akışı

İstediğim genel bilgi mimarisi şu şekilde:

1. Hero
2. Araçlar
3. Playlist Arama + Kontroller
4. Playlist Grid/Listesi

Bu yapı hem daha doğal hem de kullanıcı açısından daha verimli olacaktır.

---

## 7. Playlist Detay Sayfası

Bir playlist açıldığında gösterilen detay sayfasından memnunum.

Genel tasarımı, bilgi yerleşimi ve içerik yapısı başarılı.

Bu sayfada herhangi bir değişiklik istemiyorum.

---

## Not

Bunların dışında Playlist sayfasının mevcut yapısı korunabilir.
```

## Landing Page – Düzenlemeler

Landing Page, kullanıcının Rosso ile ilk karşılaştığı ekran olduğu için ürünün karakterini ve sunduğu deneyimi en iyi şekilde yansıtmalı. Mevcut yapı genel olarak iyi ancak bazı bölümler güncel ürünümüzü yeterince temsil etmiyor. Aşağıdaki düzenlemeleri yapmak istiyorum.

---

## 1. Hero Başlığı

En üstte bulunan büyük **"ROSSO"** başlığı daha güçlü hale getirilsin.

İstediğim değişiklikler:

- Mevcut boyutu biraz daha büyütülsün.
- İçindeki gradient yeniden tasarlansın.
- Şu an kullanılan turuncu-yeşil geçişini istemiyorum.

Bunun yerine:

- Her tema için o temanın **en açık ana rengi** kullanılsın.
- Örneğin Green Butter temasında Butter tonu kullanılabilir.
- Gradient tek renk ailesi içinde akıcı ve canlı hissettirsin.
- Hafif hareketli (animated) bir gradient kullanılabilir.
- Genel his daha premium, canlı ve dikkat çekici olmalı.

Landing Page genelinde koyu arka plan kullandığımız için Hero metni daha açık tonlarda olmalı.

---

## 2. Hero Butonları

Şu anda iki buton bulunuyor:

- Müziğini Taşımaya Başla
- Nasıl Çalışır

Bunlar şu şekilde güncellensin:

- "Nasıl Çalışır" butonu kaldırılsın.
- "Müziğini Taşımaya Başla" yerine **"Kayıt Ol"** kullanılsın.

İlk aksiyon daha net ve daha doğru yönlendirme yapmalı.

---

## 3. Platform Logoları

Hero altında bulunan:

- Spotify
- Apple Music
- YouTube Music

metinleri ve platform tekrarları kaldırılsın.

Bu bölüm gereksiz tekrar oluşturuyor.

---

## 4. Endless Loop

Keyword'lerin sürekli aktığı (Endless Loop) bölüm başarılı.

Bu bölüm mevcut haliyle korunabilir.

---

## 5. Divider'lar

Landing Page genelindeki divider çizgileri biraz daha görünür hale getirilsin.

Şu an fazla soluk kalıyorlar.

Genel tasarım dilini bozmadan biraz daha belirgin hale getirilmeleri yeterli.

---

## 6. Özellikler Bölümü

Özellikler bölümü güncellenmeli.

Mevcut özellikler:

- Playlist taşıma
- Dinleme profili
- Recap
- Paylaşım

gibi başlıklar güzel ancak artık Rosso'nun sunduğu deneyimi tam olarak temsil etmiyor.

Özellikle yeni eklenen sosyal özellikler de burada anlatılmalı.

Örneğin:

- Müzik zevkine göre eşleşmeler
- Sana özel müzik önerileri
- Mesajlaşma
- Sosyal keşif
- Müzik kimliği
- Journey
- Taste

gibi ürünün güncel yetenekleri de bu bölümde yer almalı.

Bu bölüm tamamen mevcut ürünü yansıtacak şekilde yeniden değerlendirilsin.

---

## 7. Önizleme Bölümü

Önizleme (Preview) bölümünün genel tasarımından memnunum.

Ancak burada şu anda öne çıkarılan içerik yerine gerçek bir **Recap ekranı** kullanılmasını istiyorum.

Bunun için daha sonra birlikte karar vereceğimiz bir Recap ekranını kullanacağız.

Şimdilik bu bölüm:

- gerçek bir Recap ekranını sergileyecek şekilde
- hem desktop
- hem mobil

uyarlanabilecek bir yapıda tasarlansın.

Buradaki amaç gerçek ürün deneyimini göstermektir.

---

## 8. Süreç Bölümü

"Süreç" bölümü korunabilir ancak anlatımı daha güçlü hale getirilsin.

Rosso'nun nasıl çalıştığı daha anlaşılır şekilde ifade edilmeli.

Bilgi mimarisi yeniden değerlendirilebilir.

---

## 9. Alt CTA

Sayfanın en altındaki:

- Alfa
- Ödeme Yok
- Dinleme Geçmişin Hazır
- Ücretsiz Başla

bölümünden memnunum.

Bu bölüm korunabilir.

---

## Genel Not

Landing Page genelinde amaç yeni bir tasarım yapmak değil, mevcut tasarımı ürünün bugün geldiği seviyeye güncellemek.

Özellikle ürünün sosyal tarafı, müzik kimliği, Journey, Taste ve gelişmiş Recap deneyimi Landing Page'de daha doğru temsil edilmeli.


Tüm bunları makul birer sıralama ve uygulama planına oturtup uygulamanı istiyorum. Bu bir gece oturumu işi ve sabah kalktığımda tüm işlerin bitmsini, logların güncellenmesini her faz sonunda commit push isterim. 