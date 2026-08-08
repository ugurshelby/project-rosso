ROSSO — Yıllık Recap (2025) Mobil Story Deck: Düzeltme Listesi
P0 — Kritik (veri hataları ve görünür bug'lar)
1. 12/12 kapanış kartı — "5 sanatçı" veri hatası
Kapanış özeti "2025 boyunca 29.367 dakika · 5 sanatçı · 2.220 şarkı · 8 tür" diyor. 2025'te dinlenen gerçek sanatçı sayısı 809. Top-5 listesinin uzunluğu, toplam sanatçı sayısı sanılmış. artist_count alanını doğru RPC alanından çek.
2. 12/12 — "8 tür" tutarsızlığı
Kapanışta "8 tür" deniyor; journey'de aynı yıl için "43-50 farklı tür" geçiyor. Hangi metrik olduğu netleşsin (top-N tür mü, toplam tür mü) ve tüm modüllerde aynı tanım kullanılsın.
3. Progress bar / sayaç uyumsuzluğu
Kartlar 01/11 … 11/11 diye numaralanıyor, son kart 12/12 diyor. Üstteki progress bar 12 çubuk gösteriyor. Toplam kart sayısını tek bir kaynaktan al; tüm kartlar aynı paydayı kullansın (/12).
4. 07/11 (ZİRVE GÜN) — footer yapışması
"ROSSO" logosu ile sayfa numarası arasında boşluk yok: ROSSO07/11 şeklinde bitişik render oluyor. Ayrıca bu kartta footer ayıraç çizgisi ortalanmış/kısa; diğer kartlarda tam genişlik. Footer bileşenini tüm kartlarda ortak ve tutarlı hale getir.
5. 03/11 (YOLCULUĞUN) — kesik tür etiketleri
Tür şeridindeki dar segmentlerde etiketler hi… / ro… şeklinde kesiliyor; kullanıcı hangi tür olduğunu göremiyor. Segment genişliği etiketi taşıyamıyorsa etiket dışarı çıksın veya şeridin altına legend eklensin.
6. 06/11 (BASKIN TÜR) — debug satırı
Kartta // dominant_genre: pop · ratio: 0.32 satırı görünüyor. Bu bir geliştirici çıktısı; kullanıcıya kod değişkeni gösterilmemeli. Kaldır veya insan diline çevir.
7. 08/11 (KEŞFİN) — alt tab bar arkasından içerik geçiyor
"Arşive dön" metni yarı saydam tab bar'ın arkasından okunuyor. Tab bar tam opak yapılsın veya içeriğin altına tab bar yüksekliği kadar padding eklensin (tüm deck için geçerli).

P1 — Tekrar problemi (deck'in en büyük yapısal sorunu)
Her veri parçası deck içinde yalnızca bir kez görünmeli.
8. "220 yeni sanatçı" iki kez geçiyor — 02/11 (HİKÂYEN) ve 08/11 (KEŞFİN). Birinden kaldır; 08/11 daha uygun yer.
9. Pop/hip-hop geçişi iki kez anlatılıyor — 02/11: "ilk yarısında hip-hop ağırlıklı ilerledin, sonra pop'a yöneldin" ile 11/11: "pop senin imzan olurken, hip-hop yolculuğuna eşlik etti." Aynı bilgi, 9 kart arayla. 11/11 (TEK CÜMLEDE) yeni bir sentez sunmalı — örneğin zirve gün + streak + keşfi birleştiren bir kapanış cümlesi.
10. "29.367 dakika" iki kez — 01/11 kapak ve 12/12 kapanış. Kapaktan kaldır; kapak yalnızca kanca olsun, veri 12/12'de kalsın.

P2 — Layout: boş kartlar
Story kartları dikey format; içerik üstte toplanıp altta dev boşluk bırakmamalı. İçeriği dikey dağıt veya kart yüksekliğini içeriğe göre ayarla.
11. 02/11 (HİKÂYEN) — kartın ~%75'i boş siyah. Metin üstte bitiyor, altı tamamen boş; diğer kartlarda arka plan varken burada hiç yok, yarım kalmış duruyor. Metni dikey ortala veya bir arka plan/doku ekle.
12. 04/11 (YILIN ŞARKILARI) — 05. sıradan sonra kartın alt yarısı boş mor.
13. 05/11 (YILIN SANATÇILARI) — kartın alt ~%55'i boş lacivert.
14. 03/11 (YOLCULUĞUN) — sadece tek cümle var, kalan alan boş. Kart çok az iş yapıyor.

P3 — İçerik ve metin
15. 01/11 — sayı formatı tutarsız
"29367 dakika" nokta ayracı yok; diğer tüm kartlarda "29.367" formatında. (Not: bu maddenin tekrar sorunu #10 ile birlikte çözülmesi gerekebilir — kapaktan tamamen kalkacaksa format sorunu da düşer.)
16. 03/11 — tür şeridi neyi ölçüyor belirsiz
"pop" segmenti şeridin ~%70'ini kaplıyor ama 06/11'de pop %32 deniyor. Şerit süre bazlıysa (Mart–Aralık) kullanıcı bunu yüzdeyle karıştırıyor. Şeridin ne ölçtüğü metinle netleştirilsin.
17. 06/11 — yüzdeler toplamı eksik
"8 farklı tür dinledin" deniyor ama listede 5 tür var: %32+19+16+16+9 = %92. Kalan %8 için "diğer" satırı eklensin.
18. 06/11 — arka plan üzerinde kontrast yetersiz
Bar listesinin arkasındaki görsel yüzünden "rock" / "alternatif" satırları yer yer kayboluyor. Bar bloğunun arkasına daha güçlü karartma katmanı eklensin.
19. 10/11 — başlık okunmuyor
"122 gün üst üste müzik dinledin" beyaz metni, açık renkli yosun/çiçek görselinin üzerinde kontrast kaybediyor. Karartma katmanı veya metin gölgesi ekle.
20. 10/11 — etiket yanlış kelime
"İMZA ANIN" etiketi ile içerik uyuşmuyor: streak bir "an" değil, bir "süre". Etiketi içeriğe uygun bir kelimeyle değiştir.
21. 09/11 (KİMLİĞİN) — kart neredeyse boş
Tüm kartta tek bilgi "Tür Gezgini" rozeti; başka hiçbir şey yok. 11 kartlık deck'te bir kart iki kelimeye harcanmış. Kullanıcı "neden ben Tür Gezginiyim?" sorusunun cevabını alamıyor. Bir açıklama cümlesi veya kıyas eklensin (ör. "8 farklı türe dağıldın — çoğu kişi 3'te kalır"), ya da başka bir kartla birleştirilsin.
22. 04/11 — veri temizliği
#3 "Cambaz - Saygi1" / mor ve ötesi — şarkı adı alanında albüm/proje adı karışmış görünüyor. Şarkı/albüm/sanatçı alan eşlemesi kontrol edilsin.
23. 05/11 — uzun sanatçı adı hizayı bozuyor
"Dolu Kadehi Ters Tut" iki satıra kırılıyor, diğerleri tek satır → kart yükseklikleri hizasız görünüyor. Sabit yükseklik + esnek font boyutu veya satır sayısına göre eşitleme uygula.
24. 05/11 — mikro-veri eksik
Sanatçı isimleri var ama dinleme sayısı yok. Her sanatçı altına "X kez" eklenirse veri hissi güçlenir.
25. 04/11 ve 05/11 düzen olarak neredeyse aynı
Arka arkaya iki podyum+liste kartı monotonlaşıyor. Birinin kurgusu farklılaştırılsın.

Değiştirilmemesi gerekenler (koru)

12/12 kapanış akışı: anket deck'ten çıkarılmış, yerine "Arkadaşlarını keşfet" + "Yolculuğunu gör →" opt-in köprüsü gelmiş. Bu doğru çözüm, bozma.
02/11 anlatı metninin tonu ve uzunluğu ("Bu yıl kendi ritmini buldun...") — kısa, veriden çıkan, uydurmasız. Journey anlatı motoru için model alınacak referans bu.
04/11 podyum düzeni (#1 ortada büyük).
07/11 "Zirve Gün" konsepti.
10/11 streak konsepti.
Cover art'lar artık dolu geliyor (eski boş yeşil daire bug'ı çözülmüş).

Jarvis yukarıdaki metin claude'a tüm mobile yıllık recap ekranlarını attığımda ve gördüğü sorunları yazmasını istediğimde yazdıkları. Görsel olarak ciddi hatalar var bence ve çoğunlukla da katılıyorum. Ama içerik ve fikir öneri ilham daha yaratıcı çözüm gibi konular içinse chatgt ile çalışıyoruz ve onun verdiği önerilerde aşağıda, onları da incele ve net bir spece dökelim, gerekli yerlerde benim kararlarımı da al. 

Genel olarak çok kaliteli bir review olmuş. Özellikle P1 kısmı bence ürünü gerçekten iyileştiren kararlar. Benim ekleyeceklerim daha çok ürün tasarımı tarafında olurdu.

Katıldıklarım (%100)
P1 - Tekrar problemi

Bence en kritik problem bu.

Story deck'te kullanıcı her swipe'ta yeni bir şey öğrenmeli. Aynı bilgi iki kart sonra tekrar ediyorsa deck'in temposu düşüyor.

Özellikle;

yeni sanatçı
pop → hip-hop geçişi
toplam dakika

tekrarlarının kaldırılması kesinlikle doğru.

03 - Journey kartı

Bu kart şu an bence de en zayıf kartlardan biri.

Bir timeline gösteriyorsa kullanıcıya gerçekten

"nasıl değiştim?"

cevabını vermeli.

Tek cümle için ayrı kart ayırmak israf.

09 - Music Personality

Kesinlikle katılıyorum.

Ben "Tür Gezgini" yazıp bırakılmasını çok zayıf buluyorum.

En azından

Bu yıl 8 farklı türe yayıldın.
Çoğu kullanıcı 3-4 tür arasında kalıyor.

gibi tek cümle bile kartı anlamlı hale getirir.

25 - Top Songs / Top Artists

Çok doğru.

İki kart aynı layout ise kullanıcı

"aynı kart"

hissi alıyor.

Birisi podyum,

diğeri carousel,

veya

biri büyük kart,

diğeri magazine layout olabilir.

Eklemek isteyeceklerim
Hero

Eğer gerçekten dakika kapaktan kalkacaksa bence boşluk oluşacak.

Kapakta

unvan
görsel

tek başına biraz hafif kalabilir.

Ben identity chiplerini biraz büyütürdüm.

Discovery

Şu an

Yeni sanatçı

Yeni şarkı

Yeni tür

var.

Ben

En çok keşif yaptığın ay

bilgisini çok büyük gösterirdim.

İnsanlar zamanı daha iyi hatırlıyor.

Signature Moment

"İmza Anın"

gerçekten streak ile uyuşmuyor.

Ben isimlerden birini seçerdim.

İmza Rekorun ⭐
Yılın Rekoru ⭐⭐⭐
En Büyük Rekorun
Zirve Rekorun

"An" kelimesi yanlış.

Closing

İstatistiklerin burada olması bence doğru.

Ama tekrar

Hero'dan

aynısını almamalı.

Kararsız olduğum tek madde
2. Tür sayısı

Burada Journey ile Recap'in birebir aynı sayıyı vermesi gerektiğini düşünüyorum.

Kullanıcı

43

ve

8

görünce

"hangisi doğru?"

diye düşünür.

Bu güven problemi oluşturur.

Ben olsam bir madde daha eklerdim
Kart ritmi

Şu an sıralama

Hikâye

↓

Journey

↓

Top Songs

↓

Top Artists

↓

Genre

↓

Peak

↓

Discovery

↓

Personality

...

gidiyor.

Ben burada

Top Songs ile Top Artists arasına

Peak Day

veya

Journey

koyarak

aynı tip iki kartın arka arkaya gelmesini engellerdim.

Spotify Wrapped'ın en güçlü yanı sadece tasarım değil;

tempo yönetimi.

Sürekli

liste

liste

liste

yapmıyor.

Büyük kart

↓

küçük kart

↓

grafik

↓

büyük kart

↓

istatistik

↓

duygusal kart

şeklinde ritim oluşturuyor.

Bence Rosso'nun da bir sonraki seviyesi tam olarak bu olur. Şu an kartların tek tek kalitesi yüksek görünüyor; bundan sonra odak, kartların birbirleriyle oluşturduğu akış olmalı. Bu da kullanıcıların deck'i sonuna kadar sıkılmadan tamamlamasını sağlayan en önemli unsur.