# NotebookLM Soru Seti — Playlist Taşıma & Oluşturma

> **Amaç:** Spotify / YouTube Music / Apple Music resmî dokümanlarından, taşıma ve
> playlist oluşturma özelliğini **kesin çözmek** için gereken cevapları almak.
>
> **Kural:** Her soru, canlı ölçüme dayanan bir **karar** için sorulur. Merak
> sorusu yok. Cevabı bildiğim şeyi sormuyorum.
>
> **Ölçüm tarihi:** 2026-07-12 · Katalog: 11.691 şarkı

---

## 0. Bu soruları doğuran canlı ölçümler

Soru setini yazmadan önce veritabanını ölçtüm. Sorular bu tablodan çıktı:

| Ölçüm | Değer | Neden önemli |
|---|---|---|
| Toplam şarkı | 11.691 | — |
| **ISRC'si olan** | **292 (%2,5)** | ⚠ Eşleştirme kodumuzun **birincil yolu ISRC** — ama %97,5'te yok |
| `spotify_id`'si olan | 11.668 (%99,8) | ✅ Neredeyse her şarkının Spotify ID'si var |
| Genre kapsama | %76,1 | — |
| Genre'siz | 2.797 | 191 kalıcı başarısız + **2.606 "az track'li sanatçı" beklemede** |

**En kritik çelişki:** Kodumuz eşleştirmede önce ISRC arıyor
(`search?q=isrc:...`), bulamazsa isim+sanatçı **bulanık aramaya** düşüyor.
Ama ISRC'miz %2,5. Yani **pratikte taşımanın tamamı bulanık aramayla yapılıyor** —
en zayıf yolla. Oysa elimizde %99,8 oranında `spotify_id` var.

---

## BÖLÜM A — Kimlik & Eşleştirme (EN ÖNCELİKLİ)

Bunlar cevaplanmadan taşıma kalitesi tesadüfe kalır.

**A1.** Spotify Web API'de bir track'in **ISRC kodunu** öğrenmenin yolları
nelerdir? `GET /v1/tracks/{id}` yanıtındaki `external_ids.isrc` alanı
**Development Mode**'da da dönüyor mu, yoksa kısıtlı mı? Tekil track endpoint'i
için rate limit nedir?

> *Neden:* Elimizde 11.668 `spotify_id` var ama 292 ISRC. Eğer ID'den ISRC
> çekebiliyorsak, eşleştirme kalitemizi bir seferlik dolgu ile %2,5'ten %99'a
> çıkarabiliriz. Bu tek soru, taşımanın kaderini belirliyor.

**A2.** Spotify'da **batch** track endpoint'i (`GET /v1/tracks?ids=...`, 50'lik)
Development Mode'da 403 veriyor mu? Tekil endpoint (`/v1/tracks/{id}`) çalışıyor
mu? Development Mode'un **hangi** endpoint'leri kısıtladığına dair resmî liste var mı?

> *Neden:* Daha önce batch'in 403 verdiğini gözlemledik ama bunun resmî kaydını
> bulamadık. 11.668 track'i tek tek çekmek ile 234 batch isteği çok farklı şeyler.

**A3.** **YouTube Music / YouTube Data API**'de bir şarkının ISRC'sini veya
başka bir **evrensel kimliğini** almanın resmî bir yolu var mı? Yoksa YouTube
tarafında eşleştirme kaçınılmaz olarak metin araması mı?

> *Neden:* Spotify→YT Music taşımada hedef tarafta neye göre arayacağımızı belirler.

**A4.** Apple Music API'de `filter[isrc]` ile katalog araması resmî olarak
destekleniyor mu, ve **birden fazla** sonuç dönerse (aynı ISRC farklı
storefront/sürüm) hangisini seçmek doğrudur?

**A5.** Spotify **arama** endpoint'inde (`/v1/search`) eşleştirme doğruluğunu
artıran resmî sorgu operatörleri nelerdir (`track:`, `artist:`, `album:`,
`isrc:`, `year:`)? Bunlar birlikte kullanılabilir mi? Türkçe karakterler ve
"feat." gibi ekler için önerilen normalleştirme var mı?

> *Neden:* ISRC'siz %97,5 için elimizdeki tek yol bu. Bulanık aramayı en iyi
> haline getirmemiz gerekiyor.

---

## BÖLÜM B — Development Mode Kısıtı (2/5 kullanıcı dolu)

**B1.** Spotify Development Mode'da **25 kullanıcı** limiti mi **5** mi? 2026
itibarıyla geçerli resmî sayı nedir, ve bu limit **hangi** yeteneklere uygulanır
(sadece kullanıcı yetkilendirme mi, yoksa API çağrı hacmi de mi)?

**B2.** **Extended Quota Mode** başvurusunun 2026'daki resmî şartları nelerdir?
Reddedilme gerekçeleri listelenmiş mi? Bir "kişisel/hobi" proje için başvuru
kabul ediliyor mu, yoksa ticari kullanım mı şart?

> *Neden:* 5 kullanıcı limiti Rosso'yu bir üründen bir demoya indiriyor.
> Bu limitin gerçekten aşılıp aşılamayacağını bilmeliyiz. Uygulamaya karar
> vermeden önce cevabı lazım.

**B3.** Development Mode'da **playlist oluşturma** (`playlist-modify-private`)
ve **track ekleme** için özel bir kısıt var mı? Bir playlist'e tek istekte
kaç track eklenebilir (100 mü)? Toplam playlist boyutu limiti nedir (10.000 mi)?

**B4.** Development Mode'da rate limit **nasıl** hesaplanır (30 saniyelik
kayan pencere mi)? `429` alındığında `Retry-After` başlığı **her zaman** var mı?
Aşırı istek Development Mode'da uygulamanın **askıya alınmasına** yol açar mı?

