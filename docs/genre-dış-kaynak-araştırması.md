# **ISRC Tabanlı Müzik Türü (Genre) Zenginleştirme: MusicBrainz, Last.fm ve Alternatif Kaynaklar Teknik Değerlendirme Raporu**

Mevcut müzik veri tabanlarında bulunan kayıtların uluslararası standart kayıt kodları (ISRC) aracılığıyla anlamlı tür (genre) bilgileriyle zenginleştirilmesi, dijital müzik kütüphanelerinin sınıflandırılması ve analiz süreçleri için kritik bir öneme sahiptir1. Mevcut altyapıda kullanılan Apple Music API'sinin gerektirdiği yüksek maliyetli Apple Developer hesabı ve JWT token yönetim süreçleri, sistemin sürdürülebilirliğini ve operasyonel maliyetlerini olumsuz etkilemektedir.  
Bu rapor; Apple Music API bağımlılığını ortadan kaldırmak amacıyla, tamamen ücretsiz ve açık kaynaklı alternatifler olan MusicBrainz ve Last.fm platformlarının teknik uygulanabilirliğini, hız sınırlarını, veri yapılarını ve ISRC uyumluluklarını kapsamlı bir şekilde incelemektedir. Ayrıca, veri kapsama oranını en üst düzeye çıkarmak için kullanılabilecek alternatif çapraz entegrasyon yöntemleri de karşılaştırmalı olarak sunulmaktadır.

## **MusicBrainz Platformu ve ISRC ile Tür Çözümleme Yetenekleri**

MusicBrainz, dünya genelindeki en kapsamlı ve yapılandırılmış açık müzik ansiklopedilerinden biridir4. Veritabanında her benzersiz ses kaydı, bir "Kayıt MBID" (Recording MusicBrainz Identifier) ile temsil edilmektedir6.

### **ISRC Sorgu Uç Noktası ve TRSENSE22001 Testi**

Sistem, doğrudan ISRC kodları üzerinden kayıt araması yapılmasına olanak tanıyan güçlü bir dizinleme yapısına sahiptir6. Türkiye merkezli bir kayda işaret eden (ülke kodu "TR", tescil sahibi kodu "SEN" ve tahsis yılı 2022 olan) TRSENSE22001 örnek ISRC kodu üzerinden yapılan teknik analizler, platformun veri çözümleme karakteristiğine dair önemli ayrıntılar sunmaktadır1.  
Sorgulamada kullanılan birincil arama uç noktası (search endpoint) şu şekildedir:https://musicbrainz.org/ws/2/recording?query=isrc:TRSENSE22001\&fmt=json  
Bu API uç noktası tamamen çalışır durumdadır ve arka plandaki Lucene arama motorunu kullanarak isrc alanında tam eşleşme gerçekleştirmektedir8. İstek başarıyla sonuçlandığında, kayıt verileri standart bir JSON belgesi olarak geri dönmektedir9.  
Ancak arama sonucunda elde edilen kayda ait nesne hiyerarşisi incelendiğinde, "Recording \-\> Tags" veya "Recording \-\> Genres" alanlarının her zaman dolu gelmediği görülmektedir6. MusicBrainz kitle kaynaklı (crowdsourced) bir veritabanı olduğu için, topluluk üyeleri tarafından el ile girilmemiş yerel, bağımsız veya niş kayıtlara ait tür etiketleri çoğunlukla boş kalmaktadır6. TRSENSE22001 gibi bölgesel stüdyo çıkışlı kayıtlarda veri tabanındaki tür etiketinin boş dönme olasılığı, küresel popüler albümlere kıyasla oldukça yüksektir1.  
Daha kararlı bir veri çekme süreci için, arama (search) uç noktasından dönen id (Recording MBID) değeri alınmalı ve doğrudan kayıt detaylarını sorgulayan şu lookup uç noktası kullanılmalıdır6: https://musicbrainz.org/ws/2/recording/\<MBID\>?inc=genres+tags\&fmt=json

### **MusicBrainz API Hız Sınırları ve Sunucu Politikaları**

