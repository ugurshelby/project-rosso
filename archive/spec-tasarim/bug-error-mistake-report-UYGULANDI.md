# Bug/Hata/İyileştirme Raporu — ✅ UYGULANDI (2026-07-25)

> **Durum:** Bu rapordaki ~25 madde + 12 görev promptu **iki tam geçişte
> uygulandı** (bug planı 06 Katman 1-6 + ikinci derin geçiş FAZ A-D). Detay:
> `logs/2026-07-24.md` · uygulanan plan: `archive/planlar/06-...-TAMAMLANDI.md`.
> Bu belge artık **REFERANS** (otorite değil) — geçmiş tespit + kök neden arşivi.
> Kalan dış-bağımlı işler (Railway WORKER_URL env · KVKK SMTP export · purge cron)
> Efendim'e bırakıldı (bkz. hafıza: bekleyen-altyapi-isleri).
>
> Not: Bazı maddeler ölçümde (§1.5) zaten çözülü/mevcut değil bulundu — uydurma
> değişiklik yapılmadı, o maddelerde neden atlandığı loglandı.

---

### 🐛 Hata Tespiti: Şarkı ve Sanatçı Detay Sayfalarında Hardcoded "Geri Dönüş" Navigasyonu

- **Konum / Rota:** `/track/[id]` ve `/artist/[name]`
- **Etkilenen Katman:** Frontend (UI / Navigation Flow)
- **Öncelik Seviyesi:** P2 - Orta (Kullanıcı Deneyimi ve Gezinme Akışını Kırıyor)
- **Gözlemlenen Davranış:** Kullanıcı detay sayfasına `/dashboard`, `/taste`, `/recap` veya arama/keşif gibi farklı rotalardan gelmiş olsa dahi, sayfanın sol üstündeki geri butonu sabit bir şekilde `← Çalma listelerine dön` metnini gösteriyor ve tıklandığında kullanıcıyı daima `/playlists` sayfasına yönlendiriyor.
- **Beklenen Davranış:** 1. Buton metni daha genel, kapsayıcı ve tutarlı olacak şekilde `← Geri dön` olmalıdır.
  2. Buton, kullanıcının o sayfaya gelmeden hemen önceki geçmişine (`router.back()` veya `history.back()`) dinamik olarak yönlendirmelidir. Doğrudan linkle (örneğin URL kopyalayarak) girilmesi durumunda ise varsayılan/fallback bir ana rotaya (ör. `/dashboard` veya `/playlists`) yönlenmelidir.
- **Olası Kök Neden:** Detay sayfalarının (`track/[id]/page.tsx` ve `artist/[name]/page.tsx`) üst bilgi (header/breadcrumb) bileşeninde `Link` bileşeni `href="/playlists"` şeklinde hardcoded tanımlanmış ve metin de statik olarak "Çalma listelerine dön" yazılmıştır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/track/[id]/page.tsx` ve `src/app/(dashboard)/artist/[name]/page.tsx` bileşenlerindeki sabit `Link` bileşeni, tarayıcı geçmişini kullanan istemci taraflı (client component) bir `BackButton` bileşeni ile değiştirilsin.
  2. `BackButton` bileşeni içinde Next.js `useRouter`'ından `router.back()` çağrılsın.
  3. Sayfa metni UI terim sözlüğüne uygun olarak `← Geri dön` şeklinde güncellensin.

### 🐛 Hata Tespiti: Şarkı Detay Sayfasındaki "Dinleme Ritmin" Grafik Kısıtı ve Sabit Zaman Ölçeği Problemi

- **Konum / Rota:** `/track/[id]`
- **Etkilenen Katman:** Frontend (UI / Data Visualization / Aggregation Logic) & Backend (RPC / Query)
- **Öncelik Seviyesi:** P1 - Yüksek (Veri Görselleştirme / Kullanıcı Deneyimi Bütünlüğü)
- **Gözlemlenen Davranış:** 1. Yeterince eski keşfedilmeyen (örneğin 11 Temmuz 2026'da, yani yakın zamanda keşfedilen) şarkılarda "Dinleme ritmin" bileşeni ekranda hiç görünmüyor veya gizleniyor.
  2. Gösterildiği durumlarda ise sütun grafiği (bar chart) sabit/düzensiz zaman aralıkları (bucket) kullanıyor; bu da hem 5 yıllık köklü şarkılarda hem de 1 haftalık yeni keşiflerde ölçekleme ve görselleştirme bozulmalarına yol açıyor.
- **Beklenen Davranış:** 1. Keşif tarihi ister 5 yıl önce ister 1 gün önce olsun, "Dinleme ritmin" bileşeni her zaman işlevsel ve görünür olmalıdır.
  2. Grafik zaman ekseni (X aksı), şarkının **ilk keşfedildiği tarihten bugüne kadar geçen toplam süreye (zaman penceresine)** göre dinamik ve akıllı olarak gruplanmalıdır (bucket/granularity):
     - **< 14 gün:** Günlük (Daily) sütunlar
     - **14 gün – 3 ay:** Haftalık (Weekly) sütunlar
     - **3 ay – 2 yıl:** Aylık (Monthly) sütunlar
     - **> 2 yıl:** Çeyreklik veya Yıllık (Quarterly / Yearly) sütunlar
- **Olası Kök Neden:** - Kod tarafında verinin render edilmesi için hardcoded bir minimum eşik (ör. `if (playEvents.length < X || timeSpan < Y) return null;`) tanımlanmış olabilir.
  - Sütun grafiğinin bağlı olduğu sorgu/bileşen zaman aralıklarını sabit aylık/yıllık parçalara böldüğü için kısa zaman aralıklarında veri gruplaması (grouping/bucketing) patlamakta veya boş dönmektedir.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/track/[id]/page.tsx` veya ilgili `ListeningRhythm` bileşenindeki gösterim kısıtlayıcı koşullar (early return / null render) kaldırılsın.
  2. Dinleme geçmişini zamana göre gruplayan yardımcı fonksiyona/sorguya dinamik zaman ölçeği (`getAdaptiveTimeBuckets`) eklensin: İlk dinleme tarihi ile bugün arasındaki `daysDiff` hesaplanarak bar çözünürlüğü (günlük, haftalık, aylık) otomatik seçilsin.
  3. Recharts / BarChart bileşeninde düzensiz aralıkları önleyecek ve keşiften bugüne kesintisiz zaman akışını gösterecek biçimde X-Axis güncellensin.

### 🐛 Hata Tespiti: Dashboard "Son Güncelleme" Etiketinde Metrik Karışıklığı (Last Play Event vs Last Sync / Refresh Time)

- **Konum / Rota:** `/dashboard` (Ana Sayfa)
- **Etkilenen Katman:** Frontend (UI / State Management) & Backend (RPC / User Profile Metadata)
- **Öncelik Seviyesi:** P2 - Orta (Kullanıcı Algısı ve Yanııltıcı UI Metni)
- **Gözlemlenen Davranış:** Kullanıcı "Yenile" butonuna tıkladığında senkronizasyon/refresh fonksiyonu tetiklenip veriler tazeilense bile, "Son güncelleme:" etiketi `now() - last_refresh_at` zamanını değil, veritabanındaki en son dinlenen şarkının zaman damgasını (`played_at` / `last_played_at`) esas alıyor. Örneğin kullanıcı 4 saattir şarkı dinlemediyse, butona şu an bassa dahi metin "Son güncelleme: 4 sa önce" yazmaya devam ediyor.
- **Beklenen Davranış:** 1. "Son güncelleme:" ifadesi semantik olarak **sistemin/verilerin en son ne zaman senkronize edildigini** (`last_synced_at` / `last_refreshed_at`) göstermelidir. Butona basıldığında bu süre "Az önce" / "Şimdi" olarak sıfırlanmalıdır.
  2. Eğer en son dinlenen şarkının zamanı gösterilmek isteniyorsa, metin kafa karışıklığını önlemek adına `"Son dinleme: 4 sa önce"` şeklinde ayrıştırılmalı veya iki metrik yan yana (ör. *Son eşitleme: Az önce · Son dinleme: 4 sa önce*) sunulmalıdır.
- **Olası Kök Neden:** - `Dashboard` bileşeninde `lastUpdated` değişkenine değer atanırken API/RPC'den dönen `play_events` tablosundaki en son kaydın `played_at` zamanı veriliyor.
  - Butona tıklandığında çalışan `handleRefresh` / `refreshHistory` fonksiyonu istemci tarafında veya veritabanında `last_synced_at` timestamp'ini güncellemiyor ya da UI bu yeni timestamp yerine yine `played_at` verisini okuyor.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/dashboard/` altındaki ilgili hero/header bileşeni incelensin.
  2. "Son güncelleme" metnine beslenen zaman kaynağı `played_at` (şarkı dinleme anı) yerine, kullanıcının profiline/session'ına ait `last_synced_at` (API senkronizasyon anı) ile değiştirilsin.
  3. Yenile butonuna tıklandığında (başarılı yanıt alındığında) `last_synced_at` state'i `new Date()` ile anlık güncellensin.

### 🐛 Hata Tespiti: Devam Eden Dönem İçin Erken Recap Üretimi ve Tetikleme Mantığı Kusuru