---

## BÖLÜM C — Playlist Yazma (Taşımanın hedef tarafı)

**C1.** Spotify'da bir playlist oluşturup track eklerken; **eklenen track'lerin
sırası** garanti ediliyor mu? `POST /playlists/{id}/tracks` çağrılarını
paralel yaparsak sıra bozulur mu?

**C2.** Spotify playlist'e **kapak görseli** yüklemek (`PUT /playlists/{id}/images`)
için gereken scope ve görsel formatı/boyutu nedir (base64 JPEG, 256 KB)?
Development Mode'da çalışır mı?

> *Neden:* Taşınan playlist'e Rosso imzası koymak istiyoruz.

**C3.** **YouTube Data API**'de playlist oluşturma ve video ekleme **kota
maliyeti** nedir (`playlists.insert` = 50 birim, `playlistItems.insert` = 50
birim mi)? Günlük 10.000 birimlik varsayılan kota ile **kaç şarkı** taşınabilir?

> *Neden:* Bu sayı, YT Music'e taşımanın pratik olup olmadığını doğrudan belirler.
> 50 birim/şarkı ise günde ~200 şarkı demektir — bir playlist bile zor.

**C4.** YouTube Data API kota artırımı (quota increase) başvurusu nasıl yapılır,
şartları nelerdir? Onaylanma süresi tipik olarak ne kadar?

**C5.** Apple Music API ile kullanıcının kütüphanesinde playlist oluşturmak
(`POST /v1/me/library/playlists`) için gereken **MusicKit** yapılandırması nedir?
`music_user_token`'ın **gerçekten** süresi dolmuyor mu, yoksa yenilenmesi
gereken bir durum var mı?

> *Neden:* Kodumuz Apple için "token süresizdir, refresh yok" varsayıyor.
> Bu varsayım yanlışsa Apple taşıma sessizce ölür.

---

## BÖLÜM D — Token Yaşam Döngüsü (Bug 1'in kökü)

**D1.** Spotify `refresh_token` **kalıcı** mı, yoksa her yenilemede **yeni bir
refresh_token** mı döner? Yeni dönerse eskisi anında geçersiz mi olur?

> *Neden:* Az önce token şifreleme bug'ını düzelttik. Refresh döngüsünün resmî
> davranışını yanlış varsayıyorsak, bir sonraki sessiz ölüm buradan gelir.

**D2.** Spotify access token'ın ömrü kesin olarak 3600 saniye mi? Süresi dolmuş
token ile istek atınca dönen hata **kesin olarak** `401` mi, gövdesi ne olur?
Süresi dolmamış ama **iptal edilmiş** (kullanıcı erişimi kaldırdı) token da
aynı `401`'i mi verir — ikisini nasıl ayırt ederiz?

> *Neden:* "Token öldü, yenile" ile "kullanıcı bağlantıyı kesti, tekrar bağlanmalı"
> tamamen farklı iki durum. Kullanıcıya doğru mesajı vermek için ayırt etmeliyiz.

**D3.** Google/YouTube OAuth'ta refresh token hangi durumlarda **geçersiz olur**
(6 ay kullanılmama, şifre değişimi, "Testing" modunda 7 gün)? OAuth consent
screen'in **"Testing"** durumunda kalması refresh token'ı **7 günde** öldürüyor mu?

> *Neden:* `ytmusic_liked` cron'unda **error** gördük. Kök neden bu olabilir.
> Eğer 7 gün kuralı geçerliyse, uygulamayı "Production"a almadan YT Music
> kalıcı olarak çalışmaz — bu ürün-seviyesi bir karar.

