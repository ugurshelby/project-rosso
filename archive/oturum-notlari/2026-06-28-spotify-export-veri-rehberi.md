# Spotify Export — Veri Rehberi

> **Bu dosya ne için?**
> Sabah bu dosyayı okuyarak iki yeni klasörün içinde tam olarak ne olduğunu anlayacaksın.
> Her dosya için dürüst bir değerlendirme var: içerik, boyut, hassasiyet seviyesi, proje değeri.
> Fikir üretmek için değil — **yanılgısız bir harita** için yazıldı.

---

## Genel Tablo

```
docs/platform-dev-docs/spotify zip/
├── Spotify Account Data/          ← 20 dosya, temiz yapılı, insan okunabilir
└── Spotify Technical Log Information/   ← 213 dosya, ham log verisi, ağır
```

**Kritik bağlam:** Tüm teknik log dosyaları Unix timestamp (ms) + UTC timestamp formatında,
cihaz bilgisiyle (Xiaomi 22101316G / Android 12) birlikte geliyor. Spotify'ın kendi telemetri
sistemi bu verileri toplamış — kullanıcıya geri export'ta sunmuş. Formatlar homojen değil,
her dosya farklı bir olayı temsil ediyor.

---

## 🟡 Hassasiyet Seviyeleri


| Seviye      | Anlam                                                                             |
| ----------- | --------------------------------------------------------------------------------- |
| 🔴 KİŞİSEL  | E-posta, doğum tarihi, cihaz ID, Google Advertising ID gibi kimlik tanımlayıcılar |
| 🟠 GİZLİLİK | Davranış verisi — kim olduğunu değil ne yaptığını gösteriyor                      |
| 🟡 NÖTR     | Sistem/teknik log, kişiye özgü değil                                              |
| 🟢 AÇIK     | Müzik içerik verileri, tamamen işlenebilir                                        |


---

## Bölüm 1 — Spotify Account Data

### `Inferences.json` — 9.6 KB

- **İçerik:** Spotify'ın reklam sisteminin sana atadığı **233 etiket** (19 müzik `Interest|Music|*`, 37 diğer ilgi, 53 üçüncü taraf `3P_Custom_*`, 124 diğer). Pop, Trap, Emo, Rock, Indie, Soul, Blues, Jazz, Folk, Classical, R&B, Hip-Hop, Metal, EDM, Folk dahil müzik kategorileri. Ayrıca: öğrenci, seyahat, spor, yoga, meditat etme, araba kullanıcısı, kablosuz kulaklık kullanıcısı, Android bağımlısı gibi davranış etiketleri. Üçüncü taraf veri paketleri de var (Capital One, Sonos, Formula 1 meraklısı).
- **Hassasiyet:** 🟠 — reklam hedefleme verisi, kişiye özel ama kimlik değil
- **Proje değeri:** ★★★ — **Bu altın bir veri.** Spotify'ın kullanıcı hakkında ne düşündüğünü gösteriyor. "Rosso ne biliyor, Spotify ne biliyor" karşılaştırması yapılabilir. Örneğin Spotify "Indie" etiketi atmış — Rosso aynı çıkarımı yapıyor mu? Bu çelişki veya örtüşme çok ilginç bir analiz fırsatı.

---

### `YourLibrary.json` — 398.2 KB

- **İçerik:** Beğenilen şarkılar (artist + album + track + URI), kaydedilen albümler, takip edilen sanatçılar, kaydedilen podcast'ler. Gerçek isimler var (Ezhel, Sera Savaş, Şam, Tame Impala, Arctic Monkeys vb.)
- **Hassasiyet:** 🟢 — müzik içeriği
- **Proje değeri:** ★★★ — **Çok değerli.** "Beğenilen ama hiç dinlenmemiş şarkılar", "streaming history'de olmayan ama kütüphanede olan şarkılar" gibi fark analizleri mümkün. URI'lar mevcut olduğu için Spotify API ile zenginleştirilebilir.

---

### `Playlist1.json` — 1383.1 KB

- **İçerik:** Tüm çalma listeleri — isim, açıklama, oluşturma tarihi, son değiştirilme tarihi, şarkılar (artist + album + track + addedDate + URI). Hem kendi listelerin hem de kaydettiğin başkalarının listeleri dahil olabilir.
- **Hassasiyet:** 🟢 — içerik verisi
- **Proje değeri:** ★★★ — **En değerli Account Data dosyası.** Şu an Rosso'da playlist analizi var (`/playlists` sayfası) ama bu dosya çok daha zengin: her şarkının eklenme tarihi mevcut = zaman damgalı müzik yolculuğu. "Bu playlist ne zaman aktif oluşturuldu, hangi şarkı en çok hangi listeye eklendi" gibi analizler.

---

### `Wrapped2025.json` — 14.3 KB

- **İçerik:** Spotify'ın 2025 yılsonu özeti. Top 5 sanatçı URI (gerçek URI'lar), 719 benzersiz sanatçı (`topArtists.numUniqueArtists`), 1256 benzersiz parça, 233 farklı tür (`topGenres.totalNumGenres`), toplam 1.47 milyar ms dinleme (≈24,490 dakika / ~408 saat), 301 günlük dinleme (`party.totalNumListeningDays`), top albümler (8 tam albüm tamamlandı), top genre URI'lar, kulüp bilgisi (SOFT_HEARTS_CLUB, CURATOR rolü, `clubs.percentInClub: 0.33%`), dinleme yaşı (41 yıl — 2000'ler müziği ağırlıklı), ruh hali dağılımı (`party.percentLoveTracks: %25.7`, `party.percentPartyTracks: %32.7`, `party.percentSadTracks: %18`, `party.percentAngryTracks: %11`), aylık sanatçı sıralaması **Ocak–Kasım 2025 (11 ay, Aralık dahil değil)**, `party.streakNumListeningDays: 122`, `party.numArtistsDiscovered: 114`, `topFanLeaderboard`: Türkiye'de 37.008. sıradaki hayran konumu
- **Hassasiyet:** 🟢 — yıl özeti, URI'lar anonim
- **Proje değeri:** ★★★ — **Rosso'nun streaming history'sinden çıkaramadığı hazır hesaplanmış veriler burada.** Spotify'ın kendi "dinleme yaşı" (listening age: 41) konsepti ilginç — kullanıcının 2000'ler müziğini ağırlıklı dinlediğini söylüyor. Ruh hali dağılımı (%32.7 party, %18 sad) Rosso'da şu an yok. Bu veriyi "Spotify ne diyor vs. Rosso ne hesaplıyor" karşılaştırması için kullanmak mükemmel olur. `topArtistRace` aylık sıralama değişimini gösteriyor — Rosso'da bu yok.

---

### `YourSoundCapsule.json` — 16.1 KB

