Karşılaştığınız bu sorun, Spotify Web API'nin limitleri ve kullanım kuralları göz önüne alındığında oldukça tipik bir durumdur. Verdiğiniz bilgilere ve kaynaklara dayanarak sorunun kök nedenini, ceza durumunu ve uygulanabilir çözüm stratejilerini aşağıda bir rapor halinde sunuyorum.
1. Kök Neden (Neden Patlıyoruz?)
Sizin de tespit ettiğiniz gibi, uygulamanız Development Mode'da olduğu için katı kota sınırlarına tabidir
.
Spotify, API rate limitlerini 30 saniyelik kayan bir pencere (rolling window) içinde yapılan toplam çağrı sayısına göre hesaplar
.
Worker'ınız saniyeler içinde yüzlerce /search isteği gönderdiğinde, bu 30 saniyelik pencerenin limiti anında aşılır ve API 429 Too Many Requests hatası döndürmeye başlar
.
2. 19 Saatlik Ceza: Geçici mi, Kalıcı mı?
Karşılaştığınız 19.4 saatlik (~69865 saniye) engel geçici bir cezadır, uygulamanız kalıcı olarak banlanmamış (flaglenmemiş) veya kapatılmamıştır.
Spotify belgeleri, 429 hatasıyla birlikte dönen Retry-After başlığının, uygulamanızın API'ye tekrar çağrı yapmadan önce beklemesi gereken saniye sayısını belirttiğini açıkça ifade eder
.
Bu süre boyunca yapılan tüm istekler başarısız olmaya devam edecektir. Süre dolduğunda (yaklaşık 19 saat sonra) kotanız sıfırlanır ve search işlemlerine tekrar normal şekilde devam edebilirsiniz.
Ancak, rate-limit aşımı son derece agresif (saniyeler içinde binlerce istek) yapıldığında, Spotify sunucuları sistemi korumak için "exponential backoff" (katlanarak artan bekleme) sürelerini ekstrem seviyelere çıkararak bu tarz uzun soğuma periyotları dayatır
.
3. Extended Quota Mode Başvurusu ve Şartları
Development Mode limitini kaldırıp "Extended Quota Mode" (Genişletilmiş Kota Modu) almak, üretim (production) seviyesinde bir uygulama için şarttır
. Ancak onay süreci ve şartları çok katıdır.
15 Mayıs 2025 tarihinde güncellenen kurallara göre, Spotify bireysel geliştiricilerden gelen başvuruları artık kabul etmemektedir; yalnızca tüzel kişi/kuruluş başvuruları dikkate alınır
. Başvurunun onaylanması için şu şartları eksiksiz sağlamalısınız
:
Yasal/Kayıtlı Ticari İşletme olmak.
Aktif ve yayına alınmış bir hizmet işletiyor olmak.
En az 250.000 Aylık Aktif Kullanıcı (MAU) barajına sahip olmak.
Spotify'ın ana pazarlarında erişilebilir olmak.
Ticari sürdürülebilirlik kanıtı ve geliştirici şartlarına uyum.
Not: Başvuru süreci 6 haftaya kadar sürebilmektedir
. Eğer uygulamanız henüz başlangıç aşamasındaysa ve 250.000 MAU şartını sağlamıyorsanız, bu onay muhtemelen reddedilecektir.
4. Alternatif Eşleştirme Stratejisi (ISRC ve Toplu İşlemler)
Belirttiğiniz "ISRC tabanlı toplu lookup" stratejisi mantıklı olsa da, Spotify özelinde teknik bir kısıta takılmaktadır:
Spotify Web API'de /search endpoint'i ISRC ile aramayı destekler (q=isrc:XXX şeklinde)
. Ancak /search endpoint'i toplu (batch) sorguları kabul etmez; her ISRC için ayrı bir HTTP isteği atmanız gerekir.
Spotify'ın toplu veri çekebileceğiniz GET /tracks?ids=... (tek seferde 50 parça) gibi endpoint'leri vardır, fakat bunlar sadece Spotify ID'si ile çalışır
. Yani Spotify ID'sini bilmediğiniz bir şarkıyı aramak için her halükarda o kısıtlı /search endpoint'ine tek tek istek atmak zorundasınız.
Çözüm Önerisi (MusicBrainz veya Apple Music Köprüsü): Önceki konuşmalarımızda Apple Music API ile bir ISRC köprüsü kurduğunuzu belirtmiştiniz. Apple Music API, ISRC kodlarını toplu (batch) olarak sorgulamaya izin vermektedir. Metadata (genre, vb.) eksikliklerini ve eşleştirmeleri doğrudan ytmusicapi ile Apple Music (veya MusicBrainz) üzerinden yapıp, Spotify'ı denklemden çıkarmak veya sadece Spotify ID'lerini eşleştirdikten sonra doğrudan GET /tracks?ids=... (50'li gruplar halinde) kullanmak API yükünüzü büyük oranda hafifletecektir
.
5. Geliştirme (Kod/Mimari) Tarafında Yapılması Gerekenler
Worker'ınızdaki bu sorunu çözmek için şu throttle/circuit-breaker yöntemlerini uygulamalısınız
:
Dinamik Circuit-Breaker (Retry-After Okuma): Eğer API'den 429 statü kodu dönerse, HTTP yanıt başlığındaki (header) Retry-After değerini okuyup worker'ın çalışmasını (sleep/delay) o süre kadar durduran, ardından kaldığı yerden devam eden bir mekanizma şarttır
. Mevcut durumda worker'ınız bu değeri okumayıp üst üste vurmaya devam ettiği için süre 19 saate kadar çıkmıştır.
Oran Sınırlayıcı (Rate Limiting) Ekleme: Saniyede atılacak maksimum istek sayısını (örneğin 30 saniyede maksimum 10-15 istek olacak şekilde) kod tarafında kısıtlayan bir Token Bucket veya Leaky Bucket algoritması (Python'da ratelimit kütüphaneleri) kullanın.
Lazy Loading (Aşamalı İşleme): 8781 event'lik veriyi tek bir seferde saniyeler içinde işlemek yerine, arama işlemlerini arka plana yayan ve saniyede yalnızca 1 sorgu atan bir kuyruk (örn. Celery veya RabbitMQ delay) yapısı kurgulayın
.
Özetle: Hesabınız engellenmedi, sadece API'ye çok hızlı istek attığınız için dinamik ve uzun bir soğuma cezası aldınız. MAU şartlarından dolayı Extended Quota almak zor olacağından, kod tarafında katı bir rate-limiter uygulamalı ve arama (search) yükünü Spotify dışındaki platformlara (ISRC batch destekleyen Music/ListenBrainz veya Apple Music) kaydırmalısınız.