---

## BÖLÜM E — Veri Zenginleştirme (Genre & Metadata)

**E1.** Spotify'ın **audio-features** endpoint'i (tempo, energy, valence) 2024'te
gerçekten kaldırıldı mı? Yerine geçen **resmî** bir alternatif var mı, yoksa
bu veri artık Spotify'dan **hiç** alınamıyor mu?

> *Neden:* Journey tasarımında "tempo/mood" vaatlerini bu yüzden çıkardık.
> Kesin cevabı belgeleyip kapatmak istiyorum — bir daha tartışmayalım.

**E2.** Spotify `GET /v1/artists/{id}` yanıtındaki `genres` alanı Development
Mode'da doluyor mu? Batch artist endpoint'i (`/v1/artists?ids=`) çalışıyor mu?

> *Neden:* 2.606 şarkı "az track'li sanatçı" diye genre bekliyor. Spotify'ın
> kendi artist genre'si bu 2.606'yı çözebilir mi?

**E3.** Spotify track yanıtındaki `preview_url` gerçekten kaldırıldı mı, yoksa
belirli koşullarda hâlâ dönüyor mu (market parametresi, Development Mode)?

**E4.** `duration_ms` alanı hangi endpoint'lerde döner? Bizde 11.679 track'te
**0** — bu bizim parser hatamız mı, yoksa kaynak veri (export ZIP) mi eksik?

> *Neden:* Bu, "bizim hatamız mı, kaynağın eksiği mi" sorusu. Cevaba göre ya
> parser'ı düzeltiriz ya da özellikten vazgeçeriz.

---

## BÖLÜM F — Yasal / ToS

**F1.** Spotify Developer ToS, bir kullanıcının playlist'ini **başka bir
platforma taşımayı** açıkça yasaklıyor mu? "Veri taşınabilirliği" (data
portability) istisnası var mı?

**F2.** Spotify'dan alınan veriyi **başka bir servisin verisiyle birlikte**
göstermek/analiz etmek ToS'a aykırı mı? (Rosso çok platformlu analiz yapıyor.)

**F3.** YouTube API ToS, YouTube verisini Spotify verisiyle birleştirmeye izin
veriyor mu?

> *Neden:* Rosso'nun tüm değer önerisi çok-platformlu birleştirme. Eğer bu
> yasaksa, ürünü baştan düşünmemiz gerekir. Geç öğrenmektense şimdi öğrenelim.

---

## Cevaplar gelince ne yapacağım

| Cevap | Yapılacak iş |
|---|---|
| **A1 = evet** (ID'den ISRC alınabiliyor) | 11.668 track için tek seferlik ISRC dolgusu → eşleştirme %2,5'ten ~%99'a. **En yüksek etki.** |
| **A2 = batch çalışıyor** | Dolgu 234 istekle biter (saatler değil dakikalar) |
| **B2 = Extended Quota mümkün** | Başvuru → 5 kullanıcı limiti kalkar → Rosso gerçek ürün olur |
| **C3 = 50 birim/şarkı** | YT Music taşıma günde ~200 şarkı ile sınırlı → kullanıcıya **dürüstçe** söyle, kuyruk kur |
| **D3 = 7 gün kuralı var** | OAuth "Production"a alınmalı — yoksa YT Music kalıcı çalışmaz |
| **E2 = artist genres var** | 2.606 bekleyen şarkı Spotify artist genre'si ile çözülür |
| **E4 = kaynak eksik** | `duration_ms` özelliğinden **vazgeç** (parser'ı boşuna kurcalama) |

---

## Not: Genre pipeline'ı sağlıklı (Efendim'in sorusu)

Ölçtüm — **evet, çalışıyor**:

- Yeni dinlenen şarkı **anında** DB'ye giriyor (11 Tem: 195 dinleme, 147 şarkı)
- `spotify_recently_played` cron'u 3 günde **76 kez success**
- Yeni şarkıların genre'si arka planda **çekiliyor**: 11 Tem'de 65 yeni şarkıdan
  **62'si** genre aldı (%95)
- Kalan 2.797'nin **2.606'sı** kasten bekliyor: sanatçının katalogda <5 şarkısı
  olduğu için isim-çakışması riski var (Mahmut Tuncer/Yıldız Tilbe koruması).
  Kontrol ettim — **hiçbiri yanlış takılmamış**, hepsi gerçekten küçük sanatçı.
- Ama bu bekleme bedava değil: bu 2.606 şarkı **13.874 kez dinlenmiş**,
  334'ü 10 kereden fazla. Yani gerçekten sevilen şarkılar türsüz duruyor.

**Soru E2 bunu çözebilir.**
