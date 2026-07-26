> ⚠️ **SUPERSEDED — OTORİTE DEĞİL (2026-07-17):** Bu dosya bir arka-plan araştırma
> derlemesidir; **kanonik tasarım kaynağı değildir.** Buradaki bazı öneriler artık
> **geçersizdir**, çünkü Rosso'nun kanonik kararlarıyla çelişir:
>
> - **Accent rengi:** Bu belgede "Garnet `#733635`" birincil accent, Amber ise yalnız
>   uyarı rengi olarak geçer. **Geçersiz.** Kanonik accent **Amber `#F59E0B`**'dir
>   (`docs/design/rosso-design-system.md` §2.1 + `globals.css`).
> - **Serif font:** Bu belge "Instrument Serif" önerir. **Geçersiz.** Kanonik anlatı
>   serifi **Fraunces**'tır (§3; Instrument Serif 2026-07-17'de terk edildi).
>
> Çelişki hâlinde her zaman `rosso-design-system.md` geçerlidir. Bu dosya yalnızca
> renk teorisi / tipografi / Bento arka planı için referanstır.

# **Dijital Arayüz Tasarımında Renk Teorisi, Gelişmiş Tipografi ve Bento Düzen Sistemleri: Rosso Projesi İçin Bütünsel Tasarım Rehberi**

## **Renk Teorisinin Temelleri ve Dijital Tasarımdaki Dönüşümü**

Renk teorisi, ışığın fiziksel doğası ile insan gözünün algısal mekanizmalarını bir araya getiren, dijital ve basılı arayüzlerin estetik ve işlevsel başarısını doğrudan belirleyen bir bilim dalıdır1. Klasik renk teorisi; birincil, ikincil ve üçüncül renklerin renk çarkı üzerindeki konumlarına göre şekillenir3. Tasarımcılar, görsel uyum ve kontrastı sağlamak amacıyla monokromatik, tamamlayıcı (komplementer), yarı tamamlayıcı (split-complementary), benzer (analog), üçlü (triadic), dörtlü (tetradic) ve kare gibi matematiksel renk uyum modellerine başvururlar3. Dijital ekran teknolojilerinin gelişmesiyle birlikte renk teorisi, yalnızca estetik bir tercih olmaktan çıkıp kullanıcı deneyimini doğrudan etkileyen, okunabilirliği ve dönüşüm oranlarını şekillendiren kritik bir parametre haline gelmiştir1.  
Geleneksel renk psikolojisi, her bir tonun insan zihninde uyandırdığı belirli çağrışımları inceler7. Örneğin, koyu renk paletleri tarihsel ve kültürel olarak lüks, zarafet, otorite ve zenginlik duygularını pekiştirirken; yas, depresyon veya olumsuz hislerle de ilişkilendirilebilir7. Bu çift yönlü algısal doğa, dijital arayüz tasarımlarında renk dağılımlarının son derece titizlikle yönetilmesini gerektirir5. Dijital ürün tasarımında bu dengeyi kurmanın en güvenilir yöntemi, klasik iç mimari disiplininden uyarlanan 60-30-10 renk dağılım kuralıdır1. Bu kural uyarınca, arayüzün yüzde altmışını kaplayan baskın ton (genellikle nötr zemin renkleri) görsel bir sakinlik ve odaklanma alanı sunarken; yüzde otuzluk ikincil ton (kartlar, navigasyon barları ve metinler) yapısal hiyerarşiyi ve marka karakterini inşa eder1. Geriye kalan yüzde onluk vurgu tonu (aksiyona çağrı butonları ve aktif durumlar) ise görsel kıtlık prensibinden yararlanarak kullanıcının dikkatini anında kritik etkileşim noktalarına yönlendirir5.  
Aşağıdaki tablo, 60-30-10 kuralının küresel ölçekteki teknoloji liderleri tarafından dijital ürünlerinde nasıl uygulandığını ve bu oranların marka kimlikleriyle olan ilişkisini göstermektedir:

| Platform / Uygulama | Baskın Ton (%60) | İkincil Yapı (%30) | Vurgu Tonu (%10) | Tasarım Stratejisi ve Algısal Hedef |
| :---- | :---- | :---- | :---- | :---- |
| **Google Workspace** | Parlak beyaz ve açık gri tonları8 | Muted gri ve hafif mavi dolgular8 | Canlı birincil mavi ve marka renkleri8 | Maksimum odaklanma, temiz çalışma alanı ve hızlı fonksiyonel tarama8. |
| **Apple Resmi Web Sitesi** | Minimalist beyaz ve açık gri zeminler8 | Yumuşak ürün görselleri ve koyu gri metinler8 | Derin mavi eylem linkleri veya saf siyah aksanlar8 | Ürün odaklılık, premium marka hissi ve yüksek sanatsal boşluk dengesi8. |
| **Slack Arayüzü** | Açık nötr zeminler ve yumuşak beyazlar8 | Kurumsal mor ve koyu gri menü sütunları8 | Canlı yeşil, pembe ve mavi bildirim rozetleri8 | İşbirlikçi dinamizm, neşeli ama profesyonel iletişim dengesi1. |
| **Genel SaaS Arayüzleri** | Yumuşak beyaz veya hafif gri arka planlar9 | Koyu gri ve pastel mavi paneller9 | Parlak turkuaz, pembe veya canlı mavi aksiyon butonları9 | Net bilgi hiyerarşisi, düşük bilişsel yük ve yüksek dönüşüm odaklı yönlendirme5. |

## **Karanlık Mod Fizyolojisi, APCA Algoritması ve Gerçek Dünya Uygulamaları**