- **İçerik:** Son **5 haftanın** kapsülleri (5 haftalık kayıt — 5 ay değil). Her hafta için: `{date, streamCount, secondsPlayed, topTracks:[{name,streamCount,secondsPlayed}], topArtists, topGenres}`. Ayrıca `highlights` bölümü (29 kayıt, 8 tip): "YOU_STAND_OUT" (Türkiye ortalamasının ne kadar üstünde dinliyorsun), "FANS_LIKE_YOU" (hangi pozisyonda), "FIRST_TO_DISCOVER" (TR'de ilk keşfedenler arasında), "STREAKS" (kaç gün üst üste), "ON_REPEAT", "UNLIKE_COMBINATION" (sürpriz kombinasyonlar), **"PROPORTION_LISTENING_ENTITY"** (bir sanatçının dinlemendeki oranı), **"MILESTONE"** (dinleme dönüm noktaları)
- **Hassasiyet:** 🟢 — davranış/içerik verisi, kişisel değil
- **Proje değeri:** ★★★ — **Çok özgün bir veri seti.** Rosso'nun streaming history'si şarkı bazında — bu ise haftalık özetler + social insights. "Türkiye ortalamasıyla karşılaştırma" özelliği Rosso'da şu an hiç yok. `FIRST_TO_DISCOVER` özellikle güçlü: "Tr'de ilk keşfedenler arasındasın" diyebilmek müzik kimliği için çok değerli.

---

### `StreamingHistory_music_0/1/2.json` — toplam ~2.9 MB

- **İçerik:** Zaten bilinen streaming history — bu dosyaları daha önce işledin. Şarkı adı, sanatçı, ne zaman dinlendiği, kaç ms, skip edildi mi.
- **Proje değeri:** ✓ — zaten Rosso'da kullanılıyor.

### `Read_Me_First.pdf`

- Spotify'ın veri açıklama kılavuzu. Teknik değil, yasal/tanımlayıcı.

---

## Bölüm 2 — Spotify Technical Log Information

> **Önemli uyarı:** Bu klasörde 213 dosya var, toplam boyutu yüzlerce MB. Büyük çoğunluğu
> Spotify'ın kendi sistem log'ları — playback engine, network, cache, Bluetooth. Rosso için
> doğrudan değerleri düşük. Ama içlerinde gerçekten değerli birkaç tane var.

### Genel format

Neredeyse tüm dosyalar şu şemayı paylaşıyor:

```json
{
  "context_time": 1782070694529,          // Unix timestamp ms
  "context_device_manufacturer": "Xiaomi",
  "context_device_model": "22101316G",
  "context_device_type": "mobile",
  "context_os_name": "android",
  "context_os_version": "12",
  "context_application_version": "9.1.44.2120",
  "context_conn_country": "TR",
  "message_*": "..."                      // dosyaya özgü alanlar
}
```

---

### 🌟 Değerli Dosyalar

#### `DaylistGenerated.json` — 1187.6 KB

- **İçerik:** Spotify'ın her gün için oluşturduğu "daylist" çalma listelerinin tam içeriği. Her kaydın başlığı var: `"angst rock-ish thursday morning"`, `"chill indie sunday evening"` gibi. Zaman damgası + playlist title + playlist description + track URI listesi.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★★ — **Eşsiz bir veri.** Spotify kullanıcının o gün/o saat ruh haline göre ne oluşturduğunu gösteriyor. Playlist başlıkları doğal dil etiketleri — "thursday morning rock-ish", "sunday evening chill". Bu etiketler zaman + ruh hali + tür kombinasyonu. Şu an Rosso'da benzer bir şey yok. "Spotify seni nasıl tanımlıyor?" sorusunun en net cevabı burada.

#### `ShuffleSequenceEvent.json` + `_1` + `_2` — toplam ~36.8 MB

- **İçerik:** Her shuffle sırasında oluşturulan parça sırasının tam listesi. Hangi playlistten shuffle yapıldığı, sıra, cihaz bilgisi.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★☆ — Shuffle davranışı analizi yapılabilir: ne zaman shuffle açıyor, hangi listelerde. Ama çok büyük boyut + işlem karmaşıklığı için şimdi değil.

#### `OnRepeatContents.json` — 86 KB

- **İçerik:** "On Repeat" Spotify mix'inin içeriği — o dönemde çok dinlenen şarkıların listesi (URI). Zaman damgası var.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★☆ — Rosso'nun streaming history'siyle çapraz kontrol yapılabilir. "Spotify'ın On Repeat listesi ile en çok dinlediğim şarkılar örtüşüyor mu?" sorusu ilginç.

#### `AddedToPlaylist.json` — 530.7 KB

#### `AddToPlaylist.json` — 120.4 KB

- **İçerik:** Her playlist ekleme eylemi. `AddedToPlaylist.json` (1.801 kayıt): `{message_playlist_uri, message_item_uri, message_item_uri_kind, message_client_platform, timestamp_utc}` — platform değeri `"None"` string veya platform adı. `AddToPlaylist.json` (166 kayıt): farklı format, `{message_item_uris (liste), message_playlist_uri, message_new_playlist}` — parser'da ayrı ele alınmalı.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★★ — `Playlist1.json` (Account Data) ile birleştirince çok güçlü: sadece listedeki şarkılar değil, ekleme zamanlaması ve davranışı da görünür. "Bu şarkıyı ne zaman hangi platformdan ekledim?" sorusu cevaplanır.

#### `AddedToCollection.json` + `RemovedFromCollection.json`

- **İçerik:** Parça beğenme (like) ve beğeni geri çekme event'leri. Her kayıt: `message_set` ("collection" veya "ylpin"), `message_item_uri` (track/playlist URI), timestamp. `AddedToCollection` = kalbe tıklandı, `RemovedFromCollection` = kalp geri alındı.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★★ — **Kronolojik beğeni geçmişi sayesinde tüm "Liked Songs" listesi çıkarılabilir.** `AddedToCollection` - `RemovedFromCollection` = net aktif beğeniler. Kullanım senaryoları:
  - **Playlists sayfasında "Liked Songs" listesi:** Export'tan tüm aktif beğeniler çıkar, Spotify API ile günlük güncelleme yapılır → kullanıcı her an güncel liked songs listesini Rosso üzerinden görür.
  - **YT Music / diğer platform geçişi:** Kullanıcı müzik platformunu değiştirmek istediğinde beğenilen şarkıları başka platforma taşıyabilir. Bunun için kronoloijk geçmişin önemi yok, güncel liste yeterli.
  - **Dinleme öncelik skoru:** Beğenilen şarkılar `liked_weight = 0.3×` ile ağırlıklandırılabilir. Beğenilip dinlenmemiş şarkılar → öneri sistemi için güçlü sinyal ("Bunu beğenmiştin ama hiç dinlemedin").
  - **Taste evrimi analizi:** "Beğendim ama sonra vazgeçtim" deseni → müzik zevki değişimi signal'ı.

#### `PlaylistCreated.json`

- **İçerik:** Playlist oluşturma event'leri — playlist URI + timestamp + hangi sayfadan oluşturuldu (`message_source_view_uri`). 7 kayıt.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★☆ — `Playlist1.json` playlist oluşturma tarihini içermiyor; bu dosya o boşluğu dolduruyor.
  - **Playlists sayfasında `created_at`:** Playlist kartlarında "X tarihinde oluşturuldu" göstermek için doğrudan kaynak. `Playlist1.json` ile URI üzerinden eşleştir.
  - **"Çalma listelerimi geri getir" özelliği:** Spotify, kullanıcının yanlışlıkla sildiği playlist'leri geri getirme özelliği sunuyor (AccountPagesActivity.json'da `recoverPlaylist` event'leri bunu gösteriyor). Rosso'da benzer bir "silinen playlist güvenlik ağı" için `PlaylistCreated.json` + `Playlist1.json` kombinasyonu kullanılabilir: "Artık listende olmayan ama oluşturduğunu bildiğimiz playlist'ler" tespiti.

#### `CarDetectionEvent.json` — 1.9 MB

- **İçerik:** Araba bağlantısı event'leri. `message_is_car_connected: true/false`, `message_reason: "car"` veya `"car_android_auto"`. Timestamp ile birlikte — araçta geçirilen Spotify sürelerini hesaplamak için kullanılabilir.
- **Hassasiyet:** 🟡 — cihaz bağlantı bilgisi
- **Proje değeri:** ★★☆ — **Recap kartı için net kullanım alanı.** `is_car_connected: true` → `is_car_connected: false` arası süre = bir araç dinleme seansı. Tüm seanslar toplandığında: "Bu yıl X saat araçta müzik dinledin, bu rotaları müzikle geçtin." Yıllık recap'te context kartı olarak çalışır (Dinlediğin Rotalar veya "Araçta Geçirilen Müzikli Süre").

#### `HomeSectionResponse.json`

- **İçerik:** Spotify ana sayfasında kullanıcıya gösterilen bölüm başlıkları: "Made for you", "Recommended for you", "Pop but not", "Local alternative", "Fresh new music", "Discover more from {artist}", "More like {artist}", "Jump back in" gibi dinamik başlıklar. Her kayıt bir bölüm = Spotify'ın bu kullanıcı için ürettiği bir kategori kararı.
- **Hassasiyet:** 🟢
- **Proje değeri:** ★★☆ — Spotify'ın algoritmasının bu kullanıcıya hangi müzik kategorilerini "uygun" gördüğünü dolaylı olarak gösteriyor. `"collector::...::`Pop but not"` veya `"Local alternative"` gibi başlıklar genre/mood algoritmamızda çapraz doğrulama sinyali olarak kullanılabilir. "Spotify bu kullanıcıya alternatif müzik sunuyor → Inferences.json etiketleriyle örtüşüyor mu?" sorusu.



---

### 🗑️ Tamamen Gereksiz Dosyalar (Rosso için)

Bu dosyalar Spotify'ın teknik altyapısına ait, Rosso için sıfır değer taşıyor:


| Dosya Grubu                                | Ne                                      | Boyut            |
| ------------------------------------------ | --------------------------------------- | ---------------- |
| `BoomboxPlaybackSession` × 3               | Playback engine session log             | ~24.9 MB         |
| `CacheRealmReport` × 2                     | Cache sistem log                        | ~17.6 MB         |
| `CacheReport`                              | Cache raporu                            | 7.2 MB           |
| `ConfigurationApplied`                     | A/B test konfigürasyon log              | 11.6 MB          |
| `OfflineError` × 3 + `OfflineReport` × 2   | Offline hata log                        | ~51 MB           |
| `AuthHTTPReqWebapi` × 2                    | HTTP auth log                           | ~18.5 MB         |
| `BasslineRequests` × 4                     | Spotify GraphQL API istekleri (statsfm.js servisinden — başka bir uygulama Spotify API'sini sorguluyordu) | ~44.8 MB |
| `SemanticMetricClient` × 2                 | Performans metrik log                   | ~24.9 MB         |
| `DeviceCapabilitiesRequest` × 2            | Cihaz özellik raporu                    | ~13.9 MB         |
| `AudioRouteSegmentEnd`                     | Ses yönlendirme log                     | 10.9 MB          |
| `AudioFileSelection`                       | Ses dosyası seçim log                   | 7.7 MB           |
| `AndroidDeviceReport`                      | Android cihaz raporu                    | 4.6 MB           |
| `AudioDriverInfo`                          | Ses sürücü bilgisi                      | 4.5 MB           |
| `NPVScrollSectionResponse`                 | Şarkı sayfası scroll log                | 5.2 MB           |
| `RawCoreStream` × 2                        | Ham streaming protokol log              | ~12.4 MB         |
| `SystemVolumeControl`                      | Ses düzeyi kontrol log                  | 5.3 MB           |
| `TrackNotPlayed`                           | Atlanmış şarkı teknik log               | 4.4 MB           |
| `AccessoryStateEvent`                      | Bluetooth aksesuar log                  | 5.7 MB           |
| `WwwExperiments`                           | Web A/B test log                        | 2.6 MB           |
| `ContinuumSectionResponseV1` × 2           | UI section response log                 | ~14.7 MB         |
| `ClientConnectEnvironment`                 | Cihaz bağlantı ortamı                   | 3.5 MB           |
| `ConnectDeviceDiscovered`                  | Spotify Connect cihaz keşfi             | 3.5 MB           |
| `CheckoutField/Flow/Form/`* × 6            | Ödeme akışı log                         | < 20 KB her biri |
| `AdRequestEvent` + `AdRequestServiceEvent` | Reklam istek log                        | ~1.85 MB         |
| `Bluetooth/BLE` dosyaları × 3              | Bluetooth log                           | küçük            |
| `ReleaseRadarServedRecs.json`              | Haftalık Release Radar öneri listesi (track URI'ları) | orta | Spotify bile öneri konusunda başarısız — şarkı keşfi Rosso'nun işi değil |
| `Share.json`                               | 2 paylaşma event'i (WhatsApp + link kopyala) | < 1 KB | Sadece 2 kayıt — istatistiksel anlamsız |


---

### 🟡 Hafif İlginç, Şimdi Değil


| Dosya                                         | İçerik                                                      | Boyut          | Not                                          |
| --------------------------------------------- | ----------------------------------------------------------- | -------------- | -------------------------------------------- |
| `EmailerEmailMessage.json`                    | E-posta gönderim log'ları (sadece success/fail, içerik yok) | 4.3 KB         | Kaç Spotify e-postası aldı görünüyor         |
| `DeviceIdentifier.json`                       | Google Advertising ID + Android ID                          | 1.2 MB         | 🔴 Hassas — cihaz takip ID'leri, kullanılmaz |
| `OAuthTokenRefresh.json`                      | Token yenileme log'ları                                     | 817 KB         | Giriş sıklığı çıkarılabilir ama değersiz     |
| `PushNotification*` × 4                       | Bildirim log'ları                                           | toplam ~370 KB | Hangisi push aldı/tıkladı                    |
| `JamNearbyBroadcast*` × 2                     | Jam/Birlikte dinleme yakın alan log                         | ~2.2 MB        | SocialConnect ile örtüşüyor                  |
| `CarDetectionEvent.json`                      | Araba bağlantısı event'leri (`is_car_connected` true/false, reason: "car"/"car_android_auto") | 1.9 MB | **Recap için değerli:** "Bu yıl X saat araçta müzik dinledin" kartı |
| `PartnerBannerSessionEvent.json`              | Partner banner görüntüleme                                  | 1 MB           | Reklam log                                   |
| `NpvRecommendationsWidgetLifecycleEvent.json` | "Şarkı sayfasındaki tavsiye widget'ı" log                   | 3.1 MB         | Nasıl keşfediyor?                            |
| `StutterPrediction.json`                      | Takılma tahmini log                                         | 547 KB         | Ağ kalitesi göstergesi                       |


---

## Proje Açısından Özet: Hangi Veri Ne Zaman İşe Yarar

### Hemen kullanılabilir, yüksek değer


| Veri                                 | Dosya                   | Potansiyel Özellik                           |
| ------------------------------------ | ----------------------- | -------------------------------------------- |
| Haftalık kapsüller + "YOU_STAND_OUT" | `YourSoundCapsule.json` | Türkiye ortalama karşılaştırması             |
| Wrapped 2025 ruh hali dağılımı       | `Wrapped2025.json`      | Love/Sad/Party/Angry yüzdeleri               |
| Wrapped aylık sanatçı sıralaması     | `Wrapped2025.json`      | Aylık rank değişim timeline'ı                |
| Spotify etiketleri (inferences)      | `Inferences.json`       | "Spotify vs Rosso tanımlama" karşılaştırması |
| Beğenilen şarkılar + kütüphane       | `YourLibrary.json`      | "Kaydettim ama hiç dinlemedim" analizi       |
| ~~Arama geçmişi~~                    | ~~`SearchQueries.json`~~    | ~~Keşif davranışı analizi~~ — **KVKK: ham log saklanmaz.** Yalnızca import sırasında aggregate metrik (`search_to_click_ratio`) çıkarılabilir |
| Daylist başlıkları                   | `DaylistGenerated.json` | Zaman×ruh hali×tür etiketleri                |
| Playlist ekleme zamanlaması          | `AddedToPlaylist.json`  | Davranışsal müzik yolculuğu                  |
| Beğeni ekleme/çıkarma geçmişi        | `AddedToCollection.json` + `RemovedFromCollection.json` | Liked Songs listesi + platform geçişi + öneri sinyali |
| Playlist oluşturma tarihleri         | `PlaylistCreated.json`  | Playlists sayfasında `created_at` + silinen playlist tespiti |
| Araçta dinleme süreleri              | `CarDetectionEvent.json` | Recap kartı: "Bu yıl X saat araçta müzik dinledin" |
| Ana sayfa kategori kararları         | `HomeSectionResponse.json` | Genre/mood algoritması çapraz doğrulama sinyali |


### Değerli ama teknik entegrasyon gerektirir


| Veri                               | Neden Zor                                           | Potansiyel                              |
| ---------------------------------- | --------------------------------------------------- | --------------------------------------- |
| `Playlist1.json` şarkıları         | 1.4 MB, Spotify URI → Spotify API çözümlemesi lazım | Zengin playlist analizi                 |
| `ShuffleSequenceEvent`             | 36 MB, büyük parse işi                              | Shuffle davranış analizi                |
| `Wrapped2025` top sanatçı URI'ları | URI'lar obfuscate — Spotify API gerekiyor           | Wrapped × streaming history birleştirme |


### Kullanılmaması gereken (hassas)

- `Identifiers.json` (e-posta)
- `UserAttributes.json` (doğum tarihi, e-posta, FB UID) — yalnızca kişisel okuma
- `DeviceIdentifier.json` (Google Advertising ID, Android ID)
- `AdsIdentitySecondPartyIdentifiers.json`

---

## Veri Güvenliği Notu (Çok Kullanıcılı Senaryo İçin)

Bu export kişisel test için — ama Rosso çok kullanıcılı olacak. Birkaç kritik kural:

1. **E-posta, doğum tarihi, cihaz ID'leri hiçbir zaman DB'ye yazılmaz** — bunlar GDPR kapsamında özel kategori.
2. **Inferences** ve **UserAttributes** gibi hassas veri işlenecekse kullanıcıdan açık onay alınmalı (UI consent).
3. **Technical Log dosyalarındaki cihaz ID'leri** (GAID, Android ID) işlenemez — reklam takip verileri.
4. **Arama geçmişi** kullanıcının davranışına aittir — toplu analiz yapılabilir ama bireysel log saklanmamalı.
5. ZIP yükleme akışında hangi verilerin işlenip hangilerinin atıldığı kullanıcıya gösterilmeli.

---

## Bölüm 3 — Rosso Özellik Haritası: Değerli Veri → Nereye Gider?

> Bu bölüm sabah fikir üretirken okunmak için yazıldı. Her değerli dosya için:
> hangi Rosso özelliğine bağlanıyor, ne zaman (mevcut faz / gelecek faz), nasıl işlenir.

---

### 1. `Wrapped2025.json` → Yıllık Recap + Persona Motoru

**Rosso'da nereye gider:** `recap-journey-backend-mimarisi.md` § FAZ STORY-DECK → Kart 2 (Hacim & Peak Day) + Kart 7 (Seasonal Aura) + yeni Kart 12 (Ruh Hali Dağılımı)

**Ne kazanırız:**

- Spotify'ın ruh hali verisi (`party.percentLoveTracks %25.7`, `party.percentPartyTracks %32.7`, `party.percentSadTracks %18`, `party.percentAngryTracks %11`) Rosso'da hiç yok. Not: bu veriler `mood_distribution` adlı bir üst alan altında değil, doğrudan `party` anahtarının alt alanlarıdır. Bunu streaming history'den hesaplamak için track-level mood etiketleri gerekir (Deezer/Last.fm enrichment). Wrapped bu hesabı zaten yapmış — **bootstrap değeri var.**
- `topArtistRace` (aylık sanatçı sıralaması, Ocak–Kasım) Rosso'nun bir yıllık recap'inde olmayan bir boyut: zamansal rank değişimi. Bu veri doğrudan §3.1 Kart 12'ye (yeni kart) dönüşebilir: "Mayıs'ta #1 olan Ezhel, Temmuz'da #3'e düştü."
- `listeningAge: 41` = Spotify kendi 2000'ler ağırlıklılık hesabı. Rosso'nun era vektörüyle kıyaslamak — örtüşüyor mu? Çelişiyor mu? — persona doğrulama için altın.
- `party.streakNumListeningDays: 122` ve `party.numArtistsDiscovered: 114` Hacim kartının çerçeve cümlesine somut materyal.
- `SOFT_HEARTS_CLUB / CURATOR` rolü: Spotify bu kullanıcıyı "küratör" olarak etiketlemiş. Rosso'nun identity kelime tablosuna (§1.8) "Sessiz Küratör" veya "Erken Keşifçi" olarak girmesi için güçlü bir sinyal.

**Nasıl işlenir:**

- ZIP parse sırasında `Wrapped2025.json` ayrı bir parser branch'iyle işlenir.
- `mood_distribution`, `dayStreak`, `artistsDiscovered`, `listeningAge` → `recaps` tablosunun `payload` JSONB'sine `wrapped_bootstrap` anahtarıyla yazılır.
- `topArtistRace` → `journey_snapshots`'a aylık vektör olarak eklenir (URI → ISRC çözümlemesi sonrası).
- **Önemli kısıt:** `topArtistRace` içindeki sanatçılar Spotify URI formatında. Rosso'nun ISRC-bazlı sistemiyle eşleştirmek için Spotify Web API `/artists/{id}` çağrısı gerekir (ancak Dev Mode'da bu mümkün — artist endpoint kapalı değil).

**Faz:** FAZ RECAP-DATA (§10 plan maddesine eklenecek)

---

### 2. `YourSoundCapsule.json` → Yıllık/Aylık Recap + Yeni "Ülke Karşılaştırması" Kartı

**Rosso'da nereye gider:** `recap-journey-backend-mimarisi.md` §3 Yıllık Recap → yeni Kart 12 (Sosyal Bağlam), §2 Aylık Recap → yeni Kart 7 (Hafta Highlights)

**Ne kazanırız:**

- `YOU_STAND_OUT`: "Bu hafta Türkiye ortalamasının X kat üstünde dinledin." Rosso'nun şu an kullanıcıyı global veya yerel bir bağlama oturtan hiçbir özelliği yok. Bu ham veri sayesinde import sırasında hazır hesaplanmış bir değer elde edilir — Rosso'nun kendi hesaplaması gerekmez.
- `FIRST_TO_DISCOVER`: "Türkiye'de bu sanatçıyı ilk dinleyenler arasındasın." Müzik kimliği için en güçlü ifadelerden biri. Rosso'da şu an yok. Doğrudan §A (Profil Kartı) ön yüzüne "Erken Keşifçi" rozeti olarak yansıyabilir.
- `FANS_LIKE_YOU`: Bu sanatçıyı dinleyenler hangi tipik dinleyici profili? Rosso'nun eşleşme algoritması için cross-validation sinyali olabilir.
- `UNLIKE_COMBINATION`: "Bu iki sanatçıyı aynı anda dinleyen çok az kişi var." Identity kelimeleri için güçlü input: beklenmedik kombinasyon = "Sürpriz Eklektik" etiketi.
- `STREAKS` (haftalık kayıt): Rosso'nun streaming history'sinden gün bazlı streak hesaplanabilir ama bu veri haftalık bazda zaten hazır.
- Haftalık `top10_tracks` + `top10_artists` listesi, aylık recap için bootstrap veri: Rosso'nun kendi worker'ı çalışmadan önce import anında recap oluşturulabilir.

**Nasıl işlenir:**

- ZIP parse → her haftalık kapsül ayrı bir kayıt olarak işlenir.
- `highlights` array'indeki her type ayrıca parse edilir: `YOU_STAND_OUT`, `FIRST_TO_DISCOVER`, `FANS_LIKE_YOU`, `UNLIKE_COMBINATION`, `STREAKS`, `ON_REPEAT`.
- Bu highlight'lar `recaps` tablosundaki aylık recap `payload`'ına `sound_capsule_highlights` anahtarıyla eklenir.
- `FIRST_TO_DISCOVER` ve `UNLIKE_COMBINATION` → `user_identity_signals` (yeni tablo veya `users` tablosunda JSONB kolon) olarak ayrıca saklanır, profil kartı için.

**Faz:** FAZ RECAP-DATA + FAZ PERSONA (yeni sinyal kaynağı olarak)

---

### 3. `Inferences.json` → Modül 1 Identity Kelimeleri + "Spotify vs Rosso" Karşılaştırma Özelliği

**Rosso'da nereye gider:** `sosyal-platform-kararlari.md` §1.8 Identity Kelimeleri + §2.1 Skor Gösterimi

**Ne kazanırız:**

- Spotify'ın ~200 reklam etiketi, kullanıcının müzik profilinin **başka bir bakış açısından** yorumunu sunuyor. Rosso'nun kendi tür vektörüyle kıyaslamak mümkün:
  - Spotify "Indie" demiş, Rosso'nun tür vektöründe indie %34 → örtüşüyor ✓
  - Spotify "demographic_student" demiş, kullanıcı 20 yaşında → doğruluyor ✓
  - Spotify "3P_Custom: Capital One" demiş → Rosso için anlamsız, filtrelenir
- **"Spotify seni nasıl tanımlıyor?"** feature'ı: profil kartı arka yüzünde veya Taste sayfasında ayrı bir section. Kullanıcıya hem Rosso'nun kendi çıkarımını hem Spotify'ınkini göster.
- Identity kelimelerinin doğrulanması için güçlü bootstrap: Rosso "Yeraltı Avcısı" diyorsa, Spotify "Indie / Folk / R&B" demişse — ikisi tutarlı. Çelişki varsa ilginç bir "Bunu biliyor muydun?" anı.

**Nasıl işlenir:**

- `Inferences.json` parse edilir, müzik kategorisindeki etiketler (`Interest | Music | `*) ayrıştırılır.
- Non-music etiketler (`demographic_student`, `3P_Custom_*`) filtrelenir.
- Temizlenmiş müzik etiketleri → Rosso'nun kanonik tür taksonomisiyle eşleştirilir (Last.fm tag normalize sözlüğüyle aynı mekanizma).
- `users` tablosuna `spotify_inferred_genres TEXT[]` kolonu veya JSONB olarak yazılır.
- **Asla:** reklam ID'leri, 3rd-party segmentler veya davranışsal etiketler (`yoga`, `meditation`) saklanmaz.
- **KVKK/GDPR notu:** Bu veri reklam amaçlı toplanmış. Rosso'nun kullanımı analitik/kimlik amaçlı — kullanıcıya açık rıza metni içinde belirtilmeli ("Spotify export'undaki müzik kategorileri müzik profilinizi zenginleştirmek için kullanılır").

**Faz:** FAZ RECAP-DATA (import sırasında işlenir) + FAZ PERSONA (identity karşılaştırma UI)

---

### 4. `YourLibrary.json` → "Kaydettim Ama Dinlemedim" + Kütüphane Analizi

**Rosso'da nereye gider:** `recap-journey-backend-mimarisi.md` §3.1 Yıllık Recap → yeni Kart 13 (Gizli Hazineler), `sosyal-platform-kararlari.md` §1.3 Kapılar ve Kategoriler

**Ne kazanırız:**

- Liked tracks (beğenilen şarkılar) ile streaming history'nin kesişimi çok güçlü bir analiz: **kaydedip hiç dinlememiş şarkılar.** "398 şarkıyı beğendin ama 73'ünü hiç dinlemedin." Bu hem bir özet kartı hem kişisel keşif davetiyesi.
- Takip edilen sanatçılar ile streaming history'nin kesişimi: "Şu sanatçıyı takip ediyorsun ama son 3 ayda hiç dinlememiş." → "Unutulan sanatçılar" özelliği.
- `YourLibrary` liked artists listesi, Rosso'nun tür vektörüne zenginlik katar: bir şarkıyı çok dinlememiş ama "beğenmiş" olması da bir sinyal. Şu an Modül 1'de bu sinyal yok — eklenebilir.
- Kaydedilen albümler → dönem obses yonları için materyel (§3.1 Kart 6: Your Obsessions).

**Nasıl işlenir:**

- Liked tracks → streaming history ISRC cross-match.
- `ms_played = 0` veya hiç görünmeyen şarkılar → `user_library_gap` (yeni tablo veya `users` JSONB) olarak saklanır.
- Bu gap listesi recap worker'ına beslenir → "Gizli Hazineler" kart içeriği.
- Beğenilen ama az dinlenen (≥1 ama <10 dinleme) → `play_events` tablosunda var ama `tekrar < 10` kapısından (`<10 → yeni keşif kovası`) geçmiş demektir. Liked flag bunu "ağırlıklandırılmış" kovaya çekebilir.

**Faz:** FAZ RECAP-DATA (import'ta) + FAZ STORY-DECK (yeni kart)

---

### 5. `Playlist1.json` + `AddedToPlaylist.json` → Playlist Sayfası + Musical Journey

**Rosso'da nereye gider:** `/playlists` sayfası (mevcut) + `recap-journey-backend-mimarisi.md` §10 Musical Journey → §10.1 Kronolojik Akış

**Ne kazanırız:**

- Her şarkının playlist'e eklenme tarihi mevcut. Bu, streaming history'den farklı: kullanıcının *ne zaman kuratelediğini* gösteriyor, *ne zaman dinlediğini* değil. Bu iki zaman çizgisini üst üste bindirmek — "bu listeyi yoğun yaptığın dönem, o dönemde en çok şunu dinliyordun" — Musical Journey'nin kronolojik akışı için eşsiz bir katman.
- Platform bilgisi (Android vs Desktop): "Listeyi telefonda oluşturdun, sonra masaüstünden şarkı ekledin." Davranışsal profil.
- `AddedToPlaylist.json` (Technical Log) + `Playlist1.json` (Account Data) birleşince: sadece "liste X'te şarkı Y var" değil, "şarkı Y, liste X'e 14 Mart 2025 saat 23:47'de Android'den eklendi" bilgisi.

**Nasıl işlenir:**

- `Playlist1.json` parse → mevcut `playlists` tablosuna zenginleştirme (şu an ZIP import'ta playlist parse var mı? Varsa eklenme tarihi de alınıyor mu kontrol edilmeli).
- `AddedToPlaylist.json` → `playlist_track_events` (yeni tablo) veya `play_events`'e flag olarak eklenir.
- Musical Journey worker'ı bu tabloyu okuyarak "playlist kurateleme dönemleri" çıkarır.

**Faz:** FAZ RECAP-DATA (import) + FAZ JOURNEY (worker)

---

### 6. `SearchQueries.json` → Keşif Davranışı Sinyali + Modül 1 Zenginleştirme

**Rosso'da nereye gider:** `sosyal-platform-kararlari.md` §1.7 Davranışsal Skalerler + §1.8 Identity Kelimeleri

**Ne kazanırız:**

- "Exploration rate" (Modül 1.7) şu an `benzersiz şarkı ÷ toplam dinleme` ile hesaplanıyor. Arama davranışı bu metriğe bambaşka bir boyut katar: kullanıcı aktif olarak arama yaparak mı keşfediyor, yoksa algoritma önerileriyle mi sürükleniyor?
- "Aradı ama tıklamadı" vs "aradı ve tıkladı" farkı: keşif motivasyonu gösteriyor. Bilinen bir şeyi aradıysa (direkt tıkladı) → Loyal/Familiar. Keşif amaçlı aradıysa (birkaç sonuç gördü, farklı şeyi tıkladı) → Explorer.
- Arama sorgusu türleri: sanatçı ismi araması vs türkçe şarkı sözü araması vs yabancı müzik araması → dil profili çıkarılabilir.
- **Pratik sınır:** Arama geçmişi bireysel log niteliği taşıdığı için DB'de saklamak yerine import sırasında aggregated metriklere dönüştürülmeli: `search_to_click_ratio`, `unique_searched_artists`, `search_language_dist` gibi.

**Nasıl işlenir:**

- Import sırasında `SearchQueries.json` tam olarak parse edilir, aggregated metrikler çıkarılır.
- Ham log **saklanmaz** — sadece türetilmiş metrikler `users` tablosuna veya `user_taste_signals` JSONB'sine yazılır.
- Bu metrikler Modül 1.7 davranışsal skalerlerini besler: `exploration_rate` formülüne `search_exploration_bonus` katsayısı eklenebilir.

**Faz:** FAZ RECAP-DATA (import hook olarak) + FAZ PERSONA (sinyal olarak)

---

### 7. `DaylistGenerated.json` → Chronotype Enrichment + Taste Sayfası

**Rosso'da nereye gider:** `/taste` sayfası `HeatmapChrono` + `IdentityHero` + `sosyal-platform-kararlari.md` §1.8 Identity Kelimeleri

**Ne kazanırız:**

- Daylist başlıkları (`"angst rock-ish thursday morning"`, `"chill indie sunday evening"`) Spotify'ın kullanıcı için oluşturduğu doğal dil etiketleri. Bunlar: gün + saat + ruh hali + tür kombinasyonu.
- Rosso'nun `getChronotype()` fonksiyonu saat dağılımından peak hour çıkarıyor. Daylist başlıklarıyla kıyaslama: Rosso "gece kuşu" diyor, Spotify daima "thursday morning" listesi üretiyor → çelişki var mı?
- Recurrent daylist başlıklarından pattern çıkarılabilir: "Bu kullanıcıya Spotify hep 'melancholic indie' daylist üretiyor" → identity kelimesi için güçlü sinyal.
- En sık oluşturulan mood etiketleri → `HeatmapChrono`'nun hover tooltip'ine "Bu saatlerde Spotify seni X ruh halinde görüyor" notu eklenebilir.

**Nasıl işlenir:**

- Daylist başlıkları parse edilir, NLP veya regex gerektirmez: `message_daypart` ("morning"/"evening"/"night") ve `message_day_of_week` ("thursday") alanları Spotify tarafından zaten parse edilmiş halde geliyor. `message_title_terms` ile mood/genre tokenları da hazır.
- Doğrudan: `message_daypart`, `message_day_of_week`, `message_title_terms` → aggregate edilir.
- Aggregated: `{time_of_day: {morning: X, afternoon: Y, evening: Z, night: W}, mood_tokens: {"angst rock": 12, "chill indie": 8, ...}}`
- Bu aggregate → `users` JSONB'sine veya `user_taste_signals`'e yazılır.
- `deriveMusicalIdentity()` fonksiyonu bu sinyali alabilir: chronotype'ı pekiştirmek veya çürütmek için.

**Faz:** FAZ RECAP-DATA (import) + mevcut Taste sayfasına sinyal olarak (hemen kullanılabilir)

---

### 8. `OnRepeatContents.json` → "Evergreen" Sinyali Doğrulama

**Rosso'da nereye gider:** `sosyal-platform-kararlari.md` §1.3 Kapılar → Evergreen kuralı

**Ne kazanırız:**

- Evergreen kuralı (§1.3): "ilk keşif + 3 ay hariç tutulduktan sonra, 2+ yılda ≥50 dinleme → decay uygulanmaz + 2× çarpan." Bu kuralın doğrulanması için `OnRepeatContents.json` mükemmel bir cross-check: Spotify'ın "On Repeat" listesinde olan şarkılar Rosso'nun evergreen listesiyle örtüşüyor mu?
- Örtüşmüyorsa: Rosso'nun eşiği çok katı mı (50 dinleme), Spotify daha mı yumuşak bir algoritma mı kullanıyor?
- Bu tek seferlik bir analiz — import sırasında otomatik hesaplanması gerekmez ama geliştirici olarak evergreen formülünü kalibre etmek için kullanılabilir.

**Nasıl işlenir:**

- `OnRepeatContents.json` URI listesi → streaming history ile ISRC cross-match.
- Örtüşme oranı hesaplanır (manuel analiz, otomatik değil).
- Sonuç eşik kalibrasyonuna yansıtılır.

**Faz:** Geliştirici calibration aracı (FAZ RECAP-WORKER öncesi)

---

## Bölüm 4 — Import Pipeline Tasarımı: ZIP İşlenirken Ne Olur?

> Bu bölüm ZIP yükleme worker'ı tasarlanırken referans alınacak.

Mevcut ZIP worker, `StreamingHistory_music_*.json` dosyalarını işliyor. Yeni dosyalar eklenince pipeline şöyle genişleyecek:

```
ZIP Upload
│
├── StreamingHistory_music_*.json    → mevcut (play_events)
│
├── Wrapped2025.json                 → recaps.payload['wrapped_bootstrap']
│                                      journey_snapshots (topArtistRace)
│
├── YourSoundCapsule.json            → recaps.payload['sound_capsule_highlights']
│                                      user_identity_signals (FIRST_TO_DISCOVER, UNLIKE_COMBINATION)
│
├── Inferences.json                  → users.spotify_inferred_genres[]
│                                      (filtrele: sadece müzik kategorileri)
│
├── YourLibrary.json                 → user_library_gap (liked ∩ ¬played)
│                                      play_events 'liked' flag
│
├── Playlist1.json                   → playlists tablosu (ekleme tarihi dahil)
│
├── AddedToPlaylist.json             → playlist_track_events (yeni tablo)
│
├── SearchQueries.json               → user_taste_signals.search_metrics (aggregate)
│                                      (ham log SAKLANMAZ)
│
├── DaylistGenerated.json            → user_taste_signals.daylist_mood_aggregate
│
└── Tüm diğerleri                    → ATLA (log: "skipped: {filename}")
```

**Filtre kuralı:** Worker, listede olmayan her dosyayı sessizce atlar ve log'a yazar. Kullanıcıya "X dosyası işlendi, Y dosyası atlandı" özeti gösterilir.

**Güvenlik kapısı:** `Identifiers.json`, `UserAttributes.json`, `DeviceIdentifier.json`, `AdsIdentitySecondPartyIdentifiers.json` → parse edilmeden **hard-discard** (log'a yazılır ama içerik okunmaz).

---

---

## Bölüm 5 — Tam Dosya Dizini ve İşlem Damgaları

> Worker ZIP alır, içindeki her dosyayı bu listeye göre sınıflandırır.
> Damgalar: ✅ İŞLE | 🔒 HARD-DISCARD | ⏭️ ATLA (log yaz)

### Spotify Account Data

```
Spotify Account Data/
├── Inferences.json                         ✅ İŞLE   (müzik kategorilerini filtrele)
├── YourLibrary.json                        ✅ İŞLE
├── Playlist1.json                          ✅ İŞLE
├── Wrapped2025.json                        ✅ İŞLE
├── YourSoundCapsule.json                   ✅ İŞLE
├── StreamingHistory_music_0.json           ✅ İŞLE   (mevcut pipeline)
├── StreamingHistory_music_1.json           ✅ İŞLE   (mevcut pipeline)
├── StreamingHistory_music_2.json           ✅ İŞLE   (mevcut pipeline)
├── Follow.json                             ⏭️ ATLA   (takip edilen sanatçı/podcast listesi — YourLibrary'de zaten var)
├── Identifiers.json                        🔒 HARD-DISCARD  (e-posta)
├── Identity.json                           🔒 HARD-DISCARD  (kimlik)
├── UserAttributes.json                     🔒 HARD-DISCARD  (doğum tarihi, FB UID)
├── AdsIdentitySecondPartyIdentifiers.json  🔒 HARD-DISCARD  (reklam profil ID'leri)
├── AgentGateway.json                       ⏭️ ATLA   (Spotify destek agent log)
├── Marquee.json                            ⏭️ ATLA   (reklam/promosyon gösterimleri)
├── Payments.json                           ⏭️ ATLA   (ödeme geçmişi — finansal veri)
├── S4XProfile.json                         ⏭️ ATLA   (Spotify for Artists profil verisi)
├── SearchQueries.json                      ⏭️ ATLA   (ham arama logu — KVKK gereği saklanmaz)
├── StreamingHistory_podcast_0.json         ⏭️ ATLA   (podcast — Rosso müzik odaklı)
└── Read_Me_First.pdf                       ⏭️ ATLA   (yasal bilgilendirme, içerik yok)
```

### Spotify Technical Log Information

```
Spotify Technical Log Information/
├── AddedToCollection.json                  ✅ İŞLE   (beğeni geçmişi)
├── RemovedFromCollection.json              ✅ İŞLE   (beğeni geri çekme geçmişi)
├── AddedToPlaylist.json                    ✅ İŞLE   (playlist ekleme event'leri)
├── AddToPlaylist.json                      ✅ İŞLE   (playlist ekleme — alternatif format)
├── AddedToRootlist.json                    ⏭️ ATLA   (playlist favori/pin log)
├── PlaylistCreated.json                    ✅ İŞLE   (playlist oluşturma tarihleri)
├── DaylistGenerated.json                   ✅ İŞLE   (daylist mood/genre etiketleri)
├── OnRepeatContents.json                   ✅ İŞLE   (On Repeat içeriği)
├── ShuffleSequenceEvent.json               ✅ İŞLE   (shuffle davranışı)
├── ShuffleSequenceEvent_1.json             ✅ İŞLE
├── ShuffleSequenceEvent_2.json             ✅ İŞLE
├── CarDetectionEvent.json                  ✅ İŞLE   (araba dinleme süresi — recap kartı)
├── HomeSectionResponse.json               ✅ İŞLE   (genre/mood algoritması sinyali)
├── SmartShuffleOperationResultAction.json  ⏭️ ATLA   (ShuffleSequenceEvent ile çakışıyor)
├── RemovedFromPlaylist.json                ⏭️ ATLA   (playlist çıkarma — şimdilik değil)
├── RemovedFromRootlist.json                ⏭️ ATLA   (playlist unfavorite)
├── PlaylistCreated.json                    ✅ İŞLE   (yukarıda)
├── CreatePlaylist.json                     ⏭️ ATLA   (PlaylistCreated ile örtüşüyor)
├── AccountPagesActivity.json               ⏭️ ATLA   (web arayüzü sayfa gezintisi)
├── Share.json                              ⏭️ ATLA   (2 kayıt — istatistiksel anlamsız)
├── ReleaseRadarServedRecs.json             ⏭️ ATLA   (Spotify öneri listesi — Rosso işi değil)
├── DeeplinkOpen.json                       ⏭️ ATLA   (link tıklama log)
├── FrodorPageView.json                     ⏭️ ATLA   (Spotify for Artists sayfa log)
├── KmPageView.json                         ⏭️ ATLA   (web player sayfa gezintisi)
├── DeviceIdentifier.json                   🔒 HARD-DISCARD  (Google Advertising ID, Android ID)
│
│   ── Sistem Telemetrisi (tümü ⏭️ ATLA) ─────────────────────────────────────
├── AccessoryStateEvent.json                ⏭️ ATLA   (Bluetooth aksesuar)
├── AndroidAppExitReason.json               ⏭️ ATLA
├── AndroidAutoConnected.json               ⏭️ ATLA
├── AndroidDeviceReport.json                ⏭️ ATLA
├── ApAuthenticationSuccess.json            ⏭️ ATLA
├── AudioDriverInfo.json                    ⏭️ ATLA
├── AudioFileSelection.json                 ⏭️ ATLA
├── AudioOffliningSettingsReport.json       ⏭️ ATLA
├── AudioResolve.json                       ⏭️ ATLA
├── AudioRouteSegmentEnd.json               ⏭️ ATLA
├── AudioSettingsReport.json                ⏭️ ATLA
├── AudioStreamingSettingsReport.json       ⏭️ ATLA
├── AuthHTTPReqWebapi.json                  ⏭️ ATLA
├── AuthHTTPReqWebapi_1.json                ⏭️ ATLA
├── AuthorizationCodeRequestSuccess.json    ⏭️ ATLA
├── AutoTransition.json                     ⏭️ ATLA
├── BLEDeviceDiscoverySnapshot.json         ⏭️ ATLA
├── BasslineRequests.json × 4              ⏭️ ATLA   (statsfm.js GraphQL istekleri)
├── BluetoothLowEnergyStartScanningFailed.json ⏭️ ATLA
├── BoomboxPlaybackSession.json × 3        ⏭️ ATLA
├── BrokenObject.json                       ⏭️ ATLA
├── CacheError.json                         ⏭️ ATLA
├── CachePruningReport.json                 ⏭️ ATLA
├── CacheRealmPruningReport.json            ⏭️ ATLA
├── CacheRealmReport.json × 2              ⏭️ ATLA
├── CacheReport.json                        ⏭️ ATLA
├── CanPlayContentPermissionsMissingMetadataEvent.json ⏭️ ATLA
├── CheckoutFieldFocus.json                 ⏭️ ATLA
├── CheckoutFlowStart.json                  ⏭️ ATLA
├── CheckoutFormView.json                   ⏭️ ATLA
├── CheckoutPaymentAttemptJS.json           ⏭️ ATLA
├── CheckoutPerformanceEvent.json           ⏭️ ATLA
├── CheckoutPrepare.json                    ⏭️ ATLA
├── CheckoutViewJS.json                     ⏭️ ATLA
├── ClientConnectEnvironment.json           ⏭️ ATLA
├── ClientCoreConnectCommand.json           ⏭️ ATLA
├── ClientCoreConnectPullOperation.json     ⏭️ ATLA
├── ClientLanguageRaw.json                  ⏭️ ATLA
├── ClientLocale.json                       ⏭️ ATLA
├── ClientMessagingPlatformDismissEvent.json ⏭️ ATLA
├── ClientMessagingPlatformDisplayStatus.json ⏭️ ATLA
├── ClientMessagingPlatformInteractionEvent.json ⏭️ ATLA
├── ClientMessagingPlatformRequestErrorEvent.json ⏭️ ATLA
├── ClientMessagingPlatformRequestEvent.json ⏭️ ATLA
├── ClientRespondedToConnectStateCommand.json ⏭️ ATLA
├── ClientSentConnectStateCommand.json      ⏭️ ATLA
├── ClientSentSetVolumeCommand.json         ⏭️ ATLA
├── ConfigurationApplied.json               ⏭️ ATLA
├── ConnectActiveDeviceChanged.json         ⏭️ ATLA
├── ConnectConnectivityError.json           ⏭️ ATLA
├── ConnectDeviceDiscovered.json            ⏭️ ATLA
├── ConnectDevicePickerClosed.json          ⏭️ ATLA
├── ConnectStateClientPingResponse.json     ⏭️ ATLA
├── ConnectionError.json                    ⏭️ ATLA
├── ConnectionInfo.json                     ⏭️ ATLA
├── ContinuumPageResponseV1.json            ⏭️ ATLA
├── ContinuumSectionResponseV1.json × 2    ⏭️ ATLA
├── DeadEndsPlaybackTimeoutEvent.json       ⏭️ ATLA
├── DefaultConfigurationApplied.json        ⏭️ ATLA
├── DeviceCapabilitiesRequest.json × 2      ⏭️ ATLA
├── Download.json × 4                       ⏭️ ATLA
├── DrmRequestFailure.json                  ⏭️ ATLA
├── EmailerEmailMessage.json                ⏭️ ATLA
├── EsdkCapabilities.json                   ⏭️ ATLA
├── EsdkPlaybackStats.json                  ⏭️ ATLA
├── ExternalAccessoryRemoteError.json       ⏭️ ATLA
├── ExternalAccessoryRemoteInteraction.json ⏭️ ATLA
├── ExternalDeviceInfo.json                 ⏭️ ATLA
├── FulfilmentRequestStop.json              ⏭️ ATLA
├── HeadFileDownload.json                   ⏭️ ATLA
├── HomeAnimationBannerDisplayed.json       ⏭️ ATLA
├── HomeFeedLoadingErrorEvent.json          ⏭️ ATLA
├── HomeFeedLoadingEvent.json               ⏭️ ATLA
├── HomePodcastCardCandidates.json          ⏭️ ATLA
├── ImageDownload.json                      ⏭️ ATLA
├── InitialPaymentMetadataCardDetails.json  ⏭️ ATLA
├── JamNearbyBroadcastStarted.json          ⏭️ ATLA
├── JamNearbyBroadcastTokenDetected.json    ⏭️ ATLA
├── JamResolveTokenResult.json              ⏭️ ATLA
├── JamSocialRadarJoinTokenReceived.json    ⏭️ ATLA
├── JumpstartError.json                     ⏭️ ATLA
├── JumpstartTrigger.json                   ⏭️ ATLA
├── LocalFilesImport.json                   ⏭️ ATLA
├── LocalFilesReport.json                   ⏭️ ATLA
├── LocalFilesSourceReport.json             ⏭️ ATLA
├── MarketingResourceComponentView.json     ⏭️ ATLA
├── MarketingResourceView.json              ⏭️ ATLA
├── MediaPrefetch.json                      ⏭️ ATLA
├── MetricMeasurement.json                  ⏭️ ATLA
├── MinimumLyricsCharactersSeen.json        ⏭️ ATLA
├── MrktAppLanguage.json                    ⏭️ ATLA
├── MrktPageViewBrowser.json                ⏭️ ATLA
├── MrktUBIContext.json                     ⏭️ ATLA
├── NPVScrollSectionResponse.json           ⏭️ ATLA
├── NewLoginNotificationSent.json           ⏭️ ATLA
├── NpvRecommendationsWidgetErrorEvent.json ⏭️ ATLA
├── NpvRecommendationsWidgetLifecycleEvent.json ⏭️ ATLA
├── OAuthAuthorizeGrant.json                ⏭️ ATLA
├── OAuthRefreshTokenIssued.json            ⏭️ ATLA
├── OAuthTokenRefresh.json                  ⏭️ ATLA
├── Offline2ClientEvent.json                ⏭️ ATLA
├── Offline2ResourceEvent.json              ⏭️ ATLA
├── OfflineDeviceEvent.json                 ⏭️ ATLA
├── OfflineError.json × 3                   ⏭️ ATLA
├── OfflineEvent.json                       ⏭️ ATLA
├── OfflinePlayableCacheReport.json         ⏭️ ATLA
├── OfflinePruneReport.json                 ⏭️ ATLA
├── OfflineReport.json × 2                  ⏭️ ATLA
├── PartnerBannerSessionEvent.json          ⏭️ ATLA
├── PaymentRoutingDecision.json             ⏭️ ATLA
├── PlayPlaySignalReport.json               ⏭️ ATLA
├── PlaybackError.json                      ⏭️ ATLA
├── PlaybackFromDeeplink.json               ⏭️ ATLA
├── PlaybackRetry.json                      ⏭️ ATLA
├── PlaybackSettingsCoreOperation.json      ⏭️ ATLA
├── Prefetch.json                           ⏭️ ATLA
├── ProgressiveDownload.json                ⏭️ ATLA
├── PushAndroidDeviceSettingsV1.json        ⏭️ ATLA
├── PushNotificationDisplayedAndroidEvent.json ⏭️ ATLA
├── PushNotificationInteractionV1.json      ⏭️ ATLA
├── PushNotificationsReceivedV1.json        ⏭️ ATLA
├── PushkaPushEventV1.json                  ⏭️ ATLA
├── PushkaTokensRegistrationEventV1.json    ⏭️ ATLA
├── QuickstartPivotClientPlaybackResult.json ⏭️ ATLA
├── QuickstartPivotRecommendationProvided.json ⏭️ ATLA
├── RawCoreStream.json × 2                  ⏭️ ATLA
├── ReadMeFirst_TechnicalLogInformation.pdf ⏭️ ATLA
├── RemoteSessionStartEvent.json            ⏭️ ATLA
├── RequestFailure.json                     ⏭️ ATLA
├── ResumptionContentResumed.json           ⏭️ ATLA
├── SearchViewResponse.json                 ⏭️ ATLA
├── SegmentedDownload.json                  ⏭️ ATLA
├── SemanticMetricClient.json × 2          ⏭️ ATLA
├── SessionCreation.json                    ⏭️ ATLA
├── SessionValidation.json                  ⏭️ ATLA
├── SettingsMutated.json                    ⏭️ ATLA
├── SocialConnectBroadcastUpdate.json       ⏭️ ATLA
├── SocialConnectInviteNotificationCriteriaFailureV1.json ⏭️ ATLA
├── SocialConnectInviteNotificationNotSentV2.json ⏭️ ATLA
├── SocialConnectInviteNotificationReceivedV1.json ⏭️ ATLA
├── SocialConnectInviteNotificationSentToParticipantV1.json ⏭️ ATLA
├── SocialConnectInviteNotificationSentV2.json ⏭️ ATLA
├── SocialConnectResolveTokenResult.json    ⏭️ ATLA
├── SocialConnectResolveValidationResult.json ⏭️ ATLA
├── SocialConnectSessionCreated.json        ⏭️ ATLA
├── SocialConnectSessionEnded.json          ⏭️ ATLA
├── SocialConnectTokenCreated.json          ⏭️ ATLA
├── SocialConnectUserActiveDeviceChanged.json ⏭️ ATLA
├── SocialListeningClientSessionCreated.json ⏭️ ATLA
├── SocialListeningClientSessionEnded.json  ⏭️ ATLA
├── SocialRadarCharacteristicWriteFailed.json ⏭️ ATLA
├── Stutter.json                            ⏭️ ATLA
├── StutterPrediction.json                  ⏭️ ATLA
├── SystemVolumeControl.json                ⏭️ ATLA
├── TrackNotPlayed.json                     ⏭️ ATLA
├── TrackPlaybackGenericRequest.json        ⏭️ ATLA
├── TrackStuck.json                         ⏭️ ATLA
├── TransactionalEmailerEmailEvent.json     ⏭️ ATLA
├── UserAuthenticationSuccess.json          ⏭️ ATLA
├── VotingBannerDisplayed.json              ⏭️ ATLA
├── VtecEvent.json                          ⏭️ ATLA
├── WasapiAudioDriverInfo.json              ⏭️ ATLA
├── WebapiEvent.json                        ⏭️ ATLA
├── WhereToPlayClientRecommendationNotDisplayed.json ⏭️ ATLA
├── WindowSize.json                         ⏭️ ATLA
├── WwwAnalytics.json                       ⏭️ ATLA
├── WwwExperiments.json                     ⏭️ ATLA
└── recipients.json                         ⏭️ ATLA
```

**Özet sayımı:**
- Account Data: 8 ✅ İŞLE | 4 🔒 HARD-DISCARD | 8 ⏭️ ATLA
- Technical Log: 10 ✅ İŞLE | 1 🔒 HARD-DISCARD | ~160+ ⏭️ ATLA

---

*Güncelleme: 2026-06-28 — Bölüm 3 (Özellik Haritası) ve Bölüm 4 (Import Pipeline) eklendi*
*Güncelleme: 2026-06-28 — Bölüm 5 (Tam Dizin) eklendi; Technical Log tam tarama tamamlandı*
*Güncelleme: 2026-06-29 — Gerçek ZIP verileriyle doğrulandı: alan adları düzeltildi, YourSoundCapsule 5 hafta/5 ay, Wrapped2025 gerçek alan yolları, DaylistGenerated parse edilmiş alanlar, SearchQueries KVKK çelişkisi giderildi*

*Oluşturulma: 2026-06-28 | Kaynak: Spotify Export (alınma tarihi: 2026-06-28)*