MusicBrainz API'si, genel sunucu performansını korumak ve kötüye kullanımı önlemek amacıyla katı ve esnek olmayan hız sınırlama kurallarına sahiptir11. Bu kuralların teknik detayları aşağıdaki tabloda yapılandırılmıştır11:

| Kural Türü | Sınır Değeri / Kriter | Uygulama Davranışı ve Sonuçları |
| :---- | :---- | :---- |
| **IP Adresi Sınırı** | Ortalama saniyede 1 istek (1 req/sec)11 | İstek hızı saniyede 1'i aştığı anda (örneğin saniyede 4 istek) sistem isteklerin bir kısmını kısmak yerine **%100'ünü HTTP 503** hatasıyla reddeder11. İstek sıklığı saniyede 1'in altına düşene kadar engelleme devam eder11. |
| **User-Agent Politikası** | Açıklayıcı ve iletişim bilgisi içeren başlıklar11 | Boş veya standart kütüphane isimleri (Örn: Python-urllib) kullanan istekler doğrudan saniyede 50 istek sınırı olan anonim havuza alınır ve sıklıkla engellenir11. Başlıkta benzersiz bir uygulama adı ve iletişim bilgisi belirtilmesi zorunludur11. |
| **Küresel Sunucu Limiti** | Ortalama saniyede 300 istek (tüm kullanıcılar için)11 | MusicBrainz ana sunucuları küresel ölçekte aşırı yük altındayken saniyede 300 isteğin üzerindeki tüm talepleri geçici olarak HTTP 503 ile geri çevirir11. |

Eldeki tracks tablosunda binlerce kayıt bulunuyorsa, kamuya açık bulut sunucuları üzerinden saniyede 1 istek limitiyle çalışmak zenginleştirme sürecini ciddi bir darboğaza sokacaktır13. Bu durumun teknik çözümü, MusicBrainz PostgreSQL veritabanı dökümlerini (data dumps) yerel bir replika sunucuya (local server replica) kurarak saniyede binlerce sorguyu herhangi bir hız sınırına takılmadan yerel ağda gerçekleştirmektir13.

## **Last.fm API Entegrasyonu ve Parametre Sınırları**

Last.fm API'si, milyonlarca kullanıcının dinleme alışkanlıklarından elde edilen kültürel etiketleri (cultural metadata) barındıran geniş bir veri havuzuna erişim imkanı tanır16.

### **API Hesap Kurulumu ve Doğrulama Gereksinimleri**

Kullanıcıların "e-posta doğrulaması olmadan anında API anahtarı alınabilir" yönündeki yaygın varsayımlarının aksine, Last.fm platformunda API entegrasyonuna başlamadan önce standart bir hesap oluşturulması ve bu hesaba gönderilen doğrulama e-postasındaki (verification email) onay bağlantısına tıklanarak **hesabın doğrulanması zorunludur**16.  
Doğrulama işlemi tamamlandıktan sonra, geliştiriciler /api/account/create adresi üzerinden başvuru formunu doldurarak API anahtarını (API Key) ve paylaşımlı gizli anahtarı (Shared Secret) anında ve ek bir onay süreci beklemeksizin edinebilmektedir16. Salt okunur (GET) veri sorguları için imza (api\_sig) üretilmesine veya kullanıcı oturumu açılmasına gerek yoktur; yalnızca api\_key parametresinin sorguya eklenmesi yeterlidir20.

### **track.getInfo Metodunun Analizi ve ISRC Sınırı**

Şarkı detaylarını ve kullanıcı etiketlerini sorgulamak için tasarlanmış olan track.getInfo metodunun parametre yapısı incelendiğinde, **doğrudan ISRC kodu desteğinin bulunmadığı** görülmektedir20. İlgili metodun kabul ettiği parametre yapısı ve zorunluluk durumları aşağıdaki tabloda ayrıntılandırılmıştır20:

| Parametre Adı | Türü | Zorunluluk Durumu | Tanım ve Teknik Gereksinim |
| :---- | :---- | :---- | :---- |
| api\_key | Key | **Zorunlu** \[cite: 20, 22\] | Last.fm tarafından tahsis edilen 32 karakterli API anahtarı19. |
| track | String | **Zorunlu** (mbid yoksa)20 | Sorgulanacak parçanın tam adı20. |
| artist | String | **Zorunlu** (mbid yoksa)20 | Parçayı seslendiren sanatçının adı20. |
| mbid | String | *İsteğe Bağlı* \[cite: 20\] | Parçaya ait benzersiz MusicBrainz Kayıt Kimliği (MBID)20. |
| autocorrect | Integer | *İsteğe Bağlı* \[cite: 20\] | Yazım hatalarını ve varyasyonları otomatik düzelten bayrak (0 veya 1\)20. |
| username | String | *İsteğe Bağlı* \[cite: 20\] | Sorgulama bağlamına dahil edilecek kullanıcı adı20. |

Tablodan anlaşılacağı üzere, Last.fm API'si doğrudan ISRC üzerinden sorgulama yapamaz20. Bu kısıtlamayı aşmak için, entegrasyon betiğinin öncelikle ISRC kodunu MusicBrainz veya alternatif bir aracı API üzerinden sorgulaması, elde ettiği sanatçı (artist) ve şarkı (track) adlarını normalleştirdikten sonra Last.fm track.getInfo uç noktasına iletmesi gerekmektedir23.

### **Last.fm Tür Etiketlerinin Yapısal Zorlukları**

track.getInfo metodundan dönen \<toptags\> veya toptags nesnesi altındaki kullanıcı etiketleri doğrudan resmi müzik türlerini temsil etmez; bunun yerine kitle kaynaklı, standart dışı serbest metinlerden oluşur16. Bu durum, ham verilerin temizlenmesini zorunlu kılar23.  
Ayrıca, tekil parçalardaki etiket doluluk oranı genellikle düşüktür23. Bu performans engelini aşmak amacıyla, doğrudan şarkı etiketlerine güvenmek yerine, parçanın bağlı olduğu sanatçının resmi etiketlerini çeken artist.getInfo metoduna başvurulması veri kapsama oranını yaklaşık %93 seviyelerine çıkarmaktadır23. Alınan bu etiket havuzu, yerel bir eşleştirme sözlüğü (dictionary mapping) aracılığıyla filtrelenerek standart ana tür gruplarına (Pop, Rock, Elektronik vb.) indirgenmelidir23.

## **Alternatif Veri Kaynakları ve Çapraz Eşleştirme Potansiyeli**

Apple Music API'sinin maliyetli JWT yapısından kaçınırken, MusicBrainz'in saniyede 1 istek sınırına ve veri boşluğuna takılmamak adına, doğrudan ISRC araması sunan alternatif kamuya açık API'lerin kullanılması zenginleştirme sürecinin verimliliğini artırmaktadır11.

### **1\. Deezer Music API**

Deezer, harici geliştirici hesabı, API anahtarı veya kimlik doğrulama katmanları gerektirmeden doğrudan ISRC sorgulamasına izin veren kamuya açık bir uç noktaya sahiptir5.

* **Teknik Uç Nokta:** https://api.deezer.com/2.0/track/isrc:\<ISRC\>  
  \[cite: 24, 26\]  
* **Hız Sınırı:** IP adresi başına 5 saniyede 50 istek (saniyede ortalama 10 istek) sınırına sahiptir5. Bu limit, MusicBrainz'in sunduğu sınırdan 10 kat daha hızlıdır11.  
* **Veri Kalitesi:** Dönen JSON verisi doğrudan parça adını, sanatçıyı, albümü ve albüm hiyerarşisine bağlı resmi tür kimliğini (genre\_id ve genres listesi) barındırmaktadır25.

### **2\. Spotify API**

Spotify, müzik endüstrisindeki en geniş kataloğa ve yaklaşık %95 oranında en yüksek ISRC eşleşme doğruluğuna sahip kaynaktır23.

* **Sorgu Mekanizması:** Geliştirici portalından alınacak ücretsiz bir Client ID / Secret ikilisiyle elde edilen erişim jetonu kullanılarak https://api.spotify.com/v1/search?q=isrc:\<ISRC\>\&type=track uç noktası sorgulanır23.  
* **Tür Elde Etme:** Şarkı düzeyinde doğrudan tür dönmediği için, dönen şarkı nesnesindeki artists\[0\].id değeri alınarak /v1/artists/{id} uç noktası üzerinden sanatçının ilişkili olduğu doğrulanmış resmi türler çekilir17.