Karanlık mod (dark mode), modern işletim sistemleri ve uygulamalarda standart bir kullanıcı gereksinimi haline gelmiştir7. Düsseldorf ve MIT Agelab tarafından yapılan görsel algı araştırmaları, ışık modunun gün ışığında ve hızlı tarama senaryolarında hafif bir performans avantajı sunduğunu ortaya koysa da; karanlık modun özellikle düşük ışıklı ortamlarda göz yorgunluğunu azalttığını, katarakt benzeri göz kusurları (bulutlu oküler medya) olan bireylerde ışık saçılımını engelleyerek okuma konforunu artırdığını doğrulamaktadır7. OLED ve AMOLED ekranlarda her pikselin kendi ışığını üretmesi ve saf siyah piksellerde tamamen kapanması, karanlık modun donanımsal düzeyde ciddi bir pil tasarrufu sağlamasına da imkan tanır7.  
Ancak, profesyonel bir karanlık mod tasarımı asla renklerin doğrudan tersine çevrilmesinden (inversion) ibaret değildir7. Saf siyah (\#000000) zeminlerin kullanımı, insan gözünün fizyolojik sınırları ve ekran teknolojilerinin doğası gereği üç büyük sorun yaratır:

* **Halasyon ve Görsel Bulanıklık:** Koyu renk zemin üzerine yerleştirilen yüksek parlaklıktaki beyaz metinler, gözün retina tabakasında ışık kırılmasına yol açarak harflerin etrafında parıldayan bir hale (halation) oluşmasına neden olur12. Bu durum okuma hızını düşürür ve gözü hızla yorar12.  
* **Piksel Gecikmesi (Black Smear):** OLED ekranlarda tamamen kapalı olan piksellerin aktif hale gelme süresi, renkli piksellere göre daha uzundur14. Saf siyah zemin üzerinde hızlı kaydırma yapıldığında, açık renkli metinlerin arkasında siyah gölgelerin uzaması (lekelenme) kullanıcılarda görsel rahatsızlık yaratır14.  
* **Derinlik ve Katman Kaybı:** Gerçek hayatta nesneler yaklaştıkça daha fazla ışık alır ve daha açık görünür14. Saf siyah bir zeminde gölgeler kaybolduğu için derinlik (elevation) illüzyonu yaratmak, arayüz bileşenlerini katmanlandırmak imkansız hale gelir; tasarım düz ve cansız görünür14.

Bu fizyolojik ve teknik engelleri aşmak için modern tasarım sistemleri, saf siyah yerine koyu gri tonlarını tercih etmektedir13. Koyu gri zeminler, ışık patlamalarını sönümler, piksel lekelenmesini neredeyse tamamen ortadan kaldırır ve gölgelendirme yoluyla üç boyutlu bir yükselti hiyerarşisi kurulmasına olanak tanır13.  
Aşağıdaki tablo, sektörün önde gelen platformlarının karanlık mod zemin tercihlerini ve uyguladıkları derinlik hiyerarşilerini incelemektedir:

| Platform | Tercih Edilen Arka Plan Kodu | Katmanlaşma (Elevation) Mekanizması | Tasarım Gerekçesi |
| :---- | :---- | :---- | :---- |
| **Spotify** | \#121212 (Koyu Gri)14 | Katmanlar kullanıcıya yaklaştıkça arka plan rengi hafifçe açılır14. | Albüm görsellerinin kontrastını patlatmak ve müzik dinleme esnasında sinematik odak yaratmak7. |
| **YouTube** | \#0F0F0F / \#181818 \[cite: 12, 14\] | Video kartları ve menüler zemin üzerinde hafif gri tonlarla yükselir12. | Video izleme sırasında ekran ışığının gözü rahatsız etmesini önlemek7. |
| **Discord** | \#36393F (Orta-Koyu Slate Gri)14 | Sol kanal menüleri daha koyu, sağ sohbet alanı ise daha açık tonlardadır. | Saatlerce süren kesintisiz oyun içi iletişimde gözü dinlendirmek12. |
| **Twitter/X** | \#15202B (Koyu Mavi-Gri)14 | Bilgi akışını bölmeden yumuşak bir okuma derinliği sunar. | Sosyal medya akışındaki metin yoğunluğunu ve hızlı tarama alışkanlığını desteklemek16. |
| **Slack** | \#1A1D21 / \#1D1D1D \[cite: 12, 14\] | Paneller ince ve hafif beyaz sınırlar (opacity 8-12%) ile ayrışır14. | İş ortamında kurumsal kimliği korurken göz yorgunluğunu minimize etmek13. |
| **Figma** | \#1E1E1E (Kömür Grisi)12 | Araç çubukları ve paneller keskin sınırlar ve gölgelerle ayrılır12. | Tasarımcıların tuval üzerindeki renkleri en nötr şekilde algılamasını sağlamak. |

Karanlık mod tasarımlarında erişilebilirlik standartlarını denetlemek amacıyla geleneksel WCAG 2.1 yönergeleri uzun süre kullanılmıştır17. Ancak WCAG 2.1 algoritması, insan gözünün doğrusal olmayan ışık algısını hesaba katmadığı için koyu renk çiftlerinde ciddi hatalar vermektedir17. WCAG modelinde aynı puana sahip olan bir renk çifti, karanlık modda tamamen okunamaz hale gelebilir17. W3C tarafından geliştirilen yeni **APCA (Gelişmiş Algısal Kontrast Algoritması)**, bu sorunu çözmek için harf kalınlığı, yazı boyutu, arka plan parlaklığı ve kontrast yönünü (polarite) entegre bir şekilde hesaplayarak algısal bir aydınlık kontrastı (![][image1]) skoru üretir17.  
Aşağıdaki tablo, APCA standardının arayüz tasarımındaki ![][image1] kontrast eşiklerini ve bunların metin boyutlarıyla olan ilişkisini göstermektedir:

| APCA Aydınlık Kontrastı (Lc​) | Asgari Yazı Boyutu ve Kalınlığı | Arayüzdeki Fonksiyonel Kullanım Alanı | Tasarım Önerisi ve Davranış Modeli |
| :---- | :---- | :---- | :---- |
| **![][image2]** | **![][image3]** (Normal / Regular 400\)18 | Uzun gövde yazıları, makaleler ve kütüphane listeleri18 | Gözün en az çabayla okuma akışını sürdürebileceği birincil metin alanları19. |
| ![][image2] | ![][image3] (Normal) veya ![][image3] (Kalın / Bold 700\)18 | Bilgi içeren alt metinler, menü elemanları ve tablolar19 | Okunabilirliğin kritik önem taşıdığı her türlü arayüz elemanı için alt sınır19. |
| ![][image2] | ![][image3] (Normal) veya ![][image3] (Kalın)18 | Buton metinleri, kart başlıkları ve kısa etiketler18 | Okuyucunun hızlıca göz gezdireceği, kısa etkileşimli alanlar18. |
| ![][image2] | ![][image3] (Normal) veya ![][image3] (Kalın)18 | Büyük başlıklar, kahraman (hero) metrik sayıları18 | Kalın çizgiler ve geniş alanlar sayesinde düşük kontrastta bile kolayca algılanır17. |
| ![][image2] | Yalnızca çok büyük görseller ve dekoratif elemanlar18 | Etkin olmayan (disabled) butonlar, arama ipuçları18 | Okunması zorunlu olmayan, arayüz yapısını destekleyen yan elemanlar18. |
| ![][image4] | Hiçbir koşulda metinler için kullanılamaz18 | Dekoratif arka plan desenleri, ayırt edici olmayan çizgiler | İnsan gözünün algı sınırının altındaki en düşük görsel gürültü alanı18. |

## **Bento Izgara (Bento Grid) Düzen Sistemi ve Kullanıcı Arayüzü Psikolojisi**

Bento Grid tasarımı, ilhamını geleneksel Japon yemek kutularındaki bölmeli, fonksiyonel ve estetik yerleşim düzeninden alan çağdaş bir kullanıcı arayüzü düzen modelidir21. Geleneksel serbest akışlı ızgaraların (masonry grids) aksine, Bento yerleşimi katı, geometrik ve kesin sınırları olan hücrelerden (cell) oluşur21. Bu düzen sisteminin popülaritesi, Apple'ın ürün lansmanlarındaki sunum slaytları ve iOS işletim sistemindeki widget tasarımlarıyla zirveye ulaşmış, ardından tüm modern web arayüzlerine yayılmıştır24.  
Bento ızgarasının başarısı, insan zihninin görsel bilgiyi işleme biçimini açıklayan Gestalt psikolojisi ilkelerine dayanır24. Prägnanz Yasası uyarınca insan beyni, karmaşık görsel alanları en basit, en düzenli ve anlamlı formlara indirgeme eğilimindedir24. Bento hücreleri, arayüzdeki karmaşık veri kümelerini bağımsız ve net sınırlarla çevrilmiş odacıklara bölerek "bilişsel gruplama" (cognitive chunking) gerçekleştirir24. Bu durum, kullanıcının sayfayı tararken maruz kaldığı bilişsel yükü dramatik biçimde azaltır22. Yapılan kullanıcı deneyimi araştırmaları ve analitik veri ölçümleri, doğru tasarlanmış bir Bento ızgara yerleşiminin sayfada kalma süresini yüzde 47, tıklama oranlarını (CTR) yüzde 38 ve sunulan bilginin akılda kalıcılığını yüzde 62 oranında artırdığını ortaya koymaktadır24.  
Bento yerleşim sisteminin kararlı ve profesyonel görünmesini sağlayan üç temel tasarım kuralı bulunur:

1. **Matematiksel Birim Tabanı (Base Unit System):** Izgaradaki tüm kutuların boyutları rastgele değil, önceden belirlenmiş bir ana birim üzerinden matematiksel olarak hesaplanır21. Örneğin, ![][image5] boyutundaki bir ![][image6] taban hücresi referans alınarak, yatay kartlar ![][image7], dikey kartlar ![][image8] ve büyük kahraman panelleri ![][image9] veya ![][image10] ölçeklerinde tasarlanır21.  
2. **Ölçek Odaklı Hiyerarşi:** Bento tasarımında bilginin önemi, sayfanın neresinde konumlandığıyla değil, kapladığı alanın büyüklüğüyle (ölçek) belirlenir21. En önemli ana veri veya değer teklifi en geniş kutuda yer alırken, destekleyici metrikler küçük kutularda sergilenir21.  
3. **Hassas Mikromimari ve Boşluklar (Gaps/Padding):** Hücrelerin arasındaki boşlukların (gutter) sayfa boyunca milimetrik olarak eşit olması gerekir21. Genellikle tercih edilen ![][image11], ![][image12] veya ![][image13] değerlerindeki tutarlı boşluklar, tasarıma ritim kazandırır ve dağınıklığı önler24.

Aşağıdaki tablo, Bento tasarımının diğer popüler arayüz yerleşim modelleriyle olan yapısal ve işlevsel farklarını ortaya koymaktadır:

| Yerleşim Türü | Yapısal Özellikler | En Uygun Olduğu İçerik Türü | Mobil Duyarlılık (Responsive) Performansı |
| :---- | :---- | :---- | :---- |
| **Bento Izgara (Bento Grid)** | Katı, geometrik, değişken boyutlu kapalı hücreler21. | Dashboard panelleri, ürün özellikleri, zengin medya karmaları21. | Mükemmel (Ekran küçüldükçe hücreler dikey olarak sıralanır)21. |
| **Masonry Izgara (Pinterest Tipi)** | Akışkan, dikeyde değişken ama yatayda sabit kolonlar21. | Fotoğraf galerileri, görsel ağırlıklı portfolyolar, keşif akışları21. | İyi (Sütun sayısı dinamik olarak azalır ama akış kontrolü zordur)21. |
| **Geleneksel Liste (Linear List)** | Tek boyutlu, yukarıdan aşağıya akan doğrusal satırlar21. | Blok yazıları, e-posta kutuları, detaylı şarkı listeleri21. | Mükemmel (Doğal mobil kaydırma deneyimiyle birebir eşleşir)21. |
| **Kahraman Blok (Full-Page Hero)** | Tüm ekranı kaplayan tek ve devasa bir görsel/metinsel alan21. | Açılış sayfaları, tek ürün tanıtımları, promosyon alanları21. | Orta (Görsel oranların mobil ekranlarda kırpılması gerekir)21. |

## **Çağdaş Tipografi Eğilimleri, Yazı Karakteri Eşleştirmeleri ve Tablosal Dinamikler**

Tipografi, bir kullanıcı arayüzünün estetik tonunu belirlemenin ötesinde, kullanıcının bilgiyi tarama ve sindirme hızını doğrudan belirleyen görsel bir mühendisliktir6. Modern tipografi sistemleri serif (tırnaklı), sans-serif (tırnaksız), slab-serif (kalın blok tırnaklı), script (el yazısı), display (dekoratif/başlık) ve monospaced (tek aralıklı) olmak üzere altı ana sınıfa ayrılır26. Dijital ürün tasarımcıları için iki farklı yazı karakterini eşleştirmek (font pairing); görsel kontrastı, biçimsel genetik uyumu (formal DNA) ve ekran çözünürlük doğruluğunu (screen fidelity) aynı anda dengelemeyi gerektiren hassas bir süreçtir27.  
Yazı karakterleri eşleştirilirken yapılan en büyük hata, benzer yapıdaki iki nötr yazı tipini yan yana kullanmaktır; bu durum hiyerarşiyi yok eder ve tasarımın düzensiz görünmesine yol açar26. Bunun yerine, aralarında belirgin optik kontrast barındıran ama aynı dikey metrik oranlarını (x-height) paylaşan aileler tercih edilmelidir26.  
Aşağıdaki tablo, çağdaş dijital ürünlerde kabul görmüş en güçlü ve estetik yazı karakteri eşleşmelerini analiz etmektedir:

| Birincil Display / Başlık Fontu | Destekleyici Gövde (Body) Fontu | Tipografik Sinerji ve Karakter Analizi | En Uygun Olduğu Dijital Sektör / Konsept |
| :---- | :---- | :---- | :---- |
| **Neue Montreal** (Modern Grotesk)28 | **Editorial New** (Zarif Serif)28 | Kusursuz bir çağdaş-klasik dengesi; yüksek kontrastlı yapısıyla okumayı canlandırır28. | Kültür-sanat platformları, dijital yayıncılık, küratörlü portfolyolar28. |
| **Fraunces** (Değişken Serif / opsz)27 | **Epilogue** (Hümanist Grotesk)27 | Fraunces'ın organik ve kıvrımlı hatları, Epilogue'un rasyonel ve temiz yapısıyla dengelenir27. | Yaratıcı stüdyolar, içerik platformları, modern e-ticaret siteleri27. |
| **Instrument Serif** (İnce/Zarif Serif)27 | **Instrument Sans** (Nötr Sans)27 | Aynı tasarım kökeninden gelen (superfamily) bu iki font, milimetrik bir yapısal DNA uyumu sergiler27. | SaaS ürün sayfaları, geliştirici araçları, karanlık mod arayüzleri27. |
| **Crimson Pro** (Akademik Serif)27 | **Hanken Grotesk** (Sakin/Nötr Sans)27 | Crimson Pro'nun edebi ve ciddi duruşu, Hanken Grotesk'in iddiasız ve akıcı gövdesiyle rahatlatılır27. | Araştırma platformları, uzun okuma bültenleri, analitik bloglar27. |
| **Lettra Mono** (Köşeli Monospace)28 | **Nikkei** (Tarihsel/Etnik Serif)28 | Endüstriyel ve mekanik bir düzen ile organik, el yapımı sıcaklığın çarpıcı tezatlığı28. | Konsept tasarımlar, deneysel arayüzler, niş marka hikayeleri28. |
| **Right Grotesk** (Dinamik Sans)28 | **Right Serif Mono** (Mekanik Serif)28 | Mürekkep tuzakları barındıran cesur karakterler ile kararlı, dikey hizalı monospace yapısı28. | Teknik ürün lansmanları, esnek geliştirici panelleri28. |

Sayısal verilerin, süre sayaçlarının, koordinatların veya kod dizilimlerinin yer aldığı veri yoğunluklu ekranlarda tipografinin çok daha kritik bir görevi bulunur30. Standart oransal (proportional) fontlarda her bir sayının genişliği farklıdır; örneğin "1" rakamı yatayda "8" rakamına göre çok daha az yer kaplar30. Bu durum, sürekli güncellenen dinamik sayaçlarda veya dikey sayı sütunlarında metnin sürekli sağa sola titremesine (vibration/jitter) yol açarak kullanıcının odaklanmasını engeller30. Bu teknik hatayı çözmek için tek aralıklı (monospace) fontlar kullanılmalı ya da standart fontların OpenType ayarlarından **Tablosal Sayılar (Tabular Numbers / tabular-nums)** özelliği aktif edilmelidir27. Tablosal sayılar sisteminde tüm rakamların yatay genişlikleri milimetrik olarak eşitlenir, böylece arayüzde mükemmel bir dikey hizalama ve sarsıntısız bir veri takibi sağlanır30.

## **Rosso Projesi Tasarım Stratejisi ve Uygulama Mimarisi**

Rosso projesi; Spotify, YouTube Music ve Apple Music platformlarındaki kullanıcı kütüphanelerini ve dinleme geçmişlerini bir araya getiren, kişisel müzik analitiği sunan ve uzun vadede müzik zevki odaklı bir sosyal keşif platformuna dönüşmeyi hedefleyen gelişmiş bir web uygulamasıdır31. Rosso'nun marka kimliği, kendi içinde çatışmayan ama birbirini besleyen iki zıt kişiliğin harmonisi üzerine kuruludur31:

* **Veri Laboratuvarı / Hi-Fi:** Otoriter, sakin, rasyonel, koyu, güven telkin eden analitik omurga31. Bu kimlik UI düzeyinde tablosal sayılarla, monospace meta verilerle ve yapısal Bento metrik kartlarıyla kendini gösterir31.  
* **Müzik Platformu:** Tanıdık, sıcak, ergonomik, duygusal bağ kuran yüzey dokusu31. Bu kimlik UI düzeyinde albüm kapak sanatlarıyla, akıcı playlist ergonomisiyle ve renkli platform rozetleriyle hayat bulur31.

Rosso'nun tasarım kararları, projenin on temel ürün ilkesiyle (Netlik \> süsleme, Tutarlılık \> tekil yaratıcılık, Affedici UI, ISRC \= tek kaynak, Veri kaybı yok, Platform izolasyonu, Kullanıcı kahramandır, Lehine çerçeveleme, Kıyas yok ayna var, Güven zeminidir) doğrudan ilişkilendirilmiştir31.

### **Rosso Renk Paleti ve 60-30-10 Entegrasyonu**

> **Görsel pedagoji:** Samurai Jack kare analizi ve Rosso sayfa denetim listesi için
> `docs/design/references/60-30-10-renk-kurali.md` — animasyon örnekleri, oran disiplininin
> kanıtı; accent'in seyrek kullanımı ve squint testi ile birlikte okunmalı.

Rosso tasarım sistemi, premium bir his uyandırmak ve göz yorgunluğunu engellemek adına öncelikli olarak karanlık zemin odaklı (dark-first) kurgulanmıştır31. Saf siyah (\#000000) kullanımı kesinlikle yasaklanmıştır31.

* **%60 Baskın Zemin (--color-bg-base):** Sıcak Koyu Kahve-Gri (\#141212) tonu seçilmiştir14. Bu ton, kullanıcının müzik dinleme odaklılığını sinematik bir hisle desteklerken, göz yorgunluğunu önler ve saf siyahın yarattığı piksel lekelenmesi hatasını bertaraf eder7.  
* **%30 Yapısal Katman ve Metinler (--color-bg-surface / \--color-text-primary):** Hücre arka planları için Yükseltilmiş Grafit Kömürü (\#1E1E1E)12, birincil metinler için yumuşak Toz Krem (\#DED5D5)32 ve ikincil açıklamalar için Muted Kurumuş Kil (\#807978) tercih edilmiştir3. Krem tonlarındaki metinler, karanlık modda halasyon (ışık halkası) etkisini ortadan kaldırır13.  
* **%10 Vurgu Tonu (--color-accent-garnet / \--color-accent-amber):** İtalyanca kırmızı anlamına gelen Rosso markasını temsil etmek üzere ana vurgu rengi olarak Garnet (Lal Taşı Kırmızısı \- \#733635) belirlenmiştir3. Garnet; olgunluk, kalite ve sarsılmaz bir kültürel miras hissi uyandırır32. Rönesans döneminde meleklerin otoritesini simgelemek üzere kullanılan bu asil kırmızı33, arayüzde birincil eylem (CTA) butonlarında ve önemli etkileşim noktalarında nadirce kullanılır5. Eşleşmeyen şarkılar veya atlanan parçalar (skipped=true) gibi uyarı durumlarında ise tamamlayıcı bir dinamizm sunan kehribar sıcaklığındaki Amber (\#FFBF00) rengi devreye girer31.

### **Rosso Düzen Sistemi: Canvas ve Index Modu**

Bento ızgarası, Rosso'da bilginin yoğunluğuna göre iki farklı modda çalışır31:

* **Canvas Modu (Nefes Alan Tasarım):** Kullanıcının kendi müzik kimliğini yansıtan profil kartlarının, müzik zevki grafiğinin (Living Avatar) ve sosyal keşif eşleşmelerinin yer aldığı özet ekrandır31. Burada bento kartları geniştir (![][image14] iç dolgu), kenarları son derece yumuşaktır (![][image13] border-radius) ve aralarındaki boşluklar nefes alır (![][image13] gap)24.  
* **Index Modu (Yoğun Ritmik Tasarım):** Şarkı transfer listelerinin, çapraz platform kütüphane karşılaştırmalarının ve teknik müzik verilerinin sergilendiği ekrandır31. Bu modda bento hücreleri sıkılaşır (![][image12] iç dolgu, ![][image11] border-radius, ![][image12] gap) ve 8pt grid sisteminin katı dikey hizalama kurallarına tabi olur24.

### **Rosso Tipografi Üçlüsü ve Algısal Hiyerarşi**

Rosso, bilgiyi netleştirmek ve "veri ciddiyeti ile müzik sıcaklığı" sentezini kurmak için üç farklı yazı karakterini görevlendirmiştir31:

1. **Archivo (--font-display):** Héctor Gatti tarafından tasarlanan, 19\. yüzyıl Amerikan grotesklerinden ilham alan ödüllü değişken yazı karakteridir35. Büyük başlıklarda ve devasa analitik metrik sayılarında kullanılarak "veri laboratuvarı" kimliğinin rasyonel gücünü temsil eder31.  
2. **Hanken Grotesk (--font-body):** Alfredo Marco Pradil imzalı, sakin, temiz ve son derece okunaklı bir grotesktir37. Tüm standart kullanıcı arayüzü metinlerinde, butonlarda ve açıklamalarda kullanılarak gözü yormayan akıcı bir okuma konforu sağlar29.  
3. **Geist Mono / JetBrains Mono (--font-mono):** Teknik verilerin, çalma sürelerinin, şarkı sayaçlarının ve ISRC kodlarının sergilenmesinde kullanılır31. Okunması zor olan karakter ayrım testlerini (1, I, l ve O, 0\) başarıyla geçen bu fontlar, Rosso'nun "Hi-Fi veri hassasiyeti" omurgasını sembolize eder30.

Aşağıdaki tablo, Rosso Tasarım Sisteminin token mimarisini, renk kodlarını ve bunların APCA algısal kontrast yönergelerine olan tam uyumluluğunu göstermektedir:

| CSS Değişken Token | Gerçek Renk / Font Değeri | Fonksiyonel Görevi | Tasarımdaki Algısal Ağırlığı | APCA Aydınlık Kontrastı (Lc​) Hedefi |
| :---- | :---- | :---- | :---- | :---- |
| \--color-bg-base | \#141212 (Sıcak Koyu Gri)14 | Uygulama ana zemin arka planı | %60 Baskın Alan31 | *N/A (Referans Zemin)* |
| \--color-bg-surface | \#1E1E1E (Yükseltilmiş Grafit)12 | Bento kart zeminleri, menüler | %30 İkincil Alan31 | ![][image2] (Zeminden ayrışma)19 |
| \--color-text-primary | \#DED5D5 (Yumuşak Toz Krem)32 | Şarkı adları, birincil metinler | %30 İkincil Alan31 | ![][image2] (Yüksek okuma konforu)19 |
| \--color-text-muted | \#807978 (Kurumuş Kil Rengi)3 | Sanatçılar, albümler, ISRC kodları | %30 İkincil Alan31 | ![][image2] (Yeterli yardımcı okuma)19 |
| \--color-accent-garnet | \#733635 (Garnet Kırmızısı)3 | Birincil CTA butonları, ana aksiyon | %10 Vurgu Alanı31 | ![][image2] (Kalın/Büyük buton yazısı)19 |
| \--color-accent-amber | \#FFBF00 (Amber Sarısı)34 | Uyarılar, atlanan parçalar, bildirimler | %10 Vurgu Alanı31 | ![][image2] (Anında dikkat çekme)19 |
| \--font-display | Archivo, sans-serif \[cite: 31, 39\] | Ana başlıklar, devasa istatistikler | Görsel Otorite | ![][image2] (Geniş/Kalın glif yapısı)19 |
| \--font-body | Hanken Grotesk, sans-serif \[cite: 31, 40\] | UI butonları, formlar, paragraflar | Ergonomik Akış | ![][image2] (Sürekli okuma konforu)19 |
| \--font-mono | Geist Mono, monospace \[cite: 31, 41\] | ISRC, süreler, tablosal sayaçlar | Teknik Hassasiyet | ![][image2] (Veri hücresi netliği)19 |

### **Rosso Tasarım Sistemi CSS Özel Değişkenleri Konfigürasyonu**

Rosso tasarım sisteminin teknik omurgasını oluşturmak amacıyla, küresel stil dosyasına dahil edilmesi gereken CSS konfigürasyonu aşağıdaki gibidir:

CSS  
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@700;900\&family=Hanken+Grotesk:wght@400;500\&family=Geist+Mono:wght@400;600\&display=swap');

:root {  
  /\* Renk Paleti Tokenları \- 60-30-10 Kuralı Uyarınca \*/  
  \--color\-bg-base: \#141212;        /\* %60: Sıcak Koyu Gri Zemin \*/  
  \--color\-bg-surface: \#1e1e1e;     /\* %30: Yükseltilmiş Bento Hücresi \*/  
  \--color\-border\-subtle: rgba(255, 255, 255, 0.08); /\* İnce Hücre Bölücüsü \*/  
    
  \--color\-text-primary: \#ded5d5;   /\* %30: Halasyonsuz Toz Krem Metin \*/  
  \--color\-text-muted: \#807978;     /\* %30: Yardımcı Muted Gri Metin \*/  
    
  \--color\-accent-garnet: \#733635;  /\* %10: Otoriter Marka Kırmızısı (CTA) \*/  
  \--color\-accent-amber: \#ffbf00;   /\* %10: Dinamik Uyarı Kehribarı \*/

  /\* Tipografi Tanımlamaları \*/  
  \--font-display: 'Archivo', sans-serif;  
  \--font\-body: 'Hanken Grotesk', sans-serif;  
  \--font\-mono: 'Geist Mono', monospace;  
}

/\* Genel Tarayıcı ve Okuma Optimizasyonu \*/  
body {  
  background-color: var(--color-bg-base);  
  color: var(--color-text-primary);  
  font-family: var(--font-body);  
  \-webkit-font\-smoothing: antialiased;  
  \-moz-osx-font\-smoothing: grayscale;  
}

/\* Tablosal Rakam Aktivasyonu (Titreşimsiz Sayaçlar İçin) \*/  
.tabular-nums {  
  font-variant\-numeric: tabular-nums;  
}

### **Duyarlı Bento Izgarası ve Mikro Etkileşimli Kart Mimarisi**

Rosso platformunun Canvas ve Index modlarında kullanılmak üzere tasarlanan, mobil uyumlu ve mikro etkileşimli bir Bento kütüphane kartının HTML ve Tailwind CSS mimarisi aşağıda sunulmuştur:

HTML  
\<\!-- Rosso Bento Izgara Yapısı \--\>  
\<div class\="rosso-bento-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6"\>  
    
  \<\!-- Bento Kartı: En Popüler Şarkı Veri Kartı (2x1 Genişliğinde) \--\>  
  \<div class\="col-span-1 md:col-span-2 bg-\[var(--color-bg-surface)\] border border-\[var(--color-border-subtle)\] rounded-2xl p-6 flex flex-col justify-between h-72 transition-all duration-300 ease-out hover:translate-y-\[-6px\] hover:scale-\[1.02\] hover:border-\[rgba(115,54,53,0.4)\] hover:shadow-\[0\_12px\_32px\_rgba(115,54,53,0.15)\] group relative overflow-hidden"\>  
      
    \<\!-- Arka Plan Premium Garnet Dokusu (Yalnızca Hover Durumunda Hafifçe Belirir) \--\>  
    \<div class\="absolute inset-0 bg-gradient-to-br from-\[rgba(115,54,53,0.05)\] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"\>\</div\>

    \<\!-- Üst Satır: Kategori Başlığı ve Platform Rozeti \--\>  
    \<div class\="flex justify-between items-center z-10"\>  
      \<span class\="font-mono text-\[10px\] tracking-wider text-\[var(--color-text-muted)\] uppercase"\>  
        En Çok Dinlenen Parça  
      \</span\>  
      \<\!-- Müzik Sıcaklığı Kimliği: Canlı Platform Rozeti \--\>  
      \<span class\="px-2.5 py-0.5 rounded-full text-\[9px\] font-mono font-semibold bg-\[rgba(115,54,53,0.15)\] text-\[var(--color-text-primary)\] border border-\[rgba(115,54,53,0.3)\] tracking-wider"\>  
        AMPLITUDE // ISRC-MATCH  
      \</span\>  
    \</div\>

    \<\!-- Orta Alan: Şarkı Bilgileri ve Kapak Görseli \--\>  
    \<div class\="flex items-center gap-5 my-auto z-10"\>  
      \<\!-- Albüm Kapağı (Ergonomik ve yumuşak köşeli) \--\>  
      \<div class\="w-20 h-20 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0 relative shadow-lg group-hover:shadow-\[0\_4px\_16px\_rgba(115,54,53,0.3)\] transition-shadow duration-300"\>  
        \<img src\="album\_art.jpg" alt\="Retrograde Cover Art" class\="object-cover w-full h-full" /\>  
      \</div\>  
        
      \<\!-- Başlıklar \--\>  
      \<div class\="overflow-hidden"\>  
        \<h2 class\="font-display text-2xl font-black tracking-tight text-\[var(--color-text-primary)\] truncate"\>  
          Retrograde  
        \</h2\>  
        \<p class\="font-body text-base text-\[var(--color-text-muted)\] mt-1 truncate"\>  
          James Blake  
        \</p\>  
      \</div\>  
    \</div\>

    \<\!-- Alt Satır: Teknik Meta Veri ve Titreşimsiz Sayaç Sinerjisi \--\>  
    \<div class\="border-t border-\[var(--color-border-subtle)\] pt-4 flex justify-between items-end z-10"\>  
      \<\!-- Teknik Omurga: ISRC Verisi \--\>  
      \<div\>  
        \<p class\="font-body text-\[9px\] text-\[var(--color-text-muted)\] uppercase tracking-wider"\>  
          ISRC Kodu  
        \</p\>  
        \<p class\="font-mono text-xs text-\[var(--color-text-primary)\] mt-0.5 tracking-tight"\>  
          GB-UM7-13-01234  
        \</p\>  
      \</div\>  
        
      \<\!-- Dinleme İstatistiği (Tabular Sayılarla Sabitlenmiş Sayaç) \--\>  
      \<div class\="text-right"\>  
        \<p class\="font-body text-\[9px\] text-\[var(--color-text-muted)\] uppercase tracking-wider"\>  
          Çalma / Süre  
        \</p\>  
        \<p class\="font-mono text-sm font-semibold text-\[var(--color-accent-amber)\] tabular-nums mt-0.5"\>  
          142 \<span class\="text-\[10px\] text-\[var(--color-text-muted)\]"\>kez\</span\> · 03:43  
        \</p\>  
      \</div\>  
    \</div\>

  \</div\>

\</div\>

## **Sonuç ve Gelecek Projeksiyonları**

Tasarım kararları, Rosso platformunun yalnızca estetik açıdan kusursuz görünmesini sağlamakla kalmaz, aynı zamanda kullanıcının kütüphane taşıma gibi stresli süreçleri ve analitik incelemeleri en yüksek konforla yönetmesini hedefler12. Bu bütünsel tasarım dili, "Kullanıcı kahramandır" ilkesini doğrular nitelikte, kullanıcıya kendisini küçümseyecek kıyaslamalar sunmak yerine kendi müzik zevkini keşfedeceği asil ve güvenli bir ayna tutar31. Gelecek projeksiyonlarında, web arayüzünün VR/AR (Sanal ve Artırılmış Gerçeklik) ortamlarına uyarlanmasında da Bento ızgaralarının bağımsız modüler yapısı ve APCA tabanlı perceptually uniform kontrast sistemi, Rosso platformunun kararlı ve esnek bir biçimde ölçeklenmesini garanti altına alacaktır11. Geliştirme sürecinde bu tasarım ilkelerine harfiyen uyulması, Rosso projesini hem rasyonel bir veri kütüphanesi hem de tutkulu bir müzik mabedi haline getirecektir31.

#### **Alıntılanan çalışmalar**

1. 60-30-10 Colors in UI Design | SquarePlanet \- HYPE4.Academy, [https://hype4.academy/articles/design/60-30-10-rule-in-ui](https://hype4.academy/articles/design/60-30-10-rule-in-ui)  
2. Color and contrast accessibility | web.dev, [https://web.dev/articles/color-and-contrast-accessibility](https://web.dev/articles/color-and-contrast-accessibility)  
3. Garnet \#733635 Hex Color: Shades & Color Palettes \- ColorKit, [https://colorkit.co/color/733635/](https://colorkit.co/color/733635/)  
4. Garnet \- HTML Color Codes, [https://htmlcolorcodes.com/colors/garnet/](https://htmlcolorcodes.com/colors/garnet/)  
5. Learn the Secrets of the 60–30–10 Color Rule for a Professional UI \- Mangcoding, [https://mangcoding.com/learn-the-secrets-of-the-60-30-10-color-rule-that-make-ui-look-professional/](https://mangcoding.com/learn-the-secrets-of-the-60-30-10-color-rule-that-make-ui-look-professional/)  
6. Hanken Grotesk Landing Pages: 1 Examples & Inspiration \- Lapa Ninja, [https://www.lapa.ninja/typeface/hanken-grotesk/](https://www.lapa.ninja/typeface/hanken-grotesk/)  
7. 12 Principles & Best Practices of Dark Mode Design \- Uxcel, [https://uxcel.com/blog/12-principles-of-dark-mode-design-627](https://uxcel.com/blog/12-principles-of-dark-mode-design-627)  
8. Best Practice Color Balance with 60–30–10 Rule for Harmonious Design, [https://alwanth.webflow.io/blog/best-practice-color-balance-with-60-30-10-rule-for-harmonious-design](https://alwanth.webflow.io/blog/best-practice-color-balance-with-60-30-10-rule-for-harmonious-design)  
9. The 60–30–10 Color Rule: A Frontend Designer's Secret to Visual Harmony \- Medium, [https://medium.com/@vioscott/the-60-30-10-color-rule-a-frontend-designers-secret-to-visual-harmony-0e663e0bf173](https://medium.com/@vioscott/the-60-30-10-color-rule-a-frontend-designers-secret-to-visual-harmony-0e663e0bf173)  
10. The 60-30-10 Rule: A Developer's Guide to UI Color Balance \- sixtythirtyten Blog, [https://www.sixtythirtyten.co/blog/60-30-10-rule-complete-guide](https://www.sixtythirtyten.co/blog/60-30-10-rule-complete-guide)  
11. Bento Grid Layout: A Modular Approach to Modern UX \- Peterdraw Studio, [https://peterdraw.studio/blog/bento-grid-layou](https://peterdraw.studio/blog/bento-grid-layou)  
12. Dark mode UI design: Best practices and examples \- LogRocket Blog, [https://blog.logrocket.com/ux-design/dark-mode-ui-design-best-practices-and-examples/](https://blog.logrocket.com/ux-design/dark-mode-ui-design-best-practices-and-examples/)  
13. Dark Mode UI/UX Design: Best Practices & Benefits \- Studjoow, [https://studjoow.com/en/le-dark-mode-une-tendance-incontournable-en-design-ui-ux](https://studjoow.com/en/le-dark-mode-une-tendance-incontournable-en-design-ui-ux)  
14. Dark mode mastery: why you should almost never use pure black (\#000000) \- Medium, [https://medium.com/design-bootcamp/dark-mode-mastery-why-you-should-almost-never-use-pure-black-000000-c97861d576bc](https://medium.com/design-bootcamp/dark-mode-mastery-why-you-should-almost-never-use-pure-black-000000-c97861d576bc)  
15. Opinion \- Pixel's material design based dark mode should have a pure black option \- Reddit, [https://www.reddit.com/r/GooglePixel/comments/1hcgt0y/opinion\_pixels\_material\_design\_based\_dark\_mode/](https://www.reddit.com/r/GooglePixel/comments/1hcgt0y/opinion_pixels_material_design_based_dark_mode/)  
16. Alternatives to Using Pure Black (\#000000) for Text and Backgrounds \- UX Planet, [https://uxplanet.org/alternatives-to-using-pure-black-000000-for-text-and-backgrounds-54ef0e733cdb](https://uxplanet.org/alternatives-to-using-pure-black-000000-for-text-and-backgrounds-54ef0e733cdb)  
17. Understanding the APCA Advanced Perceptual Contrast Algorithm \- Accessibility Checker, [https://www.accessibilitychecker.org/blog/apca-advanced-perceptual-contrast-algorithm/](https://www.accessibilitychecker.org/blog/apca-advanced-perceptual-contrast-algorithm/)  
18. APCA: The new color contrast standard for web accessibility | by Ekaterina Leudarovich, [https://medium.com/design-bootcamp/apca-the-new-color-contrast-standard-for-web-accessibility-f634511a3462](https://medium.com/design-bootcamp/apca-the-new-color-contrast-standard-for-web-accessibility-f634511a3462)  
19. The Easy Intro to the APCA Contrast Method, [https://git.apcacontrast.com/documentation/APCAeasyIntro.html](https://git.apcacontrast.com/documentation/APCAeasyIntro.html)  
20. WCAG2 contrast checks are flawed for light colors on dark so what's your approach for picking contrasting dark mode colors? : r/accessibility \- Reddit, [https://www.reddit.com/r/accessibility/comments/1o0bndy/wcag2\_contrast\_checks\_are\_flawed\_for\_light\_colors/](https://www.reddit.com/r/accessibility/comments/1o0bndy/wcag2_contrast_checks_are_flawed_for_light_colors/)  
21. Bento Grid UI Design Guide: Trends, Examples & Best Practices 2026 | Superfiles, [https://superfiles.in/bento-grid-ui-design-trend.php](https://superfiles.in/bento-grid-ui-design-trend.php)  
22. The Bento Grid Principle. How Japanese Tradition Elevates User… | by Jed Brown | Medium, [https://medium.com/design-den/the-bento-grid-principle-2427c95adc40](https://medium.com/design-den/the-bento-grid-principle-2427c95adc40)  
23. Bento Grids: The New Standard for Modular UI Design \- Galaxy UX Studio, [https://www.galaxyux.studio/blog/bento-grids-the-new-standard-for-modular-ui-design/](https://www.galaxyux.studio/blog/bento-grids-the-new-standard-for-modular-ui-design/)  
24. Bento Grid CSS Tutorial: Apple-Style Layout \+ Code (2026) \- Senorit, [https://senorit.de/en/blog/bento-grid-design-trend-2025](https://senorit.de/en/blog/bento-grid-design-trend-2025)  
25. Designing Bento Grids That Actually Work: A 2026 Practical Guide \- SaaSFrame Blog, [https://www.saasframe.io/blog/designing-bento-grids-that-actually-work-a-2026-practical-guide](https://www.saasframe.io/blog/designing-bento-grids-that-actually-work-a-2026-practical-guide)  
26. The Dos and Don'ts of Pairing Typefaces \- NN/G, [https://www.nngroup.com/articles/pairing-typefaces/](https://www.nngroup.com/articles/pairing-typefaces/)  
27. 10 Font Pairings So Good They Feel Like a Secret \- DEV Community, [https://dev.to/web\_dev-usman/10-font-pairings-so-good-they-feel-like-a-secret-8c3](https://dev.to/web_dev-usman/10-font-pairings-so-good-they-feel-like-a-secret-8c3)  
28. The Best Sans and Serif Font Pairings 2025, [https://pangrampangram.com/blogs/journal/best-font-pairings-2025](https://pangrampangram.com/blogs/journal/best-font-pairings-2025)  
29. Goodbye Quicksand: Free Font Alternatives \- Pimp my Type, [https://pimpmytype.com/quicksand-alternatives/](https://pimpmytype.com/quicksand-alternatives/)  
30. 65+ Best Free Monospace Fonts for Coding & Design 2026 \- CSS Author, [https://cssauthor.com/best-free-monospace-fonts-for-coding/](https://cssauthor.com/best-free-monospace-fonts-for-coding/)  
31. kimlik-ve-ilkeler.md  
32. Garnet Color: HEX \#733635, RGB Codes & Meaning | Icons8, [https://icons8.com/colors/garnet](https://icons8.com/colors/garnet)  
33. Garnet Color \- HEX \#733635 Meaning and Live Previews \- PaletteMaker, [https://palettemaker.com/colors/garnet](https://palettemaker.com/colors/garnet)  
34. Everything about the color amber \- Canva, [https://www.canva.com/colors/color-meanings/amber/](https://www.canva.com/colors/color-meanings/amber/)  
35. Archivo \- Google Fonts, [https://fonts.google.com/specimen/Archivo](https://fonts.google.com/specimen/Archivo)  
36. Archivo \- Wikipedia, [https://en.wikipedia.org/wiki/Archivo](https://en.wikipedia.org/wiki/Archivo)  
37. Hanken Grotesk \- Google Fonts, [https://fonts.google.com/specimen/Hanken+Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk)  
38. JetBrains Mono: A free and open source typeface for developers, [https://www.jetbrains.com/lp/mono/](https://www.jetbrains.com/lp/mono/)  
39. Archivo Variable | Adobe Fonts, [https://fonts.adobe.com/fonts/archivo-variable](https://fonts.adobe.com/fonts/archivo-variable)  
40. Hanken Grotesk | Adobe Fonts, [https://fonts.adobe.com/fonts/hanken-grotesk](https://fonts.adobe.com/fonts/hanken-grotesk)  
41. Geist Mono | Install \- Fontsource, [https://fontsource.org/fonts/geist-mono/install](https://fontsource.org/fonts/geist-mono/install)

[image1]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAaCAYAAABYQRdDAAAA+ElEQVR4XmNgGAW0BgFAPBeIZ6HhmUAsjKSOJKALxCFAvBSI3wNxNpTvDMSsSOrIApOAeD4QM6JLkAs0gfgtEBujS1ACgoD4PxALoktQAkBeBxlKNcALxIcZqGwozOun0SWgABQkJEcezOtz0CWgACTOgi6ID4BcAXIhyNBoNDkQALnQD12QEIAlpa8M2JMTSEwcXZAQWMsAcSUoN4FcBcpB0kCcDMQfgfgfQikYeAOxBhBzA/EeKIYDSyD+yQAxEB9GjjwxIL4CZYMcYAXE8ghp8oAnA8QhVAXlQPwQXZBS4ALEd5H4KkDchMSnCIBSA8VF4igYIAAATRou03SDCDUAAAAASUVORK5CYII=>

[image2]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD0AAAAXCAYAAAC4VUe5AAABmUlEQVR4Xu2XvytGURjHH/mxeBdREgspPxaDQWS02JBBvYsyWMhokcVCNjaFUgaLSZEMNoOZP0Aig5QyGfh+e+6t9z7p7eZ2z7md7qc+vd37vLf3Puec5zznFSkpKQmZMXgGD4y8FyzdcB6uwx94FF3TrMzCCdhoA0VhDr7CPhvIQA88hE9wCbYmw36pwFvR2c4TJv0Cz+EwbEiG3TIE3+GkDeRAM5yBD/BOPC79qmg9s75dwVnmJsrkOQgcDKfsiSbdZAMOGIAnost+MRnKjzZ4L5q0D9rhLnyDmyaWG8uiCXOZWbgE9+GCDWSANcw2xnrmbzpf1kzqWDTpUxMjvfAKdtrAP2GCTPRatJ697N4doi/BpDnjli3Reo9hm7kQHahLSf/SbFVrov2aA+kVtqhv+AVHTYwJfcDxmnuPcFA0iZvosx6s1x34DDeia2+MwE/RGa7nSvwAmBY3fbxQ8LTWZW+GzpToWTqmH7bUXAcJd16emXl6YxvbTob/ZFV080orN8nCwT8mbF9peyu/z5JIq9eNriQEfgHF1E29NiSWLAAAAABJRU5ErkJggg==>

[image3]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADkAAAAWCAYAAAB64jRmAAAAqElEQVR4XmNgGAWjYBSMggECPEAsiy443AAjEJ8E4iNAbAXEzKjSwxOAYvUtENcAsTCa3LACIM+BPAny7FQ0uWEHOIE4CYjXAbEWAyRpD1vgDcRngPg4EJugyQ15ACqEQB4EeW7YFUrcQJwMxM8YIEl12CVTUKHzEoj7gFgSTW7IA0UgngvEjxggMTmsgADDMMxvo2AUDGEA6oWAChticQVE2ygYBfQEAIdqGh+u7PVdAAAAAElFTkSuQmCC>

[image4]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD0AAAAXCAYAAAC4VUe5AAABgElEQVR4Xu2XPyhFYRjGH/lTIiVKYiHlz2IwiEy6i2wyKBuDRdkoicHCShYDk8FiIpLBprAymEUGKWUy8Dy959a97yCn7nfP7XR+9ev2nadzu+95z3u+c4GMjIw0M0yP6b5Tx1JLB52mK/SHHkRrmXqm6Cvt9kFaaaTXsG6Xmxa6TZ/pusuC0k/f6ZgPAtNLX+g8bXBZcGZh86z5Dk01HaU39D5aJ8IOrOgaH5SYWvpEL2G7RlVxXD6a6R2s6FDo1l2CjVCXyxJhAVbwgw9gndilMz74J6v0i27QJpclhoo6hBV95DKhrlzQNh/EQMWuwbq857JEaIV1WEWr455N2LznGaCnsAt1jngzWU/n6Anse+KcW1K0RX3DbsEhl+lHfdCRgmOPtA82o1fRZ1wmYU/tWzrusqAM0k9Yh/9yMX8CmUCYfVy3/BtdRgXNfR69rbX7gyVCxaroMx8kTY52Fqx7aF3BOpXoxUIPIb29aRvbKo7Ti/6YaPvSBcjIqEB+AYcUQgKe5S4qAAAAAElFTkSuQmCC>

[image5]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIMAAAAZCAYAAAASYJ1DAAAE5ElEQVR4Xu2YW6hVZRDHJ0ooKrILWZQpYQ8VUdENw+rBUnrIQCMLo85TQfgQRUVPCSIRIlgERRYSIuGliw/SS9DBHrpSBJnQBSwiSZAoKDArm5+z5uzZ09pru/bp7O2R7wd/zt7zffs7a2bNN9+sJVIoFAqFQqEwOLOzITFTdYlqRh4InKiarzpXdUIaOx7Ap4uzMYD/50t//y9S3SgW02OKWaq1qj/zQMV5qjdVP6t2qA6oVoo5HrlF9Y3qZdXnqt2q67pmTF+4sfNUG1W/pjHH/cf3Xv6zznLVuOpV1deqXXHCqOBmkpmniV3c4a5R4x4x+4pgO1m1U/Vj9f0k1euqfdK9ay4VSxzGpzNUQmLEjv9e9Xv38BGa/GcMzlB9qPpkYoZxq2pVso2MpmTgph9SLUj256Uz353GyTMnZoicI7Y7msrqVECSn56NCRIataEpGZr8J0mAm/6PavvEDIP45d+OjKZkcOevSfYnpTP/jurzuNhajq97e7BBPCf5nI+byXKh6mOxclx3blPuP1ItzgN9aEqGJv89Th6z13xCBev+proy2M6WTrJ6BR8K+aIjON6UDFywfx6X+mA8JPZ71mEeO+NxsR7kB9Ufqsek05j+VNld9DSPiB1LfOdvvxtJQryvGkt2+Exsl7ZlsslAEvRKBioG1+SxRPRlW1X7VX+r9oj1JU6MEeL/vR2+fyAWu1bki470SwZ+2y8ZGHeoIpule8eyU0kAHL4t2JdVNs7a68V2M08zbaD5fUpsd9G907ANylQmA3Zi4/B9afgO91X2L8WeVoANRMOOHR+fEGtyT6nGW5MvOjIVyZCDQWKQIKyBI9GOc2+INV4kxyC8q9qm+kp1bRprw7CTIX4Hqh1VkbElwc5mwUf6uE9Vc8JYa/JFR4aRDBDXiLAG9nVSf/4fDcvFyvAL0vyOpB+jToa4XowpXK36S7Uw2VuTLzrizvdKBujXQEan2iYDCYD9F7Gjoi38/gvVFWLl9MXu4VZMNhncx+w/6+YYt00GqgN2KgSfByZfdITFvbmJvCKd+XTBdMO7xR6nnFmq78QenZy6ZOCGbRRbj78RjoYHxXoHnhDoso8W1h2TTtmkKpAMg56nTcnQ5P+B6jtPVfi4c2KGQfzyb+uS4QLVXrGxeEx43/BSNbZaBq+iR4LFGzMWymWUc2qP2Fsyz7gbxAKy3ieJXRw3jGYNuBg+Y4vgILZ4/m8S+9/0B/yOxyiaJzrit6o5Z4k1kMyLu68O1uDp5D2xBjKzSqxLb7ODWPMqsc6ep5/8OBz9Z270PzbFXFeMCfFmA1webICfNLueyGwoEitWSO7N02LrjVW2m1QHxeble9mIn8d1illJEL4V25mPiv0jHDg1zMH5h8UCdZdqQ/X5/jAHWPcdsQSg6lAleL17r3QCnK8FmBdtubpEeDphp/S62fyflaq780AP/EzPiqU9+o/v0f+4S7lBz6rWiL3d5fU+CZZh/WfEGuct0qmMl6U5LiqWV65oz9XlfwEnbha70bPTWIQy/oBqkXQnixOPCZIRB/Ium87gPz728t8hjrziJ6Z1O9hvJInEmkN76TRM6nqGwn+Zsl19LDBX9ZzYCxOOBRIiv6YuWEz8SCRWxGxunHA8QAN4p1h5dMWnjIJBTGKMiBmxKxQKhUKhUBgp/wJX4XwQ+g/3qQAAAABJRU5ErkJggg==>

[image6]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAZCAYAAABOxhwiAAABKUlEQVR4Xu2WsWoCQRRFn0VAMCSFVVCIhZVtfsJGEMV8g4EUqSz9Fz9B0MpmwUILUfyAgLb2aWJh7mV2Ed9qnN1iFnQOnMK5C955Owwr4vHcHzlY1YsZ8AKf9OI5WLgGh3BzGjmlCPvwFzZUFuMBPsI3+AO3p7ETODiW5pQDeBCL4hFpihfEbPwS+VBbOMBAHBT/giP4rANQFlPCuoA4LM5X3IMTHYApbOvFKzgrHsENsDwnz0mzdBqcFyec/BIuJPmkIzIpXoHfcCbmhkhDJsXXsAM/4Vhltjgv/irH48HzzvLnbpprJC7OP6vDPdyFv21g4Tls6UCOk0+ygRJciSneVVkMfhfwQW0gZgL/wXu8qRdDuPkP+K6DCwwk3oEngCfB4/F4PDfEH4IrSxzEL8qQAAAAAElFTkSuQmCC>

[image7]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAZCAYAAABOxhwiAAABiUlEQVR4Xu2VQStFQRiGP6GISBYSxX+QLCxsbJWI+xcoCytl4zdYKGWhrG1ZsbixoIisSNla2LOwwPs2Z+6d8znOzJxCMk89de/3zb3nPd+dM1ckkfg/tMJhOAUHVe83YIYeXSziDj7CJ/gOa7Alt+Jn6Icb8BXOqF4OhtuCk6rO8LdwQNW/C+ZgaE65Lub6pcG7xSykfG15gW9w2qkV0QXbddGhIzMUm8cbnHe6Cbdhm1N/loAPg1V4AHt1Q8wzUxf/d7gEBycMr/czp83wY6qu4efW4JFugFM4r4seooJrJuA9HNGNEngDDM/Jc9IMXYXKwRk2NrSFk7+ClxI/aUul4JzWMTzRjUBG4QM8E3NCVCE6OE+GHbgvzQeNW2aoscLPDVyAK/BQ9UKJDr4uJnhn9p4nzC4cb6woh1vLbg/ud4YvOml8RAXnBblQewH7nHVFMPA5nNMNaU4+5gb4C1+Luf6S6uVw71DLi/r+PHiOz+piBie/DBd14wv25HOGkCM5kUgkEn+MD2lWU4N+FaHKAAAAAElFTkSuQmCC>

[image8]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAZCAYAAABOxhwiAAABiklEQVR4Xu2WTysGURTGj4VSiLARxYIFWSgLG0vKRonY+ATKworyMSztfATFyuYNxULKVinKBrGzIX+ep5nb3DnvnXGbW7Pg/uq3mHvmnXnumTt3XpFI5P/RAkf0YI10wxk4CttUzQkDj8MDeJcv1UYPfIYP8BN+w/bcGYpW2AGn4Bu8z5drYR4+SpLFMAG/0lopVYKzI/bNNHzcPo98W5IOM4OhMx3btcacVAm+CQ9hly6AQdiAC2rcxZwky4O/MXAVMPi+NeakSnC+G1vwWBfAKVzWgyXo9dwnSXA+jVKqBDdwAgzPzrNrDB0Cr3MinhMPCU7Y+St4KZ43LIDvzB5814UiQoMPw1t4DnvzJW/M0nuFs6pWSGjwa7gCN+CRqvnCJ3UDJ9PjATidld2EBB+SbHmwawzv2ml+40zyX+41uGMdN8GbcaP/gE/psQ8MfAGXdEGyzvtMgNdhp7mL2DIP/wI46ZfmH9CGJHtpGdzHF/VgCie/Dld1wYH5AGlf4Jh1XiQSiUT+AD/ljVGOraRuVwAAAABJRU5ErkJggg==>

[image9]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAZCAYAAABOxhwiAAAB10lEQVR4Xu2WzysFURTHj1CE/CyJYsFCWSjJgrKhbJQIC3+BsrAi/gpJKQtlbcuKxQtFkbIiZSeF2LEgP75fd+57d86b92YePQvmU58y59z75twz984QiYn5PxTCJtgPG1TuN6mCfbANlqhcIBfwBt7BDzgJC3wj8k8NvIfX8E1MHWW+EQ4sbgX2qjgnncN6Fc8XQ/AWFjuxDvju5dIohwlP/m15FjNpwIkFwY64N9PwcUd55PNimtXlxCq82LITS8KOL8FVWOTEn8RMGnZiQczCLVipE2LOTELCf4MMitkenGNhI1nDhhPzweL1fma3WbzbgSA4bw7u6ATYh2M6mAW9n+vEFM6nEYkeeAmbdSILXACLZ+fZNRb9E/g7e5LDwllsrkVb2PlTeCI53DAAnpk1+KITmeAqd8Ws9Du0wCt4CGv9qcjYrfco4S+GL+wqNyV10LhlGpMjwjmD43AGbqtcVPik+MQ7vWven3VkZEFM4aXeNd8w67A7OSI73Fp2e7BrLD7oTRPGAWx1rqfgonPtgzfk6dUew2pnXBAs+AiO6oSkOh9lAfZs6RpexfwLkIb9AOkJlDcN+3jwPT6igx7s/DSc0IkA7AdI+wDbnXExMTExMX+AT8y4WfVZjIRHAAAAAElFTkSuQmCC>

[image10]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAZCAYAAABOxhwiAAAB50lEQVR4Xu2WTSsFYRTHj6QIEVJCLFgoC2UhxUaUjYjYWFgrC1lQvoKU7CgL34FSLISiSNkqC2UjYUUhL/+/Z8Y99xgzc70uzK9+i3vOzDzneb8iCQn/hyxYCitgucn9JsWwDdbDXJML5BDuwyV4CsdgdtoTP08JvIBn8BE+w/y0Jww98Bo2qhhf2pCIF7+RbngOc1SM9Tx5uUA64R1sVTEWvgkLVCwIdkw3ZuF0x5nyKXFtNqtYoRebV7E0uL7r1O88cS/MqthHjMMVWGQToEpc5zmjUXSJWx58x4eDxjqWVSyUdngMa2wiAHZ6Eq7bBNiGAzYYgl2WZeIK52x8CDdGLxyGa7BDXFFx4bMsniPPUWPRX4Hf2ZLMOv66ZtlTjmQmxfN5nk4HkmGDBra/CO9tIg4s3G7YKGrhCdwVdyd8Bn/pXYk7NELhpcP1pLkRV/yEiYdxBAfF3QGrJhcXzhT3V5P3uxK2pNIpODJskA3pY+tWYmwMBTeyvzw4aiw+6KSJYkfSTzjuuWn1+w02MifuivXx1zjXWdgZTVjwHuy3CUmNfJwO8DscabarfRD3FyAQfpg354K4pcE1OiPuPI+C53ifDXpwUEbhkE0E4F9A1kvYoJ57R7W4AkYk3oWRkJCQkPD3vADDEVU9lHLbUAAAAABJRU5ErkJggg==>

[image11]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACsAAAAZCAYAAACo79dmAAAB9UlEQVR4Xu2VwStlURzHf8JCRgylNIqEmtlYkA2ysJFIyX9gYWOnaCb/gGk2JkVTk6xJrCjKS1b+Aol6JEJYKWKM79fvnHnnnjf3PoqHvE99ep3fuefe7zv3nHNFMmR4+2TBar/okAtrYLPotS8CH/wFLsB4sOsfnfAI7sMzuA1bA1ekAc7WB1gPL+BusPuePLgIa53aOPwLl0x/WokKWyYabNqp9ZjaKfzs1NNCVFjOHIMNOrUuU+MYjrUUib4pUmraT05UWFLgtftFw8bhJ9GxbNOf8Lfo+v4DN0T3BOmAB3DPOC/65zjG1mZMLZRUYX1u4QosdGrDomG/OTUyYOr+2mZtAuaIvrXJYHc4jwnbKLrh3KDEhuWvC9c013adV/8lOvPf4TqsCHaH89CwvOEWzPc7JDwsNyjvy3XuYu91A9u8vkgeEpYzuQx/mDZfXxMsNu3HhuWxOSU6xl9SkaQKy/XG1/YVZpvaRzgHy007LGwVPJTkZTAkes8R0XG8d0r4BWuH1/DYtF3Ytjvdd1Z0hokNuyOJs5fr+xyemDYpgX1wVBLPaoFXsEESk5GEPfB9Y5I4PsKuoTxyLDYsZ2tV9Ai6hGuw0ruG2jOaz4n9p/6s+MuAf/JZPgpPgR/21TIGN0XDcpPyC/Zq6Ya9nhkyvFvuANTzjB1HFwDCAAAAAElFTkSuQmCC>

[image12]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACsAAAAZCAYAAACo79dmAAACFElEQVR4Xu2VzyulURjHn2koU4pSYxSRUGbBwo/VsBmLaWpSWLOwtVNE/gEWRFOkNFlZKJnFbCY1N81qVhaKSCFRpNkg8vP77TnHPe9x33dGrhu53/qk93me43zPOc85VySttJ6/XoEyP5hA2aAcZPqJVIgm34PvYDOYCugdmANHIAaWQLFb8Nji7nCnasAx2Aqmb/UTrIMi8z0NrsEPkGWLUqV/mb0CY853BRgGVU4sZYoymyG6iy1+IoFyRU+Kemu+k64os/ngHHwCI2AXzIBCp4ZjuSDCE5gCO+AS/BG9E9Rn0fHbhnnRxXGMjc2aWKiizDJHE19FLyP1QXQBNM2dp3pNXb/5tuoy8TdenLFx0fHdYCKYDtf/mHXbwNYfgkoTs2b51xXzrKv24pOiOz8Efss9XpYos5yEF6zJiRWI1tLcFxMLM2trbZ0Vza2BC/DRy0Uqyix79gTUObFkmOWz+U10zALICabDFWXWvgbuZPZo2bfsXyrMbCnYk7tt0CPaCgOi4/qC6cTipeFN58T75tvXMliU+Or5j9lvrbcVcbMbEu/jevAXHNgiKA90gkGJz9UAzkAteG1id8Qj4gQ+MQk+H5x8RdQ0bzvbol2CC7NmuVu/RJ+gU9FFlng1hCfJE+U8sQTxB4k91gg6RHfHl98G3IhH+VFIhnyzT1ajYFXULC8pf8GerJpBm0daab1Y3QDAK443V5c6GwAAAABJRU5ErkJggg==>

[image13]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACsAAAAZCAYAAACo79dmAAACE0lEQVR4Xu2WzyulURjHH6GoKaRIFNlhYWGMhWSBBSWLURaWtnaKaDbTrEYRUjMpZG1jYawUyYo/YKQsSBTJBlFmzPfbOU/33Ofe907Kjyv3W58673Oec8/3nPc5570iGWX0dpUNKkArKDN9UeoHnTb4EtoDJ+AMPIA+kBWXkahrMGKDzykamgXNJk7Dv0GpiVMcMyou50XNfgCbHrZVN+AvaA9iqk9gTV7BLHdpCvwAOUGcr5hmuoMYVQBWQItEmy2U2MJL/POTiYZtfXJXabghiDFnGHz1bWtWF0hmwDw4Bn/ADqj1eV3izseRh4vn4jhGY8s+9l81gX1QaeKroCN4tmYpPjM+ZuKDPp5v4ozpWx0CP+O7U4sGkxmlJiX+DaQya+M14ALUm/icuJ0fB9uSfN6kYj2ugy3bAdWJq79QyUxFmeXdfSiJZ0A35x60mb5I5YpbJWuFpimWQ7lvc3KtJ4Wmrnybu655jzHLeRfFjeFG6dwpxXuTZrWmWEMLoNE/s9g5YQgn+ObbeuKjzFaDU0ksAx5YzvtF3Dj6SKnPEjvFIbugKMgLlScuZ0Lc7qjU7IG4OqV4L1+Cc02CisEA+C6xc8Dr8A58FPf5T5B+FKxR8kucqVBR+Uu+X81ytzbEldWtuHNQZXKIXo/2d+21+SyyZRCWSNrJmk1bTYv790azPPn8gqWtekCvIaOM3q3+AcP/j3dmLMRGAAAAAElFTkSuQmCC>

[image14]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAG8AAAAZCAYAAAA/vnC8AAAEO0lEQVR4Xu2YS6hWVRTH/2FBYmkvlCiwQQ1CwaJSyLRBBVnURKHAoYKOE4oeE3ViRRklGQ2KiAhqkIMeoiGHDBo0jRRpUlhRUhKUYO/1Y+3FWd/23Ov33ct9ec8f/tx71t7f/vZ6r/NJPXr06NGjx/zDAuP1xruN11ZrXbjIuNm4oV6Yw7hUrvtl9ULCFca7jDfJ988KHDf+YPzZ+J/xEbmDxsIa4x/GJ+qFOYhLjE8bfzR+aPzX+JnxhrQHXGU8ZTxp/Edup0UDO6YZOGifcW0l52LHjMsqOeAzv8v3zHXnkWWNXBfsAG6TByaywP3Gn+SODqyUO5q1GUFcHuZycUZ+sXuTLLDa+LwuDOdR+j6S6/JukXU5Dz15Zi1weZG9nGTTCrLoJeN+48VJHpd/KMnAEuMBtcp0OY8goDdw9tWF45XgmcZi43rjwvJMJhG4ZFrgPnmpZC4IoCc2eCvJmB2uUZuh9NAp7Y0YtjYul8eBOdLY87hxp7qd922RwQ+M3xX+afxG7XfcKi/Jsf6lXMl4hl+UvdMNjP6eXAd0zaj7G07KNgibYLfH5DowQ2DLV+RBAh6QzxehK8lAIJDBIXu/yEYGw8gJ4/Ik4yCaOREIupwHyFTk71Ryovkr49Ike1gezYfk51O+yOyZAno/Y/xeXo3C2F3gngw1Gyt5I285dyQZGX1QbpftSQ52qK16/P/a4PJowGG14wAHv6g2e87nvFxKQERpfrWITCYyX5X30mGAo8nUYZgHjGGxznhWbocucObr8opSo9G5FQtsk+v/aSXnLAL4OePnOtfuQ4No4nAiqsZhDWbNqM6L/lDvj+9kbVjs0mCJHY+rymdGAYPIUfmd8hwAIuB+Vfcw16jbeWEXWksNguRv4z31wrCIaKLWRumijFxX/ufVIBslXhVCTlaCUZ2HMZ4saxOOukmAAYOX7js12Pe5P3dalmSAMomxbynP2Ac7BRqN7rw31WblhNoGBsR5MXERcW+ord11Odot/0L+8sx0CcZy3pVFXv8igzHodVvlSkykzE0GW+T3yq9FOJGejRzdMihtN6ZnfmV6Kj036nYe+8JBGXwXdqfXso4fRgIG5IM1mQIxehf2yve8oEGDh/NOJ9lyebTm1w4ykQmUqTQ+zy8cfO7BJJtqrJBPfhiPLATR87p0qG30lzxzA02Rvy2fTqPMIvtY7QTJ6xOB81vZA+J7b1d7l3GRf2GoSUbU7yhj7Y9MC+d9YjxS5FzwWFnPe4Lh1PrM6QLVAEfR5xjpyRwCK0+M0eNr/mK8Oe1r5NMmFelr+Zn0s2fVVrX6LLK0tmtX9k45ctmMqZAoy/1kNoJM50X9UbnRhor8DjRqDc8Z6F8nwKzFWD1vvqDRDGXNZLFH/qsCzqNU1sPJhQ70xXHoT7nEHnMGXH5TYu4F8wHom/Wfb8Hbo0ePHj16TAn+B1tTMqfbME9eAAAAAElFTkSuQmCC>