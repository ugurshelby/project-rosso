# Yol Haritası: Apple Music API ile Metadata Zenginleştirme (ISRC Köprüsü)

## 1. Sistemin Amacı ve Temel Kısıtlar
* **Problem:** ytmusicapi, BPM veya genre gibi audio feature'ları döndürmemektedir; YouTube Music bu verileri dışa açmaz.
* **BPM Durumu:** BPM verisi hiçbir büyük platform tarafından API üzerinden sağlanmamaktadır. Açık kaynaklı araçlar ise streaming URL ile değil, ham ses dosyası ile çalışır.
* **Çözüm (ISRC Köprüsü):** Spotify'dan alınan ISRC kodları kullanılarak eksik olan `genre` verisi Apple Music Catalog API üzerinden tamamlanacaktır.
* **ytmusicapi'nin Rolü:** Bu mimaride ytmusicapi metadata zenginleştirme için değil, videoId üzerinden şarkı sözlerini (`get_lyrics()`) çekmek için kullanılacaktır.

## 2. Mimari Akış (Enrichment Pipeline)
`tracks` tablosunda halihazırda bulunan `genres TEXT[]` alanını doldurmak için arka planda çalışan bir pipeline kurulacaktır.

1. Şarkı veritabanına eklenir.
2. Eğer `genres` alanı `NULL` ise işlem başlar.
3. Apple Music Catalog API'de ISRC ile toplu (batch) arama yapılır.
4. Gelen sonuçtaki tür bilgisi veritabanına yazılır.

## 3. Teknik Uygulama Adımları

### A. ISRC ile Katalog Sorgusu Yapma
* Apple Music API ve MusicKit SDK, şarkıları (Songs) ve videoları doğrudan ISRC değeri ile aramayı destekler.
* **MusicKit SDK:** `MusicCatalogResourceRequest` kullanılarak katalog filtrelenir; `SongFilter` protokolünde ISRC geçerli bir filtredir.
* **REST API:** Endpoint yapısı şu şekildedir: `GET /v1/catalog/{storefront}/songs?filter[isrc]={ISRC1,ISRC2...}`.

### B. Genre Verisini İşleme
* Apple Music API'den dönen standart `Song` veya `Album` nesneleri, parçanın türlerini barındıran niteliklere (attributes) sahiptir.
* `genres` objesi ilişki ağaçlarından (relationships) çekilebileceği gibi, doğrudan nesnelerin içindeki `genreNames` niteliği üzerinden array olarak da (Örn: `["Pop", "Türkçe Pop"]`) alınabilir.

### C. Yetkilendirme (Auth) Katmanı
* Tür bilgisi halka açık Apple Music Kataloğu'ndan çekileceği için kullanıcının aktif bir aboneliğine veya Music User Token'a ihtiyacı yoktur.
* İşlem, sunucu tarafında üretilen Developer Token (JWT) ile yetkilendirilerek asenkron ve kullanıcıdan bağımsız yürütülür.

## 4. Kritik Geliştirme Kuralları (Edge Cases)
* **Storefront (Bölge) Zorunluluğu:** Katalog bölgesel olduğu için istekte mutlaka bir mağaza/ülke (örn. `tr` veya `us`) belirtilmelidir. Aranan ISRC o bölgede yoksa API boş yanıt döner.
* **Batch Sorgular ve Limit Optimizasyonu:** `429 Too Many Requests` hatasını minimize etmek için sorgular tek tek yapılmamalıdır. ISRC'ler virgülle ayrılarak toplu (batch) sorgular (`filter[isrc]=ISRC1,ISRC2...`) şeklinde gönderilmelidir. Bu özellik Apple Music API tarafından native olarak desteklenir.
* **Eksik ISRC Yakalama ve Equivalencies (Eşdeğerler):** Batch sorguda dönen kayıt sayısı, istenen ISRC sayısından az ise (örn. 50 sorguya 45 sonuç), eksik olan kayıtlar sistem tarafından anında tespit edilmelidir. Bu eksik şarkılar için API'nin "Equivalencies" özelliği kullanılarak global/diğer kataloglardaki en iyi eşleşen versiyonlar aranmalıdır (fallback).
* **Exponential Backoff:** Batching kullanılsa dahi büyük veritabanı işlemlerinde Rate Limit aşılarak `429` hatası alınabilir. Bu hata kalıcı değildir. Pipeline `429` aldığında çökmek yerine, exponential backoff (artan bekleme süreleri) uygulayarak işlemi duraklatmalı ve limit sıfırlandığında kaldığı yerden devam etmelidir.