- **Konum / Rota:** `/recap` ve `/recap/[period_label]` (Worker Cron / Recap Generation)
- **Etkilenen Katman:** Backend (Python Worker / Cron Jobs / Period Boundary Guard)
- **Öncelik Seviyesi:** P1 - Yüksek (Ürün Mantığı ve Veri Doğruluğu İhlali)
- **Gözlemlenen Davranış:** Temmuz 2026 ayı henüz bitmemiş ve devam ediyor olmasına rağmen (bugün 22 Temmuz 2026), sistem aktif cari ay için `JULY - 2026` (Temmuz 2026) recap'ini üretmiş ve kullanıcıya gösteriyor.
- **Beklenen Davranış:** 1. Henüz tamamlanmamış (içinde bulunulan) ay veya yıl için asla Recap üretilmemeli ve gösterilmemelidir.
  2. **Aylık Recap:** Yalnızca ilgili ay tamamen tamamlandıktan sonra, bir sonraki ayın 1'i gecesi (ör. 1 Ağustos 00:00+ UTC / 03:00 TR) tetiklenip üretilmelidir.
  3. **Yıllık Recap:** Yalnızca yıl tamamlandıktan sonra, yeni yılın ilk günü (1 Ocak 00:00+ UTC) tetiklenip üretilmelidir (ör. 2026 Recap'i ancak 1 Ocak 2027 tarihinde üretilebilir).
- **Olası Kök Neden:** - Worker tarafındaki `recap_runner` / `cron` tetikleyicisi dönem sınırlarını (period boundary guard) kontrol etmiyor; `current_date` tarihinin içinde bulunduğu dönemi (`YYYY-MM`) de hesaba katarak cari döneme ait ham verileri sorgulayıp DB'ye recap kaydı atıyor.
  - Sadece tamamlanmış geçmiş dönemleri seçen zaman filtresi (`period_end < CURRENT_DATE_START_OF_MONTH`) eksik veya yanlış kurgulanmış.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. Worker tarafında (`worker/app/cron/recap_runner.py` veya ilgili generator dosyalarında) dönem sonu kontrolü (`is_period_completed`) eklensin:
     - Aylık recap için: `period_year < current_year OR (period_year == current_year AND period_month < current_month)` koşulu kesin kural olarak bağlansın.
     - Yıllık recap için: `period_year < current_year` koşulu bağlansın.
  2. Veritabanındaki/canlıdaki tamamlanmamış cari döneme ait erken üretilmiş hatalı recap kayıtları (ör. `period = '2026-07'`) silinsin.
  3. Frontend tarafında da kısıtlayıcı bir koruma (guard) olarak, istemci saati ne olursa olsun cari aya ait recap istekleri engellensin veya listelemeden filtrelensin.

### 🐛 Hata Tespiti: Dashboard "Dinlemelerim & En Çok Dinlenen" Alanında Filtre Gecikmesi, Skeleton Eksikliği ve Bütünlük Kopukluğu

- **Konum / Rota:** `/dashboard`
- **Etkilenen Katman:** Frontend (UI / UX State Management / Skeleton Feedback) & Design System (Bento Hierarchy)
- **Öncelik Seviyesi:** P1 - Yüksek (Kullanıcı Algılanan Performansı ve Görsel Bütünlük)
- **Gözlemlenen Davranış:** 1. **Yüklenme İletişimsizliği:** Zaman aralığı (Haftalık, Aylık, Yıllık, Tüm Zamanlar) değiştirildiğinde arka planda RPC istekleri (özellikle "Tüm Zamanlar" filtresinde) zaman alıyor ancak ekranda hiçbir `loading`, `shimmer` veya `skeleton` durumu tetiklenmiyor. Kullanıcı tıklamanın algılanıp algılanmadığını anlayamıyor ve sistemdonmuş hissi yaratıyor.
  2. **Görsel Kopukluk:** "Dinlemelerim" özet sayaçları (Süre, Şarkı, Sanatçı) ile "En Çok Dinlenen" (Şarkı/Sanatçı sıralama kartı) ve üstteki filtre toggle'ları bağımsız iki ayrı widget gibi duruyor; tek bir zaman penceresine bağlı entegre bir kontrol paneli hissi vermiyor.
- **Beklenen Davranış:** 1. Filtre butonlarından birine basıldığı anda, veri güncellenene kadar ilgili metrik kartları ve liste alanları anında `opacity` düşürmeli veya zarif bir `skeleton shimmer` moduna geçmelidir.
  2. "Dinlemelerim" metrikleri, filtre toggle bar'ı ve "En Çok Dinlenenler" listesi ortak bir Bento çerçevesi / kapsayıcı (bölüm kartı, ortak kenarlık veya ortak başlık mimarisi) içine alınarak **tek bir zaman ayarlı veri modülü** olduğu görsel olarak hissettirilmelidir.
- **Olası Kök Neden:** - `isPending` / `isLoading` state'i filtre tıklamasında UI bileşenlerine (`ListeningStats`, `TopTracksList` vb.) prop olarak aktarılmıyor veya `useTransition` / `React.startTransition` kullanılmadığı için sayfa askıda kalıyor.
  - DOM yapısında iki farklı bağımsız `section` veya ayrı Bento kartları olarak konumlandırılmışlar.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/dashboard/page.tsx` veya ilgili filtre kontrol bileşeninde filtre değişim anı `isPending` state'ine bağlansın; yükleme sürerken kartların üzerine şeffaf bir shimmer overlay uygulansın.
  2. "Dinlemelerim" ve "En Çok Dinlenen" bölümleri, üstte zaman filtresinin (Toggle Bar) yer aldığı ortak bir dış Bento konteyneri (`<div className="p-6 rounded-xl border border-border bg-bg-elevated/40 ...">`) altında birleştirilsin.

### 💡 Bileşen Değişimi & Yaratıcı Bento Kart Önerisi: "Platform Dağılımı" Kartı Yerine "Dinleme Alışkanlığı / Gece-Gündüz Ritmi (Chronotype)" Kartı

- **Konum / Rota:** `/dashboard` (Ana Sayfa Bento Izgarası)
- **Etkilenen Katman:** Frontend (Bento Widget) & UI Copy
- **Öncelik Seviyesi:** P2 - Orta (Görsel Zenginleştirme / Veri Anlamlandırma)
- **Mevcut Davranış (Kaldırılacak):** %100 Spotify kullanan bir ana akışta "Platform Dağılımı" (Spotify %100, YT Music %0) gösterilmesi kullanıcıya hiçbir içgörü sunmayan, işlevsiz ve ölü bir alan işgal ediyor.
- **Beklenen Davranış:** Rosso'nun felsefesine (*"Spotify ne dinlediğini gösterir, Rosso bunu dinleyen insanı anlatır"*) uygun, kullanıcının kişisel yaşam ve müzik ritmini yansıtan **"Günün Hangi Saatinde Yaşıyorsun?" (Dinleme Ritmi / Kronotip)** Bento kartının yer alması.

---

### 🎨 Yeni Komponent Tasarımı: "Müzikal Saat / Günlük Ritim" (Musical Chronotype)

#### 1. Kart Görsel Tasarımı & İçeriği (Bento 1x1 veya 2x1 Kutu)
- **Dairesel / Dalgalı Saat İzi (Ring / Radar Visual):** 24 saatlik dairesel bir hat üzerinde dinlemelerin en yoğun olduğu saat dilimlerini (Örn: Gece 01:00 - 04:00 veya Akşamüstü 17:00 - 20:00) ışıltılı bir gradyanla vurgular.
- **İmza Etiket (Persona Tag):**
  - Dinlemeler gece yoğunsa: `Gece Kuşu` / `Gece Melankolisti`
  - Sabah yoğunsa: `Erken Gün Işığı` / `Odaklı Sabahlar`
  - Gün ortası/iş saatlerindeyse: `Gün İçi Derin Odak`
- **Mini Metrik:** *"Müziğinin %64'ü güneş battıktan sonra çalıyor."*

#### 2. Neden Bu Kart Seçilmeli?
1. **Tek Platform Desteğiyle Tam Uyumlu:** Platform ne olursa olsun `play_events` içindeki `played_at` zaman damgasından anında hesaplanır. Extra API maliyeti yoktur.
2. **Kişisel ve Anlatısal (Identity-Driven):** Statik "Spotify %100" verisi yerine kullanıcıya "Sen geceleri müzik dinleyen birisin" diyerek duygusal bağ kurar.
3. **Taste ve Recap Modüllerine Köprü:** Kullanıcıyı zevk detaylarına (`/taste`) gitmeye teşvik eder.

---

- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/components/dashboard/platform-distribution.tsx` (veya ilgili bileşen) sistemden kaldırılsın/emekliye ayrılsın.
  2. Yerine `ListeningChronotypeCard` (Dinleme Ritmi) bileşeni yazılsın.
  3. Veritabanındaki mevcut `play_events` saatlik dağılım RPC'si ile beslenerek Bento ızgarasındaki aynı boyutlu alana yerleştirilsin.

### 🐛 Hata Tespiti: Dashboard Sayfalarında "Ayarlar İkonu" Kaynaklı Üst Alan Offset ve Hizalama Kusuru

- **Konum / Rota:** Global Dashboard Düzeni (`/(dashboard)/*` — `/dashboard`, `/taste`, `/playlists`, `/recap` vb.)
- **Etkilenen Katman:** Frontend (Layout / CSS Spacing / Header Hierarchy)
- **Öncelik Seviyesi:** P2 - Orta (Masaüstü UX / Görsel Düzen ve Alan İsrafı)
- **Gözlemlenen Davranış:** Masaüstü görünümünde sağ üst köşede yer alan Ayarlar ikonu, sayfanın üst alanında tek başına blok seviyesinde bir yüksekliğe sebep oluyor. İkonla aynı yatay hizada (satırda) hiçbir başlık, arama çubuğu veya navigasyon ögesi bulunmadığı için tek başına tüm sayfa içeriğini (Bento kartları, başlıkları vb.) gereksiz yere aşağı doğru itiyor. Mobilde de benzer fakat daha az göze batan bir boşluk hissi yaşanıyor.
- **Beklenen Davranış:** 1. Ayarlar ikonu sayfa içeriğini dikeyde aşağı iten bağımsız/boş bir satır işgal etmemelidir.
  2. İkon, sayfanın sol üstündeki başlık / breadcrumb / kullanıcı bilgisi ile aynı yatay hizada (`align-items: center`) şık bir TopBar içinde yer almalı ya da akışı bozmayacak biçimde mutlak konumlandırma (`position: absolute` / `fixed`) veya doğru flex düzeniyle yerleştirilmelidir.
  3. Masaüstü görünümünde sayfanın en üstünden verilen gereksiz margin/padding (top-offset) kaldırılmalı veya standart Design System boşluğuna (`24px` / `32px`) çekilmelidir.
- **Olası Kök Neden:** - `src/app/(dashboard)/layout.tsx` veya ortak `Header` / `TopNav` bileşeninde Ayarlar ikonu için kullanılan kapsayıcı (`div` / `header`) normal blok akışında (block-level flow) tanımlanmış ve `height` / `margin-bottom` değeri oluşturuyor.
  - Daha önce ikonun yanında duran sayfa başlığı veya sekmeler başka bir yere taşındığı için ikon üst satırda yalnız kalmış ve içeriğe fazladan offset yaratmıştır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/layout.tsx` ve paylaşılan üst navigasyon/header bileşenleri incelensin.
  2. Ayarlar butonunu barındıran üst bar `flex items-center justify-between` yapısına kavuşturulsun; sol tarafa ilgili sayfanın dinamik başlığı veya breadcrumb'ı bağlanarak dikey alan israfı engellensin.
  3. Kapsayıcı `main` veya `content` alanındaki `pt-*` / `mt-*` değerleri kontrol edilip masaüstü (desktop) için ideal üst boşluk oranı yeniden düzenlensin.

### 🐛 Hata Tespiti: Ayarlar Sayfası "Hesap Özeti" Bilişim Mimarısı Aksaklıkları & Masaüstü Profil Paylaşım Butonu Konumlandırma Hatası

- **Konum / Rota:** `/settings` (Ayarlar) ve `/profile` (veya `/u/[username]`)
- **Etkilenen Katman:** Frontend (AccountSummary / Profile Redesign / Responsive Layout)
- **Öncelik Seviyesi:** P1 - Yüksek (Profil Bilgilerinin Düzenlenememesi & Görsel Hiyerarşi Bozukluğu)
- **Gözlemlenen Davranış:** 1. `/settings` altındaki `AccountSummary` kartında "Fotoğraf ve adı profilde düzenle" yönlendirme butonu bulunuyor; ancak profil düzenleme ekranında fotoğraf yönetimi varken kullanıcı adı/isim düzenleme ve bio eksik.
  2. Ayarlar sayfasında kullanıcının yüklenmiş bir profil fotoğrafı bulunmasına rağmen görsel alanda varsayılan placeholder/avatar ikonu gösteriliyor.
  3. Arayüzde sadece İsim (`display_name`) gösteriliyor; kullanıcı adı (`username` ör. `@ugur`) ve biyografi (`bio`) alanları görünmüyor ve düzenlenemiyor.
  4. Masaüstü (desktop) görünümünde, profil sayfasındaki "Paylaş" butonu hiyerarşik olarak yanlış, ilgisiz ve kaymış bir pozisyonda duruyor (mobilde düzgünken masaüstü kırılıyor).
- **Beklenen Davranış:** 1. Ayarlar veya Profil düzenleme alanında **Ad / Soyad** (`display_name`), **Kullanıcı Adı** (`username`) ve **Biyografi** (`bio`) alanları Instagram mantığıyla hem görüntülenmeli hem de doğrudan düzenlenebilir olmalıdır.
  2. Profil fotoğrafı veritabanından/storage'dan doğru URL (`avatar_url`) çekilerek `AccountSummary` bileşeninde eksiksiz render edilmelidir.
  3. "Fotoğraf ve adı profilde düzenle" gibi pasif/yönlendirici butonlar yerine Instagram/Spotify benzeri doğrudan form/modal alanları sunulmalıdır.
  4. Desktop profil sayfasındaki "Paylaş" butonu, profil başlığının (Header/Hero) sağ tarafına veya aksiyon grubuna flex/grid ile hizalanarak responsive olarak doğru konuma oturtulmalıdır.
- **Olası Kök Neden:** - `AccountSummary` bileşeninde `avatar_url`, `username` ve `bio` propları `profile` objesinden çekilmiyor veya sadece `display_name` + `email` verisi hardcoded/kısıtlı olarak okunuyor.
  - CSS tarafında `@media (min-width: 768px)` altında profil aksiyon butonlarının (Paylaş, Düzenle vb.) `position` veya `flex` düzeni masaüstü çözünürlüklerinde hizalamayı bozuyor.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/components/settings/account-summary.tsx` (veya ilgili bileşen) güncellensin: `username` (@kullaniciadi) ve `avatar_url` doğru bağlansın.
  2. İsim, kullanıcı adı ve Bio bilgilerinin anında güncellenebilmesi için Ayarlar/Profil katmanına kısıtsız form alanları (input/textarea + Supabase update RPC) entegre edilsin.
  3. `src/app/(dashboard)/profile/` veya `src/components/profile/` altındaki profil header CSS'inde yer alan Share/Paylaş butonunun masaüstü flex/grid hizalaması düzeltilsin.

### 🐛 Hata Tespiti: Sabitlenmiş Liste Kartı Boyut Değişimi Kaynaklı Bento Izgara Boşluğu ve Asimetri

- **Konum / Rota:** `/dashboard` (Bento Izgara Yerleşimi)
- **Etkilenen Katman:** Frontend (Bento Grid Layout / CSS Flexbox-Grid Sizing)
- **Öncelik Seviyesi:** P2 - Orta (Görsel Bütünlük ve Hizalama Bozukluğu)
- **Gözlemlenen Davranış:** Gönderdiğiniz ekran görüntüsünde de net olarak görüldüğü üzere, "Sabitlenmiş Liste" kartında yapılan güncellemeler sonucunda kartın dikey boyutu (height) artmıştır. Aynı bento satırında (grid track) yer alan yanındaki "Tür Haritası" kartı bu dikey büyümeden bağımsız kaldığı için, iki kart arasında görsel bir yükseklik uyumsuzluğu oluşmuş ve sağ tarafta / alt kısımda rahatsız edici boşluklar/kaymalar meydana gelmiştir.
- **Beklenen Davranış:** 1. Bento ızgara yapısında yan yana duran kartlar, tasarım anayasasına ve grid kurallarına (`align-items: stretch` veya eşit yükseklik paylaşımı) uygun olarak birbirlerinin dikey büyüklüklerinden asimetrik bir boşluk yaratmayacak şekilde esnemelidir.
  2. "Sabitlenmiş Liste" kartının içerik taşmaları veya padding değerleri optimize edilmeli, eğer kartlar farklı yüksekliklerde olacaksa Bento grid sütun yerleşimi (`grid-template-rows` veya `grid-template-columns`) kartların birbirini ezmeyeceği şekilde yeniden düzenlenmelidir.
- **Olası Kök Neden:** - Bento grid kapsayıcısında (`grid` container) satır hizalaması (`items-start` vb.) sabit yükseklik zorlamış veya sol kartın içeriğindeki yeni eklenen öğeler (padding/list item'lar) yüksekliği sabitleyip grid hücrelerinin ortak yükseklik bağını koparmıştır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/dashboard/page.tsx` veya ilgili bento grid bileşeninin Tailwind sınıfları incelensin (`grid grid-cols-1 md:grid-cols-2 gap-6`).
  2. Yan yana duran kartların bulunduğu satır için `items-stretch` (varsayılan) kuralının bozulmadığı, içerideki scroll veya yükseklik kısıtlarının esnek (`h-full flex flex-col`) yapıda çalıştığı doğrulansın.
  3. "Sabitlenmiş Liste" kartının iç listeleme alanı, dikeyde çok uzuyorsa `max-h` veya dahili kaydırma (`overflow-y-auto`) ile sınırlandırılsın; böylece yanındaki "Tür Haritası" kartıyla bento uyumu korunmuş olsun.

### 🐛 Hata Tespiti: Çalma Listeleri Sayfasında "Sıralama" Menüsü Üst Boşluk Eksikliği ve Çift Divider (Çizgi) Çakışması

- **Konum / Rota:** `/playlists` (Çalma Listeleri Sayfası)
- **Etkilenen Katman:** Frontend (UI / Layout Flow & Spacing)
- **Öncelik Seviyesi:** P2 - Orta (Görsel Düzen ve Komponent Çakışması)
- **Gözlemlenen Davranış:** Gönderdiğiniz ekran görüntüsünde net bir şekilde görüldüğü üzere:
  1. "Otomasyonlar" kartının hemen altında yer alan `"Sıralama / Son güncelleme / Alfabetik / Şarkı sayısı"` filtresi/seçim alanı üstündeki karta aşırı yapışık duruyor (yeterli dikey boşluk/margin verilmemiş).
  2. Sayfa başlığı (Header) ile altındaki "Araçlar" bölümü / bileşenleri arasında mantıksal veya yapısal bileşen çakışması yüzünden art arda **iki adet yatay ayırıcı çizgi (divider)** üst üste biniyor.
- **Beklenen Davranış:** 1. "Otomasyonlar" kartı ile sıralama menüsü arasında Rosso Design System'in 8pt/16pt standart boşluk kuralına uygun nefes alacak bir dikey mesafe (`margin-top` / `gap`) olmalıdır.
  2. Sayfa hiyerarşisinde gereksiz tekrar eden divider'lar temizlenmeli; başlık, araçlar ve liste akışı arasında tek ve net bir ayırıcı hiyerarşi kurulmalıdır.
- **Olası Kök Neden:** - Sıralama menüsü bileşeninin kapsayıcısında (`wrapper`) üst boşluk (`mt-*`) sınıfının unutulmuş veya yanlış ayarlanmış olması.
  - Sayfa şablonunda hem layout düzeyinde (`layout.tsx`) hem de sayfa bileşeninin (`page.tsx`) içinde ayrı ayrı `<hr>` veya `border-b` bileşenlerinin tetiklenmesiyle çift divider oluşması.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/playlists/page.tsx` (veya ilgili playlist liste bileşeni) incelensin.
  2. Sıralama çubuğunun üst kısmına uygun dikey boşluk (`mt-6` veya `space-y-4`) eklensin.
  3. Header ile Araçlar arasındaki DOM ağacı taranarak mükerrer olan fazladan `border-b` / `<hr>` bileşeni DOM'dan kaldırılsın.

### 🐛 Hata Tespiti: Çalma Listesi Detay Sayfası (Playlist Detail) Masaüstü Hero Alanı ve Kapak Görseli Celtsizliği / Sönüklüğü

- **Konum / Rota:** `/playlists/[id]` (Çalma Listesi Detay Sayfası)
- **Etkilenen Katman:** Frontend (Dashboard Design System / Hero Component & Layout Sizing)
- **Öncelik Seviyesi:** P2 - Orta (Görsel Deneyim, Marka Hissi ve Hero Etki Kusuru)
- **Gözlemlenen Davranış:** Çalma listesi detay sayfalarında genel arayüz mimarisi ve listeleme akışı gayet başarılı olmasına rağmen, masaüstü görünümünde (desktop) çalma listesinin kapak görseli (`cover art`) ve üst bilgi alanı (Hero Section) oldukça küçük ve sönük kalmaktadır. Geniş ekranın yarattığı ihtişama kıyasla kapak görseli kaybolmakta ve hedeflenen "müzik evi / sinematik odak" hissini vermemektedir (mobilde ise oranlar doğru olduğu için herhangi bir sorun yaşanmamaktadır).
- **Beklenen Davranış:** 1. Masaüstü görünümünde çalma listesi kapak görseli, kullanıcının gözünü direkt yakalayacak daha iddialı, büyük bir boyuta (ör. minimum `240px` - `280px` kare veya genişletilmiş bir sahne kurgusuyla) getirilmelidir.
  2. Hero alanı; arkada çalma listesinin tür renginden türetilmiş yumuşak, kademeli bir arka plan yayılımı (`progressive blur / ambient gradient scrim`) ile desteklenerek "sıradan bir liste görünümünden" çıkıp Rosso'nun imza niteliğindeki "canlı müzik sahnesi" kimliğine bürünmelidir.
- **Olası Kök Neden:** - `playlists/[id]/page.tsx` veya ilgili `PlaylistHero` bileşeninde kapak görseli boyutları mobil öncelikli (`w-32 h-32` vb.) sabitlenmiş ve masaüstü (`md:w-64 md:h-64`) için yeterince ölçeklendirilmemiştir.
  - Hero bölümünün arkasındaki ambient glow / scrim katmanı eksik olduğundan geniş masaüstü ekranlarda görsel arka plan içinde sönük kalmaktadır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/playlists/[id]/` veya ilgili bileşen klasöründeki Hero container'ı incelensin.
  2. Kapak görseli boyutları masaüstü için dinamik olarak büyütülsün (`w-40 h-40 md:w-64 md:h-64` veya daha güçlü bir ölçek).
  3. Tasarım anayasasına (`Dashboard — design.md §9`) uygun olarak, kapak görselinin arkasına hafif bir tür/accent bazlı ışıltı (`ambient glow`) ve dikey gradyan scrim eklenerek masaüstü hero etkisi hak ettiği derinliğe kavuşturulsun.

### 🐛 Hata Tespiti: Otomasyonlar Sayfası (Automations) — Grid Boşluk Eksikliği ve Tasarım / Kontrast Zayıflığı

- **Konum / Rota:** `/automations` (veya Otomasyonlar Modülü)
- **Etkilenen Katman:** Frontend (Design System / Bento Grid Spacing & Typography Contrast)
- **Öncelik Seviyesi:** P2 - Orta (Görsel Hiyerarşi, Okunabilirlik ve Tutarlılık)
- **Gözlemlenen Davranış:** 1. "Otomatik Top Playlist" kartları arasında hiçbir dikey/yatay boşluk (`gap`) bırakılmamış; kartlar birbirine tamamen yapışık ve bitişik duruyor.
  2. Sayfa genelindeki kartların arkaplan tonları, metin kontrastları ve gölgelendirmeleri Rosso'nun imza niteliğindeki "Hi-Fi / Derin Koyu" Hi-Fi estetiğinden uzak; genel olarak sönük, soluk ve karmaşık bir görsel algı yaratıyor.
- **Beklenen Davranış:** 1. Tüm bento/kart ızgaralarında Rosso Design System standartlarına (`gap-4` veya `gap-6`) tam bağlı, kartlar arasında nefes alan boşluklar olmalıdır.
  2. Kartların arka planları (`bg-bg-elevated`), kenarlıkları (`border-border`) ve metin hiyerarşisi (`text-primary` vs `text-secondary`) kontrast kurallarına (WCAG AA) uygun şekilde elden geçirilmeli; "soluk/karmaşık" his yok edilerek net, temiz ve hiyerarşik bir veri laboratuvarı havası kazandırılmalıdır.
- **Olası Kök Neden:** - Bileşen konteynerlerinde flex/grid gap tanımlarının unutulmuş olması veya doğrudan `space-y-0` / yanlış margin sınıflarının kullanılması.
  - Sayfa özelinde kullanılan renk token'larının yetersiz ton farkı sunması ve gölge katmanlarının eksik olması.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/automations/page.tsx` ve ilgili alt bileşenlerdeki ızgara (grid/flex) kapsayıcılarına uygun boşluk sınıfları (`gap-4` / `space-y-4`) eklensin.
  2. Otomasyon kartlarının CSS modülleri / Tailwind sınıfları, Rosso Design System §2 ve §6 kurallarına göre (`border border-border bg-bg-elevated rounded-xl p-5`) güncellenerek kontrast ve derinlik kazandırılsın.

### 🐛 Hata Tespiti: Senkronizasyon Kuralları Kartlarında Playlist Kimliği ve Kapak Görseli Eksikliği

- **Konum / Rota:** `/playlists` (Çalma Listeleri / Otomasyonlar ve Senkronizasyon Alanı)
- **Etkilenen Katman:** Frontend (UI / Component Data Binding) & Backend (API / RPC Response Payload)
- **Öncelik Seviyesi:** P1 - Yüksek (Kullanılabilirlik ve Takip Edilebilirlik Kusuru)
- **Gözlemlenen Davranış:** Kullanıcı çalma listesi detay sayfasından senkronizasyonunu açtığı listeleri yönetim kartlarında ("Senkronizasyon Kuralları") görüntülüyor; ancak bu kartlarda ilgili çalma listesinin adı, kapak görseli (`cover art`) veya platform rozeti gibi tanımlayıcı hiçbir görsel/metinsel öğe bulunmuyor. Hangi kuralın hangi çalma listesine ait olduğu tamamen belirsiz kalıyor.
- **Beklenen Davranış:** 1. Her senkronizasyon kural kartında, ilgili çalma listesinin **resmi kapak görseli (thumbnail)**, **çalma listesi adı** ve varsa platform rozeti (Spotify vb.) net bir şekilde gösterilmelidir.
  2. Kart tasarımı, kullanıcının listede hangi kuralın hangi çalma listesini yönettiğini anında ayırt etmesini sağlayacak kimliksel bütünlüğe sahip olmalıdır.
- **Olası Kök Neden:** - Senkronizasyon kurallarını çeken frontend bileşeni (`SyncRulesCard` veya benzeri), veritabanındaki `auto_playlist_rules` tablosundan sadece kural meta verilerini (`rule_type`, `id` vb.) çekiyor; ilişkili çalma listesinin Spotify API / DB detaylarını (`name`, `image_url`) join etmiyor veya prop olarak aktarmıyor.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `auto_playlist_rules` sorgusu veya API endpoint'i, bağlı olduğu çalma listesinin metadata bilgilerini (`playlists` tablosu veya Spotify API cache üzerinden) dönecek şekilde genişletilsin.
  2. Senkronizasyon kural kartı bileşeni güncellenerek sol tarafa çalma listesi kapak görseli (varsayılan placeholder korumalı) ve yanına liste adı yerleştirilsin.

### 🐛 Hata Tespiti: Kişisel Bilgiler ve İlgi Alanları Ekranlarının Tasarım Yetersizliği & Modern Dating/Sosyal UX Eksikliği

- **Konum / Rota:** `/settings` veya kullanıcı profil düzenleme ekranları (`/profile/edit`)
- **Etkilenen Katman:** Frontend (UI/UX Design System · Sosyal Alışkanlık Katmanı)
- **Öncelik Seviyesi:** P1 - Yüksek (Kullanıcı Katılımı, Profil Zenginliği ve Sosyal Uyum Kusuru)
- **Gözlemlenen Davranış:** Görsellerde ve akışta görüldüğü üzere; kullanıcının müzik zevkini, kişisel bilgilerini ve ilgi alanlarını girdiği/düzenlediği ekranlar oldukça düz, yavan ve standart form elemanlarından ibaret duruyor. Modern sosyal/dating platformlarının (Bumble, Hinge vb. ilham alınabilecek UX kalıpları) sunduğu akışkan, görsel olarak zengin ve "kart/rozet tabanlı" deneyimden uzak; kullanıcıyı sıkıcı bir veri giriş formuna hapsediyor.
- **Beklenen Davranış:** 1. Profil ve kişisel bilgi düzenleme ekranları; modern sosyal uygulamaların sezgisel alışkanlık transferine uygun olarak yeniden tasarlanmalıdır.
  2. İlgi alanları, müzik türleri ve kişisel etiketler metin kutuları yerine interaktif, tıklanabilir **pill / rozet (chip) ızgaraları** şeklinde sunulmalıdır.
  3. Tasarım anayasasına (`sosyal-platform-kararlari.md`) tam uygun biçimde, müzik verisi ve kişisel ifadeler birer "kimlik aracı" gibi konumlandırılmalı; form alanları yerine zengin, estetik ve akışkan bir profil kalibrasyon deneyimi sağlanmalıdır.
- **Olası Kök Neden:** - Sayfa mimarisi ilk geliştirme aşamasındaki klasik CRUD form yapısıyla (`input`, `textarea`, düz listeler) bırakılmış; sosyal modülün gerektirdiği modern etkileşimli bileşenler (`TagSelector`, `InteractivePills`, `VisualCardPicker`) bu alanlara henüz uyarlanmamıştır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `/settings` ve profil düzenleme ekranlarındaki form bileşenleri incelensin; standart form girdileri yerine modern sosyal kart/rozet bileşenleri tasarlansın.
  2. Kullanıcının müzik odaklı ilgi alanlarını ve kişisel etiketlerini seçebileceği dinamik, dokunmatik dostu (44px hedef) bir etiket seçici (`Tag Selector Component`) entegre edilsin.
  3. Görsel hiyerarşi, Rosso'nun koyu Hi-Fi laboratuvarı ve sıcak müzik evi dengesine (`rosso-design-system.md`) uygun olarak yeniden optimize edilsin.

### 🐛 Hata Tespiti / Özellik Eksikliği: Veri Talep Et (GDPR/KVKK Export) ve 30 Günlük Hesap Silme & Kurtarma Akışı

- **Konum / Rota:** `/settings` (Ayarlar / Hesap Güvenliği ve Gizlilik)
- **Etkilenen Katman:** Frontend (Settings UI & Dialogs) & Backend (Worker Export Pipeline & Soft-Delete / Grace Period Mantığı)
- **Öncelik Seviyesi:** P1 - Yüksek (Yasal Uyumluluk, Kullanıcı Güveni ve Veri Yaşam Döngüsü)
- **Gözlemlenen Davranış:** 1. Ayarlar sayfasında "Verilerimi talep et" butonu henüz kullanıcıya uygun bir akış sunmamakta; verilerin toplanması, e-posta ile bildirim gönderilmesi ve ZIP/Export dosyasının iletilmesi süreci eksik.
  2. "Hesap sil" işlemi anlık olarak gerçekleşmekte veya güvenli bir uyarı/bekleme döngüsü içermemektedir. Kullanıcı yanlışlıkla sildiğinde verileri kalıcı olarak kaybetmektedir.
- **Beklenen Davranış:** 1. **Veri Talebi Akışı:** Kullanıcı "Verilerimi talep et" butonuna tıkladığında açılacak özel sayfada/modalda bilgilendirme yapılmalı, arka planda (Worker aracılığıyla) kullanıcının tüm verileri toplanıp ZIP formatında hazırlanmalı ve hazır olduğunda e-posta ile ekte (veya güvenli indirme bağlantısıyla) kullanıcıya gönderilmelidir. Kullanıcıya *"Verilerin hazırlanıyor, bitince seni bilgilendireceğiz, e-postanı kontrol etmeyi unutma"* bildirimi gösterilmelidir.
  2. **Güvenli Hesap Silme (30 Günlük Grace Period):** "Hesap sil" butonuna basıldığında detaylı uyarı panelleri ("Emin misiniz?", "Tüm müzik kimliğiniz askıya alınacak") gösterilmelidir. Hesap anında silinmemeli, `deleted_at` damgası atılarak **30 gün boyunca saklanmalıdır (Soft-Delete)**. 
  3. **Hesap Kurtarma Akışı:** Kullanıcı 30 günlük süre zarfında aynı bilgilerle tekrar giriş yapmaya çalışırsa, sistem hesabı askıdan kurtarma akışını tetiklemeli ve *"Bu sen misin? Bu hesabı seçerek devam etmek istiyor musun?"* adımıyla eski hesabına sorunsuzca kavuşmasını sağlamalıdır.
- **Olası Kök Neden:** - Veri export pipeline'ı (`export-zip-sistemi.md`) mevcut ancak kullanıcı arayüzü ile tam entegre bir talep tetikleyicisi ve bildirim mekanizması kurulmamış.
  - Veritabanında kullanıcı tablosunda soft-delete / 30 günlük zaman aşımı (`deletion_scheduled_at`) ve buna bağlı kurtarma/giriş kontrolü mantığı eksik.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/settings/` altına veri talep etme ve ilerleme durumunu gösteren özel bir alt sayfa/modal entegre edilsin.
  2. Python worker tarafına kullanıcı veri toplama ve e-posta ile ZIP gönderme tetikleyicisi bağlansın.
  3. Supabase veritabanı şemasına `deleted_at` / `deletion_scheduled_at` alanları eklenerek 30 günlük grace period kuralı tanımlansın ve login akışına hesap kurtarma kontrolü (`Account Recovery Guard`) eklensin.

### 🐛 Hata Tespiti: Ağır Tam Sayfa Yükleme (SSR Blocking), Eksik Parçalara Ayrılmış Mimari ve Akıllı Önbellekleme Kusuru

- **Konum / Rota:** Global Uygulama Mimarisi (Özellikle `/dashboard`, `/taste` ve `/playlists`)
- **Etkilenen Katman:** Frontend (React Suspense / Streaming SSR) & Backend / Veri Katmanı (RPC Aggregations & Caching)
- **Öncelik Seviyesi:** P0 - Kritik (Algılanan Performans ve Kullanıcı Deneyimi Tıkanıklığı)
- **Gözlemlenen Davranış:** Kullanıcı herhangi bir sayfaya tıkladığında, sayfanın içindeki tüm ağır veriler (yüz binlerce satırlık `play_events` analizleri, karmaşık JSON yükleri ve çoklu RPC çağrıları) sunucu tarafında tamamen bitene kadar sayfa bloke kalmakta; ekranda uzun süre genel bir sayfa yükleme (full-page loader / spinner) animasyonu oynamaktadır. Sayfanın ufak bir parçası bile geciktiğinde bütün sayfa kitlenmiş gibi hissedilmektedir.
- **Beklenen Davranış:** 1. **Parçalı Yükleme (Code Splitting & Suspense boundaries):** Sayfanın iskeleti ve hızlı yüklenen bileşenleri anında ekrana gelmeli, ağır veriler (grafikler, büyük listeler) kendi izole `Suspense` sınırları içinde bağımsız olarak yüklenmelidir.
  2. **İstemci/Sunucu Önbelleklemesi (Caching Strategy):** Sık değişmeyen veya geçmişe dönük istatistikler ve recap özetleri veritabanından her tıklamada sıfırdan hesaplanmamalı; Redis veya Supabase tarafında önbelleklenmeli (`React cache` / SWR / TanStack Query) veya materyalize özetler kullanılmalıdır.
  3. **Algılanan Performans (Perceived Performance):** Full-page spinner animasyonları yerine, tasarım anayasasına (§6) uygun olarak kademeli içerik yükleme (`skeleton shimmer`) ve akışkan parça gösterimi benimsenmelidir.
- **Olası Kök Neden:** - Next.js App Router sayfalarında `Promise.all` ile kritik ve ağır tüm veriler sayfa seviyesinde (Server Component içinde) bloklayıcı olarak (`await`) çağrılmakta, sayfa akışı parça parça stream edilmemektedir.
  - Veritabanı sorgularında ve RPC katmanlarında (`recap_listening_summary` vb.) aktif bir önbellek katmanı bulunmamaktadır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. Sayfalar (`dashboard`, `taste` vb.) Suspense sınırlarına (`<Suspense fallback={...}>`) bölünerek parça parça (incremental streaming) render edilecek şekilde refaktör edilsin.
  2. Ağır RPC hesaplamaları için React `cache` mekanizması veya Supabase query seviyesinde kısa süreli stale-while-revalidate önbellek katmanı eklensin.
  3. Tasarım anayasasındaki *"Skeleton, gerçek içeriğin iskeletini taklit etmeli, ortada dönen spinner olmamalı"* kuralı gereğince tüm yükleme durumları iskelet ekranlara dönüştürülsün.

### 🐛 Hata Tespiti: Dashboard Katmanlarında Zemin Baskınlığı, Ton Çökmesi ve Yetersiz Kart Kontrastı

- **Konum / Rota:** Global Dashboard Mimarisi (`/(dashboard)/*` — `/dashboard`, `/taste`, `/playlists`, `/settings` vb.)
- **Etkilenen Katman:** Design System (Semantic Color Tokens / Zemin ve Yüzey Kontrast Hiyerarşisi)
- **Öncelik Seviyesi:** P1 - Yüksek (Görsel Boğulma, Marka Estetiği ve Okunabilirlik İhlali)
- **Gözlemlenen Davranış:** Recap ve Journey gibi tam ekran anlatı sahnelerinin aksine, tüm Dashboard tabanlı kontrol panelleri sayfayı kaplayan ana zemin renginin (`--color-bg`, örneğin *Green Butter* temasında aşırı baskın soğuk yeşil) mutlak hâkimiyetine maruz kalmaktadır. Ön planda yer alan kartlar, sectionlar ve elementler (`--color-bg-elevated`) ile arka plan arasında yeterli ton ve kontrast farkı bulunmadığı için sayfa bütünüyle tek bir ana renge boğulmakta, kartlar zemin içinde kaybolup yassı ve soluk (kontrast yoksunu) görünmektedir.
- **Beklenen Davranış:** 1. Dashboard katmanındaki tüm paletlerde (özellikle Green Butter ve diğer temalarda), arka plan ile yükseltilmiş kart yüzeyleri (`--color-bg-elevated`) arasında net bir derinlik ve ton ayrışması sağlanmalıdır.
  2. Kartların arka plan tonu ve kenar çizgileri (`border-border`), zemin renginin boğucu baskınlığını kıracak, içeriği öne çıkaracak ve "Hi-Fi Veri Laboratuvarı" ciddiyetini hissettirecek optimum kontrast oranına (`WCAG AA` üstü) getirilmelidir.
- **Olası Kök Neden:** - Mevcut CSS değişkenlerinde (`globals.css`) `--color-bg` ve `--color-bg-elevated` token'larının ton değerleri birbirine çok yakın tanımlanmıştır (ör. Green Butter'da zemin `173°` tonundayken elevated yüzeyler yeterince ayrışmamaktadır).
  - Kart bileşenlerinde gölge (`box-shadow`), derinlik veya hafif şeffaflık/cam katmanları (`backdrop-blur` / border hiyerarşisi) zemin rengiyle bütünleştiği için kart sınırları erimektedir.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/globals.css` içerisindeki tüm paletlerin (`.palette-*`) `--color-bg` ve `--color-bg-elevated` token tonları gözden geçirilerek, kartların zemin üzerinde net bir şekilde "yüzmesini" sağlayacak ton kademesi (`tone shift`) artırılsın.
  2. Dashboard katmanındaki kart bileşenlerinin (`Card`, `BentoGrid` item'ları) border kalınlıkları ve opaklık değerleri, arka planın boğucu etkisini kıracak biçimde yeniden kalibre edilsin.

### 🐛 Hata Tespiti / UX Tasarım İhlali: Recap Arşiv Sayfasındaki Tekdüzelik ve "Derya Deniz" Listeleme Monotonluğu

- **Konum / Rota:** `/recap` (Recap Arşiv / Liste Sayfası)
- **Etkilenen Katman:** Frontend (Dashboard UI & Content Hierarchy / Visual Rhythm)
- **Priorite Seviyesi:** P2 - Orta (Kullanıcı Deneyimi, Akış Kalitesi ve Yorgunluk Hissi)
- **Gözlemlenen Davranış:** `/recap` sayfasına girildiğinde en üstte "Musical Journey" kartı, hemen altında "Recap'lerin Dinleme Özeti" başlığı, güncel recap'ler ("En Son" bölümü) ve ardından sonsuza kadar dikeyde uzanan devasa, birbirinin tıpkısının aynısı aylık/yıllık recap liste kartlarından oluşan "Arşiv" bölümü yer almaktadır. Kullanıcı için bu derya deniz liste görünümü son derece sıkıcı, tekrara dayalı ve yorucu bir deneyim yaratmaktadır.
- **Beklenen Davranış:** 1. Bir arşiv sayfası asla düz ve monoton bir dikey liste yığını olmamalıdır; Rosso’nun *"Wrapped bir parti, Rosso bir günlük"* felsefesine uygun olarak zamansal katmanlara ayrılmalıdır.
  2. Arşiv, hiyerarşik ve keşfedilebilir bir yapıya kavuşturulmalıdır: Örneğin en üstte son dönemin parlayan odak noktası, altında **Yıllık Arşiv Duvarı (Grid/Timeline Gallery)** ve daha aşağıda **Aylık Kronolojik Seçki (Kompakt Yatay Filmstrip veya Akordeon/Gruplanmış Yıl Akışı)** şeklinde yapılandırılmalıdır.
  3. Tekrarlayan kart görünümü kırılmalı; yıllık recap'ler imza poster kartları gibi daha büyük ve prestijli gösterilirken, aylık recap'ler daha zarif ve kompakt bir rozet/hatıra formatında sunulmalıdır.
- **Olası Kök Neden:** - `/recap` sayfasında tüm recap kayıtları tek bir `map` döngüsüyle arka arkaya aynı boyutta ve aynı şablonda (`Card` bileşeni) ekrana basılmaktadır; dönemsel önem farkı (aylık vs yıllık) UI boyutlandırmasına yansıtılmamıştır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/app/(dashboard)/recap/page.tsx` (veya ilgili liste bileşeni) yeniden yapılandırılsın.
  2. Sayfa yapısı **"Yıllık Dönemler" (Geniş / Poster Kartlar)** ve **"Aylık Arşiv" (Kompakt Gruplanmış Kütüphane Izgarası)** olmak üzere iki anlamlı görsel katmana bölünsün.
  3. Listeleme monotonluğunu kırmak için araya dönemsel ayırıcılar ve hafif edebi/zaman odaklı başlıklar (`docs/vision/yaratici-vizyon-ui-copy.md` §8 tonunda) eklensin.

### 🐛 Hata Tespiti: Recap Kartlarında Placeholder Görsel Sorunu ve Dashboard Genelinde Sanatçı/Şarkı Görsel Karışmaları (Asset Mismatch)

- **Konum / Rota:** `/recap` (Recap Kartları) ve Global Dashboard (`/dashboard`, `/taste`, `/playlists` vb.)
- **Etkilenen Katman:** Frontend (Image Asset Fallback & Caching Strategy) & Backend (Metadata Resolver / Spotify API ID Mapping)
- **Öncelik Seviyesi:** P1 - Yüksek (Görsel Bütünlük, Marka Kalitesi ve Veri Doğruluğu)
- **Gözlemlenen Davranış:** 1. Bazı Recap özetlerinde ve hikaye ekranlarında belirli sanatçı veya şarkı görselleri yüklenememekte ve doğrudan varsayılan placeholder (gri kutu/ikon) durumunda kalmaktadır.
  2. Dashboard genelindeki listelerde ve kartlarda (örneğin En Çok Dinlenenler veya Tür Haritası altındaki listelerde) şarkıların veya sanatçıların kapak görselleri birbirine karışıvermekte; yanlış sanatçıya ait görsel başka bir şarkının yanında eşleşmektedir.
- **Beklenen Davranış:** 1. Tüm recap ve dinleme kartlarında sanatçı (`artist_image_url`) ve şarkı kapak (`album_art_url`) görselleri eksiksiz çekilmeli; veri eksikliğinde veya yüklenme hatalarında estetik bir fallback mekanizması çalışmalıdır.
  2. Backend veri eşleme (mapping) sürecinde Spotify ID veya ISRC anahtarları üzerinden yapılan sorgularda cache veya state çakışmaları (`race condition`) önlenmeli, her şarkı/sanatçı kesinlikle kendi doğru görsel asset'i ile eşleşmelidir.
- **Olası Kök Neden:** - Recap worker tarafında veya frontend render döngüsünde Spotify API rate limit veya eksik metadata yüzünden görsel URL'leri `null` dönmekte, front-end ise bunu yönetememektedir.
  - Global listelerde `Promise.all` veya map döngülerinde index kayması (`key` prop çakışmaları veya asenkron state yarışları) nedeniyle yanlış görseller yanlış ID'lerin üzerine render olmaktadır.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. `src/components/recap/` ve global liste bileşenlerindeki görsel (`Image`) kaynakları incelensin; ID tabanlı kesin eşleme (`track.spotify_id` / `artist.id`) garantilensin.
  2. Backend recap payload üretim scriptlerinde eksik kalan sanatçı/şarkı görsel URL'leri için bir doğrulama ve onarım (backfill) rutini çalıştırılsın.
  3. Frontend tarafında `next/image` bileşenleri için robust bir `onError` fallback mekanizması kurularak kırık görsellerin placeholder'a düşmesi kontrollü hale getirilsin.

### 🐛 Hata Tespiti / Mimari İnceleme: Hesap Verileri ve Teknik Log ZIP Paketlerinin Entegrasyon Kalitesi ve Kullanım Alanlarının Netleştirilmesi

- **Konum / Rota:** Backend Worker Sistemi & Veri Mimarisi (`worker/` & Supabase DB)
- **Etkilenen Katman:** Backend (Python Worker Pipeline) & Data Architecture (Domain Mapping)
- **Öncelik Seviyesi:** P1 - Yüksek (Veri Doğruluğu, Mimari Bütünlük ve Kullanım Stratejisi)
- **Gözlemlenen Davranış:** Kullanıcıya ait `account data` (hesap bilgileri) ve `technical logs` (teknik loglar) ZIP dosyaları başarıyla worker sistemi tarafından işlenip veritabanına aktarılmış olmasına rağmen; bu iki büyük veri kaynağının kalitesinin nasıl denetleneceği, sistemin performansının ne düzeyde olduğu belirsizdir. Daha da önemlisi, bu ZIP paketlerinden gelen ham ve zengin verilerin uygulamanın hangi ekranlarında, hangi modellerde (Taste, Recap, Dashboard vb.) ve tam olarak nasıl kullanılacağına dair kesin ve bağlayıcı bir mimari karar henüz netliğe kavuşturulmamıştır.
- **Beklenen Davranış:** 1. **Worker Kalite Denetimi:** Python worker sisteminin ZIP'leri açma, parse etme ve DB'ye yazma aşamalarındaki hata toleransı, loglama kalitesi ve veri bütünlüğü raporlanmalı; eksik/hatalı eşleme olup olmadığı denetlenmelidir.
  2. **Kesin Kullanım Stratejisi (Data Mapping):** Hesap verileri ve teknik loglardan gelen istatistiklerin (dinleme alışkanlıkları, cihaz/oturum bilgileri, zaman damgaları) UI üzerinde nerelerde tüketileceği (örn. `/taste` zevk haritasında, `/settings` aktivite geçmişinde veya `/recap` derinlemesine analizlerinde) kesin kurallarla karara bağlanmalı ve dökümante edilmelidir.
- **Olası Kök Neden:** - Veriler ham olarak veritabanına aktarılmış ancak frontend tüketim katmanıyla (API endpoints & UI components) uçtan uca köprülenmemiştir.
  - Worker ingestion script'leri veri aktarımını tamamlasa da veri kalitesi testleri (data validation pipelines) eksiktir.
- **Aksiyon Önerisi (Cuma/Claude için):**
  1. Worker pipeline logları ve DB'ye aktarılan tablolar incelenerek parse kalitesi raporlansın.
  2. `account data` ve `technical logs` verilerinin hangi modüllerde (Örn: Profil zenginleştirme, chronotype analizi, hata takip/aktivite geçmişi) kullanılacağı mimari planda (`docs/plans/` veya `00-rosso-ana-plan.md`) net maddeler halinde bağlayıcı olarak tanımlansın.

# GÖREV PROMPTU: Zevkin (/taste) Sayfası Kimlik Section ve 3'lü Kart Yeniden Yapılandırması

## 1. Bağlam ve Sorun Tespiti
Mevcut `/taste` sayfasındaki "Kimlik" (Identity) bölümü ve kullanıcıya özel seçilen 3 dinamik kart masaüstünde (desktop) bento grid yapısı içinde **aşırı büyük kutular** olarak yerleşmekte, içindeki metinler ve görsel ögeler bu devasa alanın içinde küçük ve zayıf kalmaktadır. Bu durum, veri laboratuvarı ciddiyeti ile lüks anlatı hissini (`Spotify sana ne dinlediğini gösterir, Rosso ise bunu dinleyen insanı anlatır`) zedelemektedir.

## 2. Tasarım ve Mimari Kararları (Yapılacaklar)

### A. Konteyner ve Bento Yerleşimi
- **Tek Ana Plaket Mimarisi:** 3 kart birbirinden bağımsız devasa kutular olarak değil, `--color-bg-elevated` zeminli ve ince `--color-border` sınır çizgisine sahip **tek ve bütüncül bir ana kimlik konteyneri** içinde toplanacaktır.
- **İç Üçlü Sütun Yapısı (Inner 3-Column Grid):** Bu ana konteynerin gövdesinde, masaüstünde yan yana konumlanan **3 kompakt alt hücre** (örneğin Tür DNA'sı, Kronotip/Zaman Analizi, Vibe/Dönemsel İmza) yer alacaktır.
- **Tipografi Optimizasyonu:** Dıştaki devasa boşluk hissi giderildiği için iç tipografi bu kompakt hücre ölçeğine jilet gibi oturacak; başlıklar net bir hiyerarşiyle, alt metinler ise `Geist Mono tabular-nums` ile basılacaktır.

### B. Açılan Detay Paneli (Drawer / Overlay) Deneyimi
- Kullanıcı bu 3 mini alt karttan birine tıkladığında, ana kartın zemininden türeyen **yüksek blur'lu (`backdrop-blur-xl`) akıcı bir detay paneli (drawer)** açılacaktır.
- Panel, kuru bir "pop-up / modal" gibi değil; o katmanın derinlemesine hikâyesini, mini görsel dökümlerini ve metin parçacıklarını sunan sinematik bir yüzey olacaktır.

## 3. Kod ve Dosya Sınırları
- İlgili bileşenleri (`src/app/taste/` veya ilgili bento/identity bileşenleri altında) incele.
- Mevcut devasa bento grid yapılarını yukarıdaki **"Tek Ana Konteyner + Üçlü Kompakt Hücre"** mimarisine göre refaktör et.
- Tasarım anayasasına (`docs/design/dashboard-design.md`) ve token kurallarına sadık kal. Hardcoded stil veya renk kullanma.

## 4. Başarı Kriterleri
- [ ] Masaüstünde 3 kart tek bir ana konteyner içinde kompakt ve dengeli yan yana duruyor.
- [ ] İçerideki metinler küçüklük hissinden kurtulup kutu ölçeğiyle kusursuz bir hiyerarşi kuruyor.
- [ ] Kartlara tıklandığında akıcı ve şeffaf blur detay paneli açılıyor.
- [ ] `type-check`, `lint` ve `build` hatasız geçiyor.

# GÖREV PROMPTU: Zevkin (/taste) Sayfası Kimlik Bölümü ve Kronotip Kartı Optimizasyonu

## 1. Bağlam ve Tespit
Mevcut `/taste` sayfasındaki Kimlik section'ı ve kullanıcıya özel seçilen 3 dinamik kart, masaüstünde devasa boşluklar yaratan kutular halinde yerleşmekte; içerideki metinler ve görsel ögeler bu alanın içinde ezilmektedir. Ayrıca saat dilimi/kronotip kartındaki zaman aralığının dalgalanması ve renkli blok şeritlerinin aktif temanın renklerine (turuncu/yeşil vb.) bürünmesi veri laboratuvarı ciddiyetini bozmaktadır.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Bento Yerleşimi ve Konteyner Mimarisi
- **Tek Ana Plaket:** 3 kart birbirinden bağımsız devasa bento kutuları olarak değil, `--color-bg-elevated` zeminli ve ince `--color-border` sınır çizgisine sahip **tek ve bütüncül bir ana kimlik konteyneri** içinde toplanacaktır.
- **Üçlü İç Hücre Yapısı:** Bu ana konteynerin içinde masaüstünde yan yana konumlanan **3 kompakt alt hücre** (Tür DNA'sı, Kronotip/Zaman Analizi, Vibe vb.) yer alacaktır. İç tipografi bu kompakt ölçeğe göre optimize edilecektir.
- **Detay Paneli:** Bu kartlardan birine tıklandığında, ana kart zemininden türeyen yüksek blur'lu (`backdrop-blur-xl`) şeffaf bir detay paneli (drawer) açılacaktır.

### B. Kronotip / Zaman Aralığı Mimarisi
- **Zaman Aralığı:** Saat dilimi ve kronotip analizi, kullanıcının **tüm dinleme geçmişi** baz alınarak hesaplanacak ve sürekli anlık gürültü yaratmak yerine **aylık periyotlarla** arka planda güncellenecektir.
- **Monokrom Şerit Kuralı:** Kronotip kartındaki saat bloklarını/çubuklarını gösteren şeritler, aktif tema paletinden (Green Butter, Amber Dark vb.) bağımsız olarak kesinlikle **siyah-beyaz / antrasit monokrom tonlarda** (`--color-text-primary` ile `--color-bg-sunken` arası nötr tonlar) render edilecektir.

## 3. Kod ve Sınırlar
- İlgili `/taste` sayfası ve kimlik bento bilesenlerini incele.
- Hardcoded renk ve stil kullanma; tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Zevkin (/taste) Sayfası — Tür DNA'sı ve Kimlik Section Revizyonu

## 1. Bağlam ve Sorun Tespiti
`/taste` sayfasındaki Kimlik section'ı ve Tür DNA'sı bento kartları mevcut durumda şu majör sorunları barındırmaktadır:
- **Boyut ve Orantısızlık:** Masaüstünde kartlar devasa boşluklar yaratarak içeriği ezmektedir.
- **Zemin Sızması:** Yarı şeffaf (glassmorphism) yapılar nedeniyle tür kartlarının arkasından ana site zemin rengi (`--color-bg`) sızmakta, bu da tür renkleriyle karışarak dağınık ve çorba gibi bir görüntü yaratmaktadır.
- **Kronotip Veri ve Renk Tutarsızlığı:** Kronotip kartı anlık gürültüler üretmekte ve saat blokları aktif temanın renklerine (turuncu/yeşil vb.) bürünmektedir.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Kimlik Konteyneri ve 3'lü Bento Yapısı
- **Tek Ana Plaket:** 3 kart birbirinden bağımsız devasa bento kutuları olarak değil, `--color-bg-elevated` zeminli ve ince `--color-border` sınır çizgisine sahip **tek ve bütüncül bir ana kimlik konteyneri** içinde toplanacaktır.
- **İç Üçlü Hücre Sütunu:** Bu ana konteynerin gövdesinde, masaüstünde yan yana konumlanan **3 kompakt alt hücre** (Tür DNA'sı, Kronotip, Vibe vb.) yer alacaktır. İç tipografi bu kompakt ölçeğe göre optimize edilecektir.
- **Detay Paneli:** Kartlardan birine tıklandığında, ana kart zemininden türeyen yüksek blur'lu (`backdrop-blur-xl`) şeffaf detay paneli açılacaktır.

### B. Tür DNA'sı Renk Mimarisi (Seçenek 1 Onaylandı)
- **Arka Plan Sızmasına Son:** Tür kartları artık şeffaf kalıp arkadaki site zeminini sızdırmayacak; her tür kartı **kendi özel renk paletinden beslenen, hafif tonlu/dolu (solid-tinted) net bir zemin hücresi** olarak tasarlanacaktır. 
- Türün kendi rengi kutunun içinde dominant olacak, arkadaki ana zeminle asla çatışmayacaktır.

### C. Kronotip ve Zaman Aralığı Mimarisi
- **Veri Periyodu:** Zaman dilimi ve kronotip analizi anlık değişmeyecek, kullanıcının **tüm dinleme geçmişi** baz alınarak hesaplanacak ve **aylık periyotlarla** arka planda güncellenecektir.
- **Monokrom Şerit Kuralı:** Kronotip kartındaki saat bloklarını/çubuklarını gösteren şeritler, aktif tema paletinden bağımsız olarak kesinlikle **siyah-beyaz / antrasit monokrom tonlarda** (`--color-text-primary` ile `--color-bg-sunken` arası nötr tonlar) render edilecektir.

## 3. Kod ve Sınırlar
- İlgili `/taste` sayfası bileşenlerini incele.
- Hardcoded renk ve stil kullanma; tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Taste Sayfası — Kalıcı Kimlik Kartı Boyut ve Yerleşim Revizyonu

## 1. Bağlam ve Sorun Tespiti
`project-rosso.vercel.app_taste.jpg` ekran görüntüsünde görüldüğü üzere; üst kısımdaki **Kalıcı Kimlik / Neon Yolcusu** kartı masaüstünde (desktop) haddinden fazla büyük bir alan kaplamaktadır. Sol taraftaki 3D/progresif blur görsel dünyası harika çalışırken, sağ taraftaki metin alanı ("Senin Kimlik Kartın / Neon Yolcusu...") bu devasa kutunun içinde kaybolmakta, kartın etrafındaki boşluklar ve kenar detayları zayıf kalmaktadır.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Kalıcı Kimlik Kartı Orantı ve Layout Revizyonu
- **Boyut Optimizasyonu:** Kartın dikey ve yatay kapladığı alan (max-width / padding oranları) küçültülerek sayfayı domine eden devasa "hero" hissiyatından arındırılacak; daha kompakt, dengeli ve bento ızgarasıyla uyumlu bir ölçeğe çekilecektir.
- **İki Sütunlu Dengeli Kompozisyon:** Sol taraftaki progresif blur'lu görsel parça ile sağ taraftaki kimlik metinleri (`Neon Yolcusu` açıklamaları) arasındaki ağırlık dengelenecek; metnin kutu içinde kaybolması engellenerek tipografik hiyerarşi güçlendirilecektir.
- **Kenar ve Detay Zenginliği:** Kartın sınırları (`border`) ve arka plan derinliği (`--color-bg-elevated`), sadece boş bir kutu olmaktan çıkıp Rosso'nun lüks veri laboratuvarı kimliğini yansıtacak ince detay çizgileri ve mikro elementlerle zenginleştirilecektir.

## 3. Kod ve Sınırlar
- İlgili `/taste` sayfası kimlik bileşenini (`IdentityCard` veya benzeri hero bento) incele.
- Kartın grid/flex oranlarını masaüstü ekranlar için daraltarak daha derli toplu bir forma sok.
- Tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal, hardcoded renk kullanma.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Navbar ve Sağ Üst Toggle / Mod Mimarisi İyileştirmesi

## 1. Bağlam ve Tespir (Görsel Analiz)
Ekran görüntüleri (`image_149d23.png`, `image_149d42.png` ve mobil ekranlar) üzerinden yapılan incelemede navbar ve üst alanlarda şu kritik UX/UI sorunları görülmektedir:
- **Desktop Daraltılmış Navbar (Collapsed State):** Sidebar daraltıldığında üstteki "ROSSO" yazısı tamamen kaybolup sadece tek bir **"R"** harfine indirgenmekte; bu durum estetik durmamakta ve marka kimliğini zedelemektedir.
- **Mobil Sağ Üst Toggle Özelliği:** Sağ üstte ayarlar ikonunun solundaki toggle ile yapılan **date / müzik modu geçişi** (ve buna bağlı olarak navbardaki ikonların/sayfaların yer değiştirmesi) kullanıcı deneyimi açısından harika ve akıllıca bir etkileşim olarak onaylanmıştır, bu yapı korunup kusursuzlaştırılacaktır.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Desktop Sidebar / Navbar Çözümleri
- **"R" Harfi Problemine Çözüm:** Sidebar daraltıldığında (collapsed state) düzensiz bir "R" harfi göstermek yerine; ya ikonografiye uygun şık bir minimal amblem (ikonik Rosso logosu) entegre edilecek ya da daraltma davranışı tamamen gözden geçirilerek metnin ikonlarla uyumlu ölçeklenmesi sağlanacaktır.
- **İkon ve Metin Hiyerarşisi:** Genişletilmiş ve daraltılmış modlar arasındaki geçiş animasyonları pürüzsüz hale getirilecek, hover durumları netleştirilecektir.

### B. Mobil Üst Toggle ve Navigasyon Senkronizasyonu
- **Mod Değiştirici (Date / Müzik Toggle):** Sağ üst köşedeki toggle ile tetiklenen mod değişimi (tarih odaklı veriler ile müzik odaklı veriler arası geçiş), alt navbardaki sayfa dizilimini ve ikon setini anlık olarak güncellediği için bu akış korunacaktır. Bu geçiş sırasında olası layout sıçramaları (CLS) engellenecektir.

## 3. Kod ve Sınırlar
- İlgili `Sidebar`, `Navbar` ve mobil üst bar bileşenlerini incele.
- Hardcoded stil ve renk kullanma; tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Ayarlar Sayfası — Renk Paleti Çift Eklenme ve Kart Grid Bozulması Düzeltmesi

## 1. Bağlam ve Sorun Tespiti
`image_14f71d.png` ekran görüntüsünde açıkça görüldüğü üzere, Ayarlar sayfasındaki "Renk Paleti" bölümünde **"ROLAND & CLAY"** paleti yanlışlıkla iki kez eklenmiştir. Bu mükerrer veri girişi, grid yerleşimini bozarak 4'lü simetrik bento yapısını kaydırmış ve son kartın aşağıya tek başına sarkarak kart yapısını ve görsel dengesini zedelemesine neden olmuştur.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Mükerrer Veri Temizliği
- `settings` veya `theme` konfigürasyon dizisinden mükerrer (duplicate) olan "ROLAND & CLAY" tanımı tamamen kaldırılacak; her palet listede yalnızca bir kez yer alacaktır.

### B. Grid ve Kart Yapısının Onarımı
- Palet kartlarının yer aldığı flex/grid konteyneri (`grid-cols-4` veya responsive bento yapısı), toplam tekil palet sayısına (Yeşil Tereyağı, Kehribar Koyu, Monokrom, Roland & Clay = 4 adet) kusursuz uyum sağlayacak şekilde düzenlenecektir.
- Kartların alt alta kayması engellenerek simetrik ve hizalı bento görünümü garanti altına alınacaktır.

## 3. Kod ve Sınırlar
- Ayarlar sayfasındaki tema/renk paleti listesini oluşturan veri kaynağını ve bileşeni incele.
- Duplicate kaydı temizle, CSS grid/flex esnemelerini düzelt.
- Tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal; hardcoded değerler kullanma.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Admin Paneli Kapsamlı Altyapı, UI/UX ve Senkronizasyon İyileştirmesi

## 1. Bağlam ve Tespit
Admin paneli ekran görüntüleri (`project-rosso-admin-production.up.railway.app_admin...`) üzerinden yapılan detaylı incelemede, hem frontend arayüz hiyerarşisinde hem de backend/altyapı cron mimarisinde aşağıdaki kritik sorunlar tespit edilmiştir:
- **Worker Körlüğü:** `WORKER_URL` environment değişkeni eksik olduğu için sistem "BİLİNMİYOR Worker" hatası vermekte ve worker sağlığı denetlenememektedir.
- **Test ve Gerçek Veri Karışıklığı:** Kullanıcılar listesinde test verileri ile gerçek kullanıcılar birbirine girmekte, tabloda dinamik bir filtreleme eksik kalmaktadır.
- **Jobs Tablosu Taşması:** Jobs/İşler sayfasındaki dikey yığılma ve pagination olmaması ciddi bir UI/scroll problemine yol açmaktadır.
- **Railway Cron Eksikliği:** Platform senkronizasyonunda 8 worker servisinden cron'ların henüz Railway'e kurulmamış olması nedeniyle cron'lar "Hiç çalışmadı" durumundadır.
- **API Kota ve Rate-Limit Yükü:** Deezer ve Spotify tarafındaki 429 hataları/cezaları (örn. Deezer `genre_429`) admin panelinde net görünmekle birlikte manuel yönetim/temizlik akışları iyileştirilmelidir.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Altyapı ve Backend Düzeltmeleri
- **Worker Bağlantısı:** `WORKER_URL` çevresel değişkeni (env) railway/production ortamı için doğru şekilde tanımlanacak ve worker sağlık denetimi aktif hale getirilecektir.
- **Railway Cron Kurulumu:** Eksik platform senkron cron'ları (Spotify recently-played, playlist tazeleme, CRUD, YT Music beğeni/geçmiş, nightly_sync) Railway üzerinde planlanan sıraya göre devreye alınacaktır.
- **Test Verisi İzolasyonu:** Kullanıcılar tablosuna gerçek kullanıcılar ile "TEST VERİSİ" kayıtlarını ayıran dinamik bir filtre / toggle eklenecektir.

### B. Frontend ve Arayüz Optimizasyonları
- **Jobs Tablosu Sayfalama (Pagination):** Jobs ve log tablolarındaki dikey yığılmayı önlemek için sayfalama veya sonsuz kaydırma (infinite scroll) entegre edilecektir.
- **Admin Bento Hiyerarşisi:** Admin paneli sayfalarındaki kart ve tablo yerleşimleri Rosso'nun lüks ve kompakt bento tasarım anayasasına (`docs/design/dashboard-design.md`) uygun olarak hizalanacak, taşmalar giderilecektir.

## 3. Kod ve Sınırlar
- Admin paneli rotalarını, API endpoint'lerini ve ilgili frontend bileşenlerini incele.
- Hardcoded renk ve stillerden kaçınarak tasarım token'larını kullan.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Admin Kullanıcı Detay Sayfası UX/UI ve Yönetilebilirlik İyileştirmesi

## 1. Bağlam ve Tespit
Admin panelindeki kullanıcı detay sayfası (`/admin/users/[id]`) kullanıcının profilini, taste kriterlerini, top şarkılarını, rızalarını ve export geçmişini göstermek açısından zengin bir backend verisine sahiptir. Ancak frontend yerleşiminde dikey yığılmalar, tehlikeli şekilde konumlandırılmış onay mekanizmasız "Kullanıcıyı sil" butonu ve adminin kullanıcı üzerinde esnek işlem yapabilmesini (token yenileme, re-sync, rol yönetimi) sağlayacak aksiyonların eksik olduğu tespit edilmiştir.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Frontend ve Görsel İyileştirmeler
- **Bento & Kart Düzeni:** Sayfanın dikeyde aşırı uzamasını engellemek için iki sütunlu (two-column) esnek bento grid yapısına geçilecek; tür vektörleri ve top şarkılar tablosu Rosso'nun lüks veri laboratuvarı estetiğine uygun olarak optimize edilecektir.
- **Tehlikeli Aksiyon Güvenliği:** "Kullanıcıyı sil" ve "Keşiften gizle" gibi kritik butonlar ayrı bir tehlike bölgesi (`Danger Zone`) card'ına taşınacak ve tıklandığında yanlışlıkla silmeyi önlemek için **onay (confirmation) modalı** zorunlu kılınacaktır.

### B. Backend ve Yönetilebilirlik Yetenekleri
- **Admin Aksiyonları:** Yönetici bu sayfadan ilgili kullanıcının platform bağlantılarını (`spotify`, `yt_music`) manuel senkronize edebilecek (re-sync tetikleme) veya oturum/token durumlarını sıfırlayabilecek aksiyon butonlarına sahip olacaktır.

## 3. Kod ve Sınırlar
- İlgili admin kullanıcı detay bileşenini ve ilgili API rotalarını incele.
- Hardcoded renk ve stillerden kaçınarak tasarım anayasasına sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Landing Page (Ana Sayfa) UX/UI Revizyonu ve Görsel Ritim Optimizasyonu

## 1. Bağlam ve Sorun Tespiti
Mevcut landing page tasarımı (`project-rosso.vercel.app_.jpg`); tipografi, grid sistemi ve minimalist (spacing) yapısıyla çok güçlü (Linear, Vercel, Raycast çizgisi) bir iskelete sahiptir. Ancak "ürünü satma" ve "heyecan yaratma" konusunda şu kritik sorunları barındırmaktadır:
- **Müzik Kimliği Eksikliği:** İlk 5 saniyede ürünün bir müzik/veri analiz aracı olduğu hissedilmiyor; tasarım jenerik bir B2B SaaS veya Developer Tool kadar soğuk duruyor.
- **Monoton Görsel Ritim:** Sayfanın yukarıdan aşağıya tüm bölümleri aynı enerji seviyesinde (Normal -> Normal -> Normal). Bir landing page için elzem olan "WOW" anları eksik.
- **Boş Hero Bölümü:** Ekranın sağ tarafı tamamen boş; ürünün kendisi (recap/mockup) gösterilmiyor.
- **Sönük Wrapped/Recap Odak Noktası:** Ürünün asıl satma noktası olan "Wrapped" kısmı çok küçük ve sönük bırakılmış.
- **Hareketsiz Kartlar ve Zayıf CTA:** Özellik kartları Notion dokümanı gibi aşırı düz; 3 Adım bölümü basit bir liste gibi ve CTA/Footer kısmı final sahnesi olarak yetersiz.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Hero ve Müzik Kimliği
- **Görsel Odak (Hero Right):** Hero section'ın sağ tarafına ürünün gücünü gösteren büyük, canlı bir recap preview, floating cards (havada duran cam kartlar) veya iddialı bir mockup eklenecektir.
- **Müzikal Elementler:** Tasarıma Rosso'nun ruhunu yansıtacak şekilde albüm cover silüetleri, ince waveform (dalga formu) detayları veya istatistiksel mikro etkileşimler entegre edilerek "müzik" hissi güçlendirilecektir. (3 platform ikonları ve "98 milyon playlist", "7 yıllık geçmiş" gibi gerçek sayılar öne çıkarılacak).

### B. Dinamik Görsel Ritim ve Wrapped Vurgusu
- **"WOW" Section (Wrapped):** "Wrapped bir yılı gösterir, Rosso tüm geçmişini" argümanı landing page'in yıldızı yapılacaktır. 3-4 kartın stack (üst üste binme) şeklinde durduğu, vurucu istatistiklerin ("Gece 02:13", "Synthwave Romantiği") yer aldığı devasa ve dikkat çekici bir alana dönüştürülecektir.
- **Kartlar ve Timeline:** Özellik kartlarına küçük gradient line'lar veya mini mockup/görseller eklenecektir. "Üç adımda tamamlanır" kısmı düz bir listeden çıkarılıp, görsel bir timeline (`●────●────●`) veya devasa `01 02 03` tipografisiyle desteklenen bir akışa çevrilecektir.

### C. Güçlü CTA ve Footer
- **Final Sahnesi (CTA):** En alttaki CTA bölümünün arka planına blur efekti, recap kartı silüetleri veya sayfanın enerjisini zirvede bırakan bir derinlik eklenecektir. Footer daha belirgin ve kurumsal bir yapıya kavuşturulacaktır.

## 3. Kod ve Sınırlar
- İlgili landing page (`app/(marketing)/page.tsx` veya ilgili component'ler) mimarisini incele.
- Spacing ve tipografi kalitesini (8pt grid, temiz font hiyerarşisi) bozmadan yukarıdaki görsel eklentileri yap.
- Tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

# GÖREV PROMPTU: Auth / Giriş Ekranları (Login, Register, Reset) UX/UI ve Marka Kimliği Revizyonu

## 1. Bağlam ve Sorun Tespiti
Mevcut auth ekranları (giriş, kayıt, şifre sıfırlama); karanlık teması, hiyerarşisi ve tipografisiyle temiz dursa da Rosso'nun marka karakterini yansıtmaktan uzaktır ve "sıradan bir giriş sayfası" (generic auth page) hissi vermektedir:
- **Orantısızlık ve Boşluk:** 1440p ve üzeri çözünürlüklerde form kartı oyuncak gibi küçük kalmakta, sol taraftaki dev tipografiye rağmen ekranın %70'i boş ve cansız hissettirmektedir.
- **Tasarım Bütünlüğünün Bozulması:** "Şifremi unuttum" ekranında sol panel tamamen kaybolarak iki sütunlu layout bütünlüğünü bozmaktadır.
- **Zayıf UI Elementleri:** Altı çizgili input tasarımı, ürünün geneline hakim olan modern "bento/kart" stiline göre eski kalmaktadır. CTA butonları zayıftır ve sol üstteki logo markayı taşımakta yetersizdir.

## 2. Tasarım ve Mimari Kararları (Uygulanacak Kurallar)

### A. Layout ve Form Optimizasyonu
- **Ölçeklendirme:** Form kartı konteynerinin boyutu masaüstü görünümlerde (1440p+) %15-20 oranında büyütülecek, ekrandaki cılız duruşu giderilecektir.
- **Tutarlı İki Sütun:** "Şifremi unuttum" ekranı da dahil olmak üzere tüm auth akışları, sol panelin kaybolmadığı standart iki sütunlu (two-column) düzende tutulacaktır.

### B. Marka Kimliği ve "Rosso" Karakteri
- **Görsel Odak (Sol Panel):** Sol taraftaki statik dev yazının olduğu bölüme; markanın müzikal karakterini hissettirecek hafif animasyonlu bir recap kartı, veri görselleştirmesi veya albüm kolajı eklenecektir. Kullanıcı girişi yaparken "Rosso" dünyasına adım attığını hissetmelidir.
- **Logo Güçlendirmesi:** Sol üst köşedeki logonun/amblemin görünürlüğü ve etkisi artırılacaktır.

### C. Input ve CTA Modernizasyonu
- **Kart Tipi Inputlar:** Altı çizgili eski nesil inputlar kaldırılarak; landing page ve dashboard'daki tasarım diline uygun, belirgin border/radius değerlerine sahip dolgulu "kart stili" inputlara geçilecektir.
- **Vurucu CTA:** Giriş ve kayıt ol butonları (CTA), Rosso'nun marka rengiyle desteklenerek hiyerarşik olarak çok daha güçlü ve tıklanabilir bir forma sokulacaktır.

## 3. Kod ve Sınırlar
- İlgili `/login`, `/register` ve `/forgot-password` rotalarındaki sayfa ve form bileşenlerini incele.
- Hali hazırda başarılı olan tipografi ve karanlık tema (dark mode) dengesini bozmadan yukarıdaki yükseltmeleri yap.
- Tasarım anayasasına (`docs/design/dashboard-design.md`) sadık kal.
- Tip-check, lint ve build adımlarının hatasız geçtiğini doğrula.

ve jarvis kritik bir durum oldu 22 temmuz sabahı ve log kaydı yok.

sabah cursor ile yapılan birleştirme işleminde alt plan dosyalarının içeriklerinin bir kısmı ana plana aktarılırken kayboldu veya dosyalar silindi. Lütfen git log geçmişini inceleyerek son birleştirmeden önceki alt plan dosyalarımı (docs/plans/ altındaki eski planları) orijinal içerikleriyle birlikte docs/archive/ veya ilgili klasörlerine geri yükle, ardından 00-rosso-ana-plan.md dosyasını bu eksiksiz bağlamla yeniden senkronize et.

🚀 Önerilen PROJE UYGULAMA VE REFAKTÖR PLANI bu şekilde jarvis
1. Katman: Altyapı, Performans ve Sistem Sağlığı (Core & Backend)
Önce uygulamanın çalışma performansını, sayfa yüklemelerini ve admin/worker iletişimini düzeltiyoruz.

Ağır Tam Sayfa Yükleme (SSR Blocking), Eksik Parçalara Ayrılmış Mimari ve Akıllı Önbellekleme Kusuru

Admin Paneli Altyapı ve Backend Düzeltmeleri (WORKER_URL, Railway cron kurulumları, test verisi izolasyonu)

Veri Talep Et (GDPR/KVKK Export) ve 30 Günlük Hesap Silme & Kurtarma Akışı

Hesap Verileri ve Teknik Log ZIP Paketlerinin Entegrasyon Kalitesi ve Kullanım Alanlarının Netleştirilmesi

2. Katman: Global UI, Dış Yüzey ve Auth (Landing & Layout)
Kullanıcının ilk karşılaştığı dış katmanları, giriş akışlarını ve global navigasyonu hizalıyoruz.

Landing Page (Ana Sayfa) Revizyonu:

Hero ve Müzik Kimliği

Dinamik Görsel Ritim ve Wrapped Vurgusu

Güçlü CTA ve Footer

Auth Ekranları (Login, Register, Reset) Revizyonu:

Layout ve Form Optimizasyonu

Marka Kimliği ve "Rosso" Karakteri

Input ve CTA Modernizasyonu

Global Navigasyon ve Sidebar:

Desktop Sidebar / Navbar Çözümleri ("R" logosu ve daralma davranışları)

Mobil Üst Toggle ve Navigasyon Senkronizasyonu

Dashboard Katmanlarında Zemin Baskınlığı, Ton Çökmesi ve Yetersiz Kart Kontrastı

3. Katman: Ana Dashboard ve Sistem Bileşenleri
Dashboard'daki merkezi bilgi akışını, filtreleri ve zaman göstergelerini netleştiriyoruz.

Dashboard "Son Güncelleme" Etiketinde Metrik Karışıklığı (Last Play Event vs Last Sync / Refresh Time)

Dashboard "Dinlemelerim & En Çok Dinlenen" Alanında Filtre Gecikmesi, Skeleton Eksikliği ve Bütünlük Kopukluğu

Bileşen Değişimi & Yaratıcı Bento Kart: "Platform Dağılımı" Kartı Yerine "Müzikal Saat / Günlük Ritim" (Chronotype) Kartı Entegrasyonu

Dashboard Sayfalarında "Ayarlar İkonu" Kaynaklı Üst Alan Offset ve Hizalama Kusuru

4. Katman: Zevkin (/taste) Sayfası & Kimlik Mimarisi
Taste sayfasındaki kart oranlarını, renk sızmalarını ve bento hücrelerini düzenliyoruz.

Kalıcı Kimlik Kartı Orantı ve Layout Revizyonu

Kimlik Konteyneri ve 3'lü Bento Yapısı:

Konteyner ve Bento Yerleşimi (Tek ana plaket + 3 iç hücre)

Açılan Detay Paneli (Drawer / Overlay) Deneyimi

Tür DNA'sı Renk Mimarisi (Seçenek 1 - Dolu Renk Hücreleri)

Kronotip ve Zaman Aralığı Mimarisi (Tüm zamanlar verisi + Aylık güncelleme + Monokrom şerit)

5. Katman: İkincil Sayfalar ve İçerik Yönetimi
Diğer detay sayfalarındaki görsel celtsizlikleri ve responsive kısıtları çözüyoruz.

Şarkı ve Sanatçı Detay Sayfalarında Hardcoded "Geri Dönüş" Navigasyonu

Şarkı Detay Sayfasındaki "Dinleme Ritmin" Grafik Kısıtı ve Sabit Zaman Ölçeği Problemi

Sabitlenmiş Liste Kartı Boyut Değişimi Kaynaklı Bento Izgara Boşluğu ve Asimetri

Çalma Listeleri Sayfasında "Sıralama" Menüsü Üst Boşluk Eksikliği ve Çift Divider Çakışması

Çalma Listesi Detay Sayfası (Playlist Detail) Hero Alanı ve Kapak Görseli Celtsizliği

Otomasyonlar Sayfası (Automations) — Grid Boşluk Eksikliği ve Kontrast Zayıflığı

Senkronizasyon Kuralları Kartlarında Playlist Kimliği ve Kapak Görseli Eksikliği

6. Katman: Recap, Profil, Ayarlar ve Admin İnce İşçiliği
Kullanıcı profili, ayarlar, recap arşivleri ve admin detay sayfalarını finalize ediyoruz.

Devam Eden Dönem İçin Erken Recap Üretimi ve Tetikleme Mantığı Kusuru

Recap Arşiv Sayfasındaki Tekdüzelik ve "Derya Deniz" Listeleme Monotonluğu

Recap Kartlarında Placeholder Görsel Sorunu ve Asset Mismatch Problemleri

Ayarlar Sayfası Mükerrer Veri Temizliği (Roland & Clay) ve Grid Onarımı

Ayarlar Sayfası "Hesap Özeti" Mimarisi & Profil Paylaşım Butonu Konumlandırması

Kişisel Bilgiler ve İlgi Alanları Ekranlarının Tasarım Yetersizliği & Modern Social UX Entegrasyonu

Admin Paneli Frontend / Backend İyileştirmeleri:

Admin Kullanıcı Detay Sayfası Frontend & Görsel İyileştirmeler

Admin Kullanıcı Detay Sayfası Backend & Yönetilebilirlik Yetenekleri (Danger Zone / Re-sync)