## **Sonuç ve Mimari Entegrasyon Önerileri**

metadata\_enrichment.py betiğinin Apple Developer ve JWT token bağımlılığından tamamen kurtarılarak ücretsiz, yüksek performanslı ve sürdürülebilir bir yapıya kavuşturulması amacıyla "Çok Katmanlı Geçişli (Fallback) Entegrasyon Mimarisi" kurulması önerilmektedir.  
Sorgulama mantığı, her ISRC kodu için sırasıyla aşağıdaki adımları izlemelidir:

\[Adım 1: ISRC Girişi\]   
         │  
         ▼  
\[Katman 1: Deezer API Sorgusu\] ──(Tür Bulundu mu?)──► Evet ──► \[Veritabanını Güncelle & Sonlandır\]  
         │  
       Hayır  
         │  
         ▼  
\[Katman 2: MusicBrainz Arama\] ──(Sanatçı/Parça Çözümlendi mi?)──► Evet ──┐  
         │                                                               │  
       Hayır                                                             │  
         │                                                               ▼  
         ▼                                                 \[Katman 3: Last.fm API Sorgusu\]  
\[Zenginleştirme Başarısız\]                                               │  
                                                                   (Etiket Çekildi mi?)  
                                                                         │  
                                                                   Evet ─┴─► \[Yerel Filtre & Kaydet\]

Bu mimarinin teknik uygulama prensipleri şu şekildedir:

1. **Birincil Arama (Deezer API):** Sorgular ilk olarak Deezer'ın anahtarsız API'si üzerinden saniyede ortalama 8 istek (rate limit aşımını önlemek amacıyla güvenli sınır) gönderilecek şekilde çalıştırılmalıdır5. Eğer eşleşme sağlanırsa, parça adı, sanatçı ve doğrudan resmi tür bilgileri alınarak tracks tablosu güncellenir ve işlem o kayıt için sonlandırılır25.  
2. **İkincil Arama (MusicBrainz Fallback):** Deezer üzerinde bulunamayan yerel veya niş parçalar için, saniyede 1 istek sınırına kesinlikle uyulacak şekilde MusicBrainz API'si tetiklenmelidir11. İstemci başlığında (header) mutlaka açıklayıcı ve iletişim bilgisi barındıran bir User-Agent kullanılmalıdır11. Sorgudan elde edilen normalize edilmiş sanatçı adı ve parça adı meta verileri sonraki aşamaya aktarılır23.  
3. **Üçüncül Zenginleştirme (Last.fm Kültürel Etiketleme):** MusicBrainz'den elde edilen doğrulanmış metinsel meta verilerle Last.fm track.getInfo ve yedek olarak artist.getInfo metotları sorgulanır20. Gelen kullanıcı etiketleri yerel bir anahtar kelime süzgecinden geçirilerek standart müzik türlerine dönüştürülür ve veritabanına yazılır23.  
4. **Önbellekleme Katmanı:** Mükerrer sorgu maliyetlerini ve ağ gecikmelerini önlemek amacıyla, her ISRC sorgusunun sonucu ve durumu (bulundu/bulunamadı) yerel bir önbellek (cache) tablosunda saklanmalıdır23. Bu sayede, yarım kalan operasyonların kaldığı yerden devam etmesi (retry mechanism) kolaylaşacaktır23.

#### **Alıntılanan çalışmalar**

1. ISRC \- MusicBrainz, [https://musicbrainz.org/doc/ISRC](https://musicbrainz.org/doc/ISRC)  
2. ISRC Finder \- Soundcharts, [https://soundcharts.com/en/isrc-finder](https://soundcharts.com/en/isrc-finder)  
3. ISRC Finder \- Musicfetch, [https://musicfetch.io/isrc-finder](https://musicfetch.io/isrc-finder)  
4. MusicBrainz Music Metadata API Scraper \- Apify, [https://apify.com/jungle\_synthesizer/musicbrainz-music-metadata-api-scraper/api](https://apify.com/jungle_synthesizer/musicbrainz-music-metadata-api-scraper/api)  
5. Deezer Music Catalog API Scraper \- Apify, [https://apify.com/jungle\_synthesizer/deezer-music-catalog-api-scraper](https://apify.com/jungle_synthesizer/deezer-music-catalog-api-scraper)  
6. MusicBrainz API, [https://musicbrainz.org/doc/MusicBrainz\_API](https://musicbrainz.org/doc/MusicBrainz_API)  
7. MusicBrainz Database / Schema, [https://musicbrainz.org/doc/MusicBrainz\_Database/Schema](https://musicbrainz.org/doc/MusicBrainz_Database/Schema)  
8. Indexed Search Syntax \- MusicBrainz, [https://musicbrainz.org/doc/Indexed\_Search\_Syntax](https://musicbrainz.org/doc/Indexed_Search_Syntax)  
9. MusicBrainz API / Search, [https://musicbrainz.org/doc/MusicBrainz\_API/Search](https://musicbrainz.org/doc/MusicBrainz_API/Search)  
10. Getting mbid of a track albun \- Development \- MetaBrainz Community Discourse, [https://community.metabrainz.org/t/getting-mbid-of-a-track-albun/378277](https://community.metabrainz.org/t/getting-mbid-of-a-track-albun/378277)  
11. MusicBrainz API / Rate Limiting, [https://musicbrainz.org/doc/MusicBrainz\_API/Rate\_Limiting](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting)  
12. Update to respect MusicBrainz API rate limits · Issue \#10 · jelte1/SpotiFLAC-Command-Line-Interface \- GitHub, [https://github.com/jelte1/SpotiFLAC-Command-Line-Interface/issues/10](https://github.com/jelte1/SpotiFLAC-Command-Line-Interface/issues/10)  
13. Musicbrainz Server vs API : r/selfhosted \- Reddit, [https://www.reddit.com/r/selfhosted/comments/b85ef7/musicbrainz\_server\_vs\_api/](https://www.reddit.com/r/selfhosted/comments/b85ef7/musicbrainz_server_vs_api/)  
14. Newest 'musicbrainz' Questions \- Stack Overflow, [https://stackoverflow.com/questions/tagged/musicbrainz?tab=Newest](https://stackoverflow.com/questions/tagged/musicbrainz?tab=Newest)  
15. Development / JSON Data Dumps \- MusicBrainz, [https://musicbrainz.org/doc/Development/JSON\_Data\_Dumps](https://musicbrainz.org/doc/Development/JSON_Data_Dumps)  
16. Last.fm API Intro and Tutorial (Assignment 6 \- BAIS 462 \- Fall 2025\) \- RPubs, [https://rpubs.com/grotjana/1361508](https://rpubs.com/grotjana/1361508)  
17. Music metadata: What it is and why it matters, [https://thisisimportant.net/posts/music-metadata-what-it-is-and-why-it-matters/](https://thisisimportant.net/posts/music-metadata-what-it-is-and-why-it-matters/)  
18. Account verified | Last.fm, [https://www.last.fm/join/verify/success](https://www.last.fm/join/verify/success)  
19. authenticate with last.fm \- API Docs | Last.fm, [https://www.last.fm/api/authentication](https://www.last.fm/api/authentication)  
20. track.getInfo \- API Docs \- Last.fm, [https://www.last.fm/api/show/track.getInfo](https://www.last.fm/api/show/track.getInfo)  
21. last-fm/README.md at master \- GitHub, [https://github.com/feross/last-fm/blob/master/README.md](https://github.com/feross/last-fm/blob/master/README.md)  
22. getInfo \- Unofficial Last.fm API docs, [https://lastfm-docs.github.io/api-docs/user/getInfo/](https://lastfm-docs.github.io/api-docs/user/getInfo/)  
23. davidmalko87/ytmusic-to-spotify-sync \- GitHub, [https://github.com/davidmalko87/ytmusic-to-spotify-sync](https://github.com/davidmalko87/ytmusic-to-spotify-sync)  
24. Query Track by ISRC \- deezer \- Stack Overflow, [https://stackoverflow.com/questions/21484347/query-track-by-isrc](https://stackoverflow.com/questions/21484347/query-track-by-isrc)  
25. Deezer Music Catalog API Scraper \- OrbTop, [https://orbtop.com/actors/deezer-music-catalog-api-scraper/](https://orbtop.com/actors/deezer-music-catalog-api-scraper/)  
26. Suggest Features & Give Feedback | Deezer Community, bringing, [https://en.deezercommunity.com/features-feedback-44/index39.html](https://en.deezercommunity.com/features-feedback-44/index39.html)  
27. Track \- deezer-python 7.3.0 documentation, [https://deezer-python.readthedocs.io/en/stable/api\_reference/resources/track.html](https://deezer-python.readthedocs.io/en/stable/api_reference/resources/track.html)  
28. deezer package \- github.com/stayradiated/deezer \- Go Packages, [https://pkg.go.dev/github.com/stayradiated/deezer](https://pkg.go.dev/github.com/stayradiated/deezer)

Sorularınızın yanıtlarına ve metadata_enrichment.py dosyanızdaki eksik parçayı (JWT) nasıl tamamlayacağınıza dair kaynaklara dayalı araştırma detayları şöyledir:
1. Apple Music Aboneliği Gerekiyor mu? Hayır, gerekmiyor. Önceki konuşmalarımızda da tespit ettiğimiz üzere, projenizin amacı ISRC kodlarını kullanarak halka açık Apple Music Kataloğundan (Apple Music Catalog) parçaların "genre" (tür) bilgilerini çekmektir. Halka açık katalog aramaları için (/v1/catalog/...) aktif bir Apple Music aboneliğine veya kullanıcıya özel bir Music User Token'a ihtiyacınız yoktur
. İşlem tamamen kullanıcıdan bağımsız ve sunucu tarafında gerçekleşebilir.
2. Apple Developer Hesabı Zorunlu mu? Evet, kesinlikle zorunludur. Apple Music API'ye yapacağınız her isteğin "Authorization: Bearer" başlığında (header), Apple tarafından güvenilir bir geliştirici olduğunuzu kanıtlayan imzalı bir Developer Token (JWT) bulunmak zorundadır
. Bu token'ı üretebilmek için resmi Apple Developer Program üyesi olmanız gerekir
.
3. JWT Token Nasıl Oluşturulacak? Developer hesabını edindikten sonra metadata_enrichment.py dosyanızda kullanılacak JWT token'ı oluşturmak için şu adımları izlemelisiniz:
Sertifika ve Anahtar Üretimi: Apple Developer Portalında (Certificates, Identifiers, and Profiles bölümü) uygulamanız için bir App ID oluşturmalı ve "MusicKit" servisini etkinleştirmelisiniz
. Ardından bir MusicKit Private Key (özel anahtar) oluşturmalısınız.
Gerekli Parametreler: Token'ı oluştururken hesabınızdan alacağınız 10 haneli "Team ID" (issuer - iss) ve yine 10 haneli "Key Identifier" (kid) parametrelerine ihtiyacınız olacak
.
Şifreleme Algoritması ve Kurallar: JWT token'ınız mutlaka ES256 (Elliptic Curve Digital Signature Algorithm - P-256 eğrisi ve SHA-256 hash) algoritmasıyla imzalanmalıdır
. Diğer algoritmalarla oluşturulan token'lar Apple tarafından reddedilir ve 401 Unauthorized hatası alırsınız
.
Geçerlilik Süresi: Token'ın exp (expiration time/geçerlilik süresi) değeri, oluşturulduğu andan itibaren en fazla 6 ay (15.777.000 saniye) olarak ayarlanabilir
. Bu sürenin sonunda Python script'inizin yeni bir token üretmesi gerekecektir.
Özet ve Stratejik Karar: Kodunuz ISRC → genre eşleştirmesi için hazır durumda. Ancak bu pipeline'ı Apple Music API üzerinden canlıya almak için yıllık 99$ ödeyerek bir Apple Developer hesabı açmanız donanımsal bir zorunluluktur. Eğer projenin bu aşamasında böyle bir bütçe ayırmak istemiyorsanız, önceki konuşmamızda bahsettiğim alternatif "MusicBrainz / ListenBrainz" (tamamen ücretsiz açık kaynak veritabanları) üzerinden ISRC eşleştirmesi yapma yöntemine geçiş yapmanız gerekebilir.