ISSUE 1 PROMPT:
# GÖREV: Dashboard "Your Listenings" Performans & Anlık Geçiş (0ms) Optimizasyonu

## 1. Sorun Teşhisi & Mimari Darboğazlar
Kullanıcı Dashboard üzerindeki "Your Listenings" bölümünde zaman periyodu değiştirdiğinde (week/month/year/alltime) veya artist/song sekmesini toggle ettiğinde ciddi donma ve yavaşlık hissetmektedir:

1. **`searchParams` ve Tüm Sayfanın Re-render Olması Tuzağı (`page.tsx` & `period-selector.tsx`):**
   - `PeriodSelector` bileşeni `router.push('/dashboard?period=...')` çalıştırdığında Next.js App Router tüm `DashboardPage` Server Component ağacını baştan render eder.
   - Sadece alttaki 5 şarkılık listenin değişmesi gerekirken sistem; `getDashboardStats`, `getRecentActivity`, `getLatestMonthlyRecap`, `getLatestYearlyRecap`, `playlists`, `platform_connections`, `getTasteProfile` ve `InsightsRow` Suspense sınırını gereksiz yere baştan sorgular. 
   - `period-selector.tsx` içindeki `useTransition` bu ağır sunucu cevabını beklerken arayüzü `isPending` durumuna sokup kilitler (500–800ms gecikme).

2. **İstemci Önbelleği (Client Cache) ve Pre-fetching Yokluğu:**
   - İzinli periyotların (week, month, year, alltime) 5'er satırlık verisi açılışta istemciye toplu beslenmez veya arka planda prefetch edilmez.
   - Her tıklamada Supabase'e 3 ayrı canlı RPC (`recap_top_tracks`, `recap_top_artists`, `recap_listening_summary`) fırlatılır.

3. **Motion / DOM Layout Kilitlenmesi (`listenings-content.tsx` & `top-list.tsx`):**
   - `listenings-content.tsx` içindeki `<AnimatePresence mode="wait">` eski DOM çıkış animasyonunu tamamlamadan yeni içeriği basmayarak yapay gecikme üretir.
   - `top-list.tsx` içinde track/artist toggle edildiğinde `<LayoutGroup>` ve her satırdaki `<motion.li layout>` 10 DOM elemanının koordinatlarını JS ana thread'inde yeniden hesaplayarak mikro takılmalara yol açar.

---

## 2. İlgili Dosyalar & Yapılacak Değişiklikler

### A. `src/app/(dashboard)/dashboard/page.tsx`
- **Sorun:** Sayfa yalnızca URL'deki aktif periyodun verisini çeker; URL parametresi her değiştiğinde tüm sayfa yeniden yüklenir.
- **Düzeltme:** 
  - `allowedPeriods` içindeki tüm dönemlerin (`week`, `month` vb.) 5'er track/artist özet verisini sayfa açılışında tek bir `Promise.all` ile paralel topla. (4 dönemin toplam payload'ı yalnızca ~4 KB'dır).
  - Toplanan bu veriyi `initialDataByPeriod` nesnesi olarak istemci bileşenine aktar.
  - Sayfa seviyesindeki `searchParams` bağımlılığını listenings alanı için birincil veri kaynağı olmaktan çıkar (varsayılan başlangıç dönemini belirlemesi yeterlidir).

### B. `src/app/(dashboard)/dashboard/listenings-content.tsx`
- **Sorun:** Pasif bir gösterim bileşenidir, kendi dönem state'ini yönetmez, `mode="wait"` ile render'ı kilitler.
- **Düzeltme:**
  - `listenings-content.tsx` (veya PeriodSelector'ı da içine alan bir sarmalayıcı istemci bileşeni) aktif dönem state'ini (`selectedPeriod`) yerel React state'i olarak yönetsin.
  - Üstten gelen `initialDataByPeriod[selectedPeriod]` verisini doğrudan kullansın. Periyot değiştiğinde ağa sıfır istek gitsin, geçiş 0 ms (anlık) olsun.
  - `<AnimatePresence mode="wait">` yerine `mode="popLayout"` kullan veya çıkış animasyonu beklemesini kaldır; yalnızca yumuşak bir CSS/motion opacity geçişi sağla.

### C. `src/components/recap/period-selector.tsx`
- **Sorun:** `onChange` yoksa doğrudan `router.push` ile sayfa navigasyonu yapar.
- **Düzeltme:**
  - Eğer bir `onChange` callback'i verilmişse sayfa navigasyonunu tamamen atla, doğrudan yerel state'i güncelle.
  - İsteğe bağlı olarak URL'i sayfa re-render'ı tetiklemeden `window.history.replaceState` ile senkron tut.

### D. `src/components/recap/top-list.tsx`
- **Sorun:** Track/Artist toggle'ında `<LayoutGroup>` layout projeksiyonları ana thread'i yorar.
- **Düzeltme:**
  - `<LayoutGroup>` ve her satırdaki ağır `layout={!reduced}` kuralını kaldır.
  - Liste geçişini basit bir CSS fade veya hafif Framer Motion `opacity` geçişiyle çöz; DOM elemanlarının boyut/konum hesaplama yükünü sıfırla.

---

## 3. Kod Kalite ve Doğrulama Standartları
- **Next.js & React Standartları:** Server ve Client Component sınırları kesinlikle korunmalı, 'use client' yönergeleri doğru yerde kalmalı, React hydration mismatch yaratılmamalıdır.
- **Sıfır Ağ Maliyeti:** Dashboard içinde week -> month -> year sekmelerine basıldığında Chrome DevTools Network sekmesinde yeni hiçbir sunucu/RPC isteği tetiklenmemeli; içerik anında (0 ms) değişmelidir.
- **Apple Design & Motion İlkeleri:** Sadece buton indicator'ı (`layoutId="activePill"`) akıcı spring animasyonunu korumalı; veri satırları görsel zıplama olmadan anında boyanmalıdır.
- **Doğrulama Adımları:**
  1. `npm run type-check` -> 0 hata.
  2. `npm run lint` -> 0 hata.
  3. `npm run test` -> Tüm testler PASS olmalı.
  4. `npm run build` -> Başarılı derlenmeli.

---

ISSUE 2 PROMPT:
Tespit Edilen Darboğazlar:Dashboard Layout İçindeki Bloklayıcı Sıralı Bekleme (layout.tsx):Kullanıcı Dashboard, Taste veya Journey arasında her gezindiğinde layout seviyesinde await recoverIfSelfDeleted(user.id) sıralı (serial) olarak bekleniyor. Bu bitmeden alttaki Promise.all başlamıyor.  Alttaki Promise.all içinde ise her sayfa geçişinde getMyMainPhotoUrl, getPhaseState, shouldShowPhasePanel, getUnreadMessageCount ve getDashboardAlerts olmak üzere 5 ayrı ağ/DB çağrısı yapılıyor. Bunlar React Server Cache (cache()) ile sarılmadıysa her rota değişiminde layout TTFB'sine doğrudan 100-250ms ekliyor.  CoverArt Client-Side Batching & IntersectionObserver Yükü (cover-art.tsx):src sunucudan hazır gelmediğinde (Dashboard listeleri, Taste vb.) her bir görsel için istemcide IntersectionObserver kuruluyor.  Görseller ekrana girdiğinde requestTrackImages fonksiyonu 40 ms pencerede birikip /api/images/tracks?ids=... çağrısı yapıyor. Eğer DB'de yoksa tek tek /api/images/track/[id] endpoint'ine düşüyor.  Sayfada 20-30 parça listelendiğinde tarayıcı aynı anda onlarca fetch ve re-render tetikliyor; kapaklar geç boyanırken ana thread script evaluation ile şişiyor. Sunucu tarafında image_url'in join edilip CoverArt'a doğrudan src verilmesi bu ağ trafiğini tamamen sıfırlıyor.  Taste Sayfasının DCL Gecikmesi (2226 ms) ve 6'lı Paralel Sorgu Yükü (taste/page.tsx):Taste sayfası açılırken aynı anda 6 ağır analitik fonksiyonu Promise.all ile koşturuyor (getTastePackage, getListeningYearRange, getTasteProfile, getTopStrips, getInferencesComparison, getCuratorBehavior).  Özellikle getTopStrips (son 60 günün dinlemelerini hesaplayan RPC) ve getCuratorBehavior (L3 kullanıcıları için ekleme/silme oranları) veritabanı disk/CPU okuması yaptığından DCL süresini 2 saniyenin üzerine fırlatıyor. Katman 3 kartları (Ayna Tezatı, Küratör Titizliği) Suspense ile ayrıştırılmadığı için sayfanın ilk HTML'ini kilitliyor.  Journey Sayfasında Senkron Blokaj (journey/page.tsx):JourneyView dinamik import edilmesine rağmen, üstündeki getJourneyArc, getJourneyYearsPackage, getTasteProfile ve getCarSessionsSummary çağrıları tek bir bloklayıcı Promise.all içinde bekleniyor. Yılların kapak paketleri (covers_per_year=12) ve sürüş hafızası tamamlanmadan sayfa iskeleti dahi boyanamıyor.  

# GÖREV: Dashboard Shell, CoverArt Pipeline, Taste ve Journey Sayfa Yükleme Optimizasyonu

## 1. Sorun Teşhisi & Mimari Darboğazlar
Web uygulamasında sayfalar arası geçişlerde ve Taste/Journey rotalarında hissedilen hantallık için 4 ana neden tespit edilmiştir:

1. **Dashboard Layout Sıralı Blokajı (`src/app/(dashboard)/layout.tsx`):**
   - `recoverIfSelfDeleted(user.id)` çağrısının `await` ile sıralı beklenmesi ana layout render'ını geciktirmektedir.
   - Layout seviyesindeki 5 paralel çağrı (`getMyMainPhotoUrl`, `getPhaseState`, `shouldShowPhasePanel`, `getUnreadMessageCount`, `getDashboardAlerts`) her sayfa geçişinde yeniden tetiklenmektedir. React `cache()` ile istek içi tekilleştirme ve hafifletme gereklidir.

2. **CoverArt İstemci Ağ & Observer Baskısı (`src/components/media/cover-art.tsx`):**
   - Şarkı/sanatçı listelerinde `src` prop'u eksik olduğunda istemci tarafında IntersectionObserver ve çoklu `/api/images/...` fetch döngüleri tetiklenmekte, DOM boyanması gecikmektedir.
   - Veri katmanlarında (`engine.ts`, `taste-profile.ts` vb.) görsel URL'lerinin (`image_url`) sunucuda join edilip doğrudan `CoverArt`'a `src` olarak geçilmesi sağlanmalıdır. `src` geldiğinde observer ve ağ işleri tamamen atlanmaktadır.

3. **Taste Sayfası DCL Tıkanması (`src/app/(dashboard)/taste/page.tsx`):**
   - Sayfa açılışında 6 ağır analitik ve L3 sorgusu tek bir `Promise.all` havuzunda beklenmekte, DCL süresi 2226 ms'ye çıkmaktadır.
   - Katman 3 Bento kartları (`inferences`, `curator`) ve alt bölümler bağımsız `<Suspense>` sınırlarına alınmalı, üst kimlik sahnesi (Hero + VibeCard) kullanıcıya anında ulaştırılmalıdır.

4. **Journey Sayfası Veri Havuzu (`src/app/(dashboard)/journey/page.tsx`):**
   - `getJourneyArc`, `getJourneyYearsPackage` ve `getCarSessionsSummary` çağrıları tüm geçmişi taradığı için ilk boyamayı bekletmektedir.
   - Zaten dinamik yüklenen `JourneyView` bileşeni için veri akışının optimize edilmesi gerekmektedir.

---

## 2. Yapılacak Değişiklikler ve İyileştirmeler

### A. `src/app/(dashboard)/layout.tsx`
- `recoverIfSelfDeleted(user.id)` çağrısını bloklayıcı olmaktan çıkarıp altındaki `Promise.all` havuzuna dahil et veya fire-and-forget çalıştır.
- Layout seviyesindeki okuma yardımcılarının (`getUnreadMessageCount`, `getDashboardAlerts`, `getMyMainPhotoUrl`) React `cache()` mekanizmasıyla sarıldığını doğrula; sayfa gezinmelerinde gereksiz DB turunu önle.

### B. `src/components/media/cover-art.tsx` & Veri Sağlayıcılar
- Listeleri besleyen fonksiyonların (`getTopTracks`, `getTopStrips` vb.) veritabanından `image_url` alanını hazır getirdiğinden emin ol.
- `CoverArt` bileşeninde `src` dolu geldiğinde devreye giren hızlı yolun (`loading="eager"`, `fetchPriority="high"`, sıfır ağ isteği) Taste ve Journey listelerinde de eksiksiz kullanıldığını teyit et.

### C. `src/app/(dashboard)/taste/page.tsx`
- Ağır L3 verilerini (`getInferencesComparison`, `getCuratorBehavior`) sayfanın ilk yükleme yolundan ayır; bu bölümleri ayrı bir async bileşen haline getirerek `<Suspense fallback={...}>` içine al.
- Sayfanın ilk ekranında görünen `IdentityHero` ve `VibeCardArt`'ın sıfır gecikmeyle (LCP < 800ms) render edilmesini sağla.

### D. `src/app/(dashboard)/journey/page.tsx`
- `getCarSessionsSummary` gibi ikincil L3 verilerini ana Promise.all havuzundan ayırarak sayfa açılış TTFB'sini düşür.

---

## 3. Kod Kalite ve Doğrulama Standartları
- **Sıfır Regresyon:** Bento ızgaraları, kilitli önizleme şablonları (LockedPreview) ve Apple Design cam görsel hiyerarşisi bozulmamalıdır.
- **SSR & Suspense Güvenliği:** Sunucu bileşeni sınırları ve streaming fallback'leri doğru yerleştirilmeli, layout shift (CLS) oluşmamalıdır.
- **Doğrulama Adımları:**
  1. `npm run type-check` -> 0 hata.
  2. `npm run lint` -> 0 hata.
  3. `npm run test` -> Tüm testler PASS olmalı.
  4. `npm run build` -> Başarılı derlenmeli.

---

ISSUE 3 PROMPT:
# GÖREV: CSP Nonce/Direktifleri, Vercel Toolbar Exception ve Preload Uyarılarının Onarımı

## 1. Sorun Teşhisi & Kök Nedenler
Tarayıcı konsolunda tespit edilen ve sayfa akışını bozan 4 kritik hata bulunmaktadır:

1. **Runtime TypeError (`isFeatureEnabled`):**
   - Vercel Toolbar veya Feature Flags istemci script'i, context/sağlayıcı undefined iken `isFeatureEnabled` okumaya çalışarak JS thread'ini patlatmaktadır. 
   - Canlı/üretim ortamında veya Vercel Toolbar kapalıyken bu script'in render edilmesi engellenmeli, koruyucu opsiyonel zincirleme (`?.`) ve ortam kontrolü (`process.env.NODE_ENV === 'development'`) eklenmelidir.

2. **CSP `frame-src` ve `connect-src` Eksikliği (`src/lib/security/csp.ts`):**
   - `frame-src` belirtilmediği için `default-src 'self'` fallback'e düşmekte ve `https://vercel.live/` iframe'i engellenmektedir.
   - Canvas/WebGL efektlerinin kullandığı `data:` URI bağlantıları `connect-src` içinde tanımlı olmadığı için bloke olmaktadır.

3. **Gereksiz CSS Preload Kuyruğu:**
   - Navigasyon bileşenlerinde ve sayfa içi linklerde aşırı agresif preload yapıldığı için tarayıcı 15 adet CSS chunk'ını erkenden indirip kullanmadığı için uyarı fırlatmakta ve bant genişliğini tüketmektedir. `prefetch={false}` disiplini kontrol edilmelidir.

---

## 2. Yapılacak Değişiklikler

### A. `src/lib/security/csp.ts`
- `buildCspHeader` veya CSP direktif nesnesine:
  - `frame-src 'self' https://vercel.live;` direktifini açıkça ekle.
  - `connect-src` direktifine `data:` ve `https://vercel.live` kaynaklarını ekle (`connect-src 'self' https://*.supabase.co wss://*.supabase.co data: https://vercel.live;`).

### B. Vercel Toolbar & Layout Kontrolü (`src/app/layout.tsx`)
- Vercel Toolbar bileşeni (`<VercelToolbar />`) varsa, yalnızca geliştirme ortamında veya açık bayrakla render edilmesini sağla (`process.env.NODE_ENV === 'development' && <VercelToolbar />`).
- `isFeatureEnabled` çağrısının yapıldığı yerde güvenli denetim sağla, undefined nesne üzerinden fonksiyon çağrısını engelle.

### C. Link Prefetch Ayarları (`src/components/nav/` & Dashboard)
- Ana menü ve dashboard içindeki ikincil sayfa bağlantılarında görünür alanda (viewport) olmayan rotaların gereksiz CSS chunk indirmesini önlemek için `<Link prefetch={false}>` kullanımını normalize et.

---

## 3. Kod Kalite ve Doğrulama Standartları
- **Konsol Temizliği:** Tarayıcı konsolunda hiçbir kırmızı CSP ihlali, unhandled TypeError veya sarı link preload uyarısı kalmamalıdır.
- **Güvenlik Disiplini:** CSP nonce mekanizması korunmalı, `unsafe-inline` açığı verilmemelidir.
- **Doğrulama Adımları:**
  1. `npm run type-check` -> 0 hata.
  2. `npm run lint` -> 0 hata.
  3. `npm run test` -> Tüm testler PASS olmalı.
  4. `npm run build` -> Başarılı derlenmeli.

---

ISSUE 4:

ilk önce C:\Users\ts\Desktop\Coding\project-rosso\project-rosso\docs\plans\taste-all.har dosyasını incele burda pek çok kritik hatanın kök nedeni yatıyor olmalı. 

ilk tespit ettiklerim doğrultusunda;
# GÖREV: Artist Toggle Gecikmesinin (1.2s) Sıfırlanması & Sanatçı Görsellerinin Hazır Beslenmesi

## 1. Sorun Teşhisi & Kök Nedenler
Network HAR analizi, "Your Listenings" bölümünde "Artist" sekmesine tıklandığında arayüzün 1.2 saniye donduğunu ve 5 ayrı `/api/images/artist?name=...` isteğinin her birinin 1100–1217 ms sürdüğünü kanıtlamıştır:

1. **İstemcide Ağ Çağrısı Tetiklenmesi (`src/components/recap/top-list.tsx`):**
   - Sanatçı satırlarına `image_url` prop'u sunucudan boş/null geldiği için `CoverArt` bileşeni lazy yola düşmekte ve 5 sanatçı için ayrı ayrı client-side fetch tetiklemektedir.
2. **`route-artist.ts` İçindeki Çift Dış API Zinciri (`src/app/api/images/artist/route.ts`):**
   - Sanatçı görseli için veritabanında önbellek yoksa, rota önce `/v1/tracks/{id}` ardından `/v1/artists/{id}` olmak üzere Spotify'a iki sıralı dış API isteği atmakta ve yanıt süresi 1.2 saniyeye fırlamaktadır.
3. **Sunucu Tarafında Hazır Veri Eksikliği (`src/lib/analytics/engine.ts`):**
   - `getTopArtists` fonksiyonu kullanıcının top 5 sanatçısını çekerken `artists` tablosundan veya Spotify kataloğundan `image_url`'i bağlamamakta, işi istemciye bırakmaktadır.

---

## 2. Yapılacak Değişiklikler ve İyileştirmeler

### A. Sunucuda Sanatçı Görsellerini Hazır Getirme (`src/lib/analytics/engine.ts`)
- `getTopArtists` fonksiyonunun döndürdüğü sanatçı listesi için:
  - Top 5 sanatçının adları üzerinden doğrudan `artists` tablosundaki `image_url` kolonunu tek bir toplu sorgu (`supabase.from('artists').select('name_normalized, image_url').in(...)`) ile eşleştir.
  - Eşleşen görselleri `image_url` alanına yazarak istemciye (`topArtists`) hazır olarak teslim et.
  - Bu sayede `top-list.tsx` içindeki `CoverArt` bileşenine `src` dolu gidecek; `IntersectionObserver` ve `/api/images/artist` ağ istekleri tamamen atlanarak sanatçı geçişi **0 ms (anlık)** olacaktır.

### B. Sanatçı Görseli Önbellek ve Toplu Çözümleme (`src/app/api/images/artist/route.ts`)
- Eğer istemci yine de bu rotaya düşerse:
  - `artists` tablosunda `image_url` kontrolü yapıldıktan sonra Spotify'a gitmeden önce, bellekte (in-memory LRU veya KV) kısa süreli bir çözümleme önbelleği kullan.
  - Dış Spotify çağrısı tamamlandığında `cacheArtistImageInBackground` çağrısının arka planda `artists` tablosuna `image_url`'i kalıcı olarak yazdığından emin ol.

### C. İstemci Toggle Geçişi (`src/components/recap/top-list.tsx`)
- `TopList` bileşeninde track ve artist listeleri arasındaki geçişin yerel React state ile yapıldığını, `src` dolu olduğunda hiçbir network waterfall oluşmadığını doğrula.

---

## 3. Kod Kalite ve Doğrulama Standartları
- **Sıfır Ağ Maliyeti:** Dashboard içinde "Track" -> "Artist" toggle'ına basıldığında Chrome DevTools Network sekmesinde yeni hiçbir `/api/images/artist` isteği tetiklenmemeli, sanatçı listesi ve fotoğrafları anında görünmelidir.
- **Tip Güvenliği:** `TopArtist` ve `ArtistItem` arayüzlerindeki `image_url?: string | null` sözleşmesi kesin olarak korunmalıdır.
- **Doğrulama Adımları:**
  1. `npm run type-check` -> 0 hata.
  2. `npm run lint` -> 0 hata.
  3. `npm run test` -> Tüm testler PASS olmalı.
  4. `npm run build` -> Başarılı derlenmeli.
  
bunlara ek olarak da;
HAR Dosyasındaki Diğer Kritik Bulgular1. Aynı Şarkı ve Sanatçı İçin Çift RSC Prefetch (Gereksiz Ağ İsrafı)Next.js prefetch mekanizması aynı rotayı 200 ms arayla farklı _rsc token'larıyla ikişer kez indirmiş:  GET /track/1655e20c... → önce saat 15:47:51'de (_rsc=j79V...), ardından 15:47:52'de (_rsc=U_uQ...)  GET /track/28d52d3e... → önce _rsc=j79V..., ardından _rsc=SnHo...  GET /track/6f600ad0... → önce _rsc=j79V..., ardından _rsc=qWTd...  GET /artist/The%20Midnight → önce _rsc=j79V..., ardından _rsc=tb-6...  GET /artist/Motive → önce _rsc=j79V..., ardından _rsc=5d86...  GET /taste → 200 ms arayla 2 kez çekilmiş (_rsc=j79V... ve _rsc=c3xo...).  Her bağlantı için HTML/RSC ağacı iki kez talep ediliyor; istemcinin HTTP/2 hattı gereksiz yere meşgul ediliyor.  2. Vercel Edge Server Execution (Bekleme/Receive) Anomalisiİlk istek olan /dashboard?period=year:Wait (TTFB): 600 ms  Receive (İndirme/Stream): 2300 ms!  Bir RSC yanıtının inmesi neden 2.3 saniye sürer?Çünkü sunucu tarafında bir Streaming / Suspense bloğu veya Promise.all içindeki yavaş bir RPC parçası parça parça (chunked) akıyor. Yanıt tek seferde bitirilip kapatılamadığı için bağlantı 2.3 saniye boyunca açık kalıyor.  3. Toplu Track Görsellerinde Bile 1.2 Saniye Beklemeİstek: /api/images/tracks?ids=0d830c59...,1655e20c...,28d52d3e...,161723b0...Wait (TTFB): 1223 ms.  Dönen yanıta bakıldığında:JSON{"found":{...},"missing":[]}
missing boş, yani tüm şarkılar veritabanında zaten bulunmuş! Buna rağmen veritabanından 4 track'in hazır URL'ini okuyup dönmek tam 1.2 saniye sürmüş.  Kök Neden: /api/images/tracks/route.ts içinde Supabase istemcisi kurulurken oturum doğrulaması (apiAuth) veya sorgunun in('id', ids) filtresi indeks kullanmıyor; basit bir DB okuması 1200 ms Vercel süresi yakıyor.  4. net::ERR_ABORTED Sayısının YüksekliğiHAR kaydındaki 16 isteğin 5 tanesi tarayıcı tarafından iptal edilmiş (ERR_ABORTED):/dashboard?period=year  /dashboard?period=alltime  /dashboard?period=week  /dashboard?period=month  /artist/The%20Neighbourhood (prefetch)  Bu durum, kullanıcının butonlara bastığında arayüz donduğu için hızlıca diğer sekmelere tıkladığını; Next.js router'ının ise yetişemeyip önceki HTTP bağlantılarını zorla kopardığını doğruluyor.  bunları tespit ettim.

issue 4 devam görevi:
# GÖREV: Çift RSC Prefetch Engelleme ve /api/images/tracks DB Gecikmesinin Onarımı

## 1. Sorun Teşhisi (HAR Derin Analizi)
1. **Çift Prefetching İsrafı (`src/components/recap/top-list.tsx` & Linkler):**
   - Listedeki şarkı ve sanatçı linkleri (`/track/[id]`, `/artist/[name]`, `/taste`) 200 ms arayla farklı RSC token'larıyla 2'şer kez prefetch edilerek ağ kuyruğunu tıkamaktadır.
   - Listelerdeki iç entity linklerine `prefetch={false}` verilmeli; prefetch yalnızca kullanıcı linkin üzerine geldiğinde (hover) tetiklenmelidir.

2. **`/api/images/tracks` Rota Yavaşlığı (1223 ms TTFB):**
   - 4 şarkının görseli DB'de mevcut olmasına rağmen yanıt 1.2 saniyede dönmektedir.
   - `src/app/api/images/tracks/route.ts` içindeki auth doğrulama katmanı (`apiAuth`) ve Supabase sorgusu optimize edilmeli; `tracks` tablosunda `id` araması `select('id, image_url')` düzeyine indirgenmeli ve gereksiz kolonlar taşınmamalıdır.

3. **Dashboard RSC Stream Gecikmesi (2300 ms Receive Süresi):**
   - `/dashboard?period=...` isteklerinde yanıt gövdesinin 2.3 saniyede tamamlanması, streaming sınırındaki askıda kalan asenkron işlemlerden kaynaklanmaktadır. İlk render yükü hafifletilmelidir.

---

## 2. Yapılacak Değişiklikler

### A. `src/components/recap/top-list.tsx`
- Track ve Artist satırlarındaki `<Link href={`/track/...`}>` ve `<Link href={`/artist/...`}>` etiketlerine `prefetch={false}` ekle.

### B. `src/app/api/images/tracks/route.ts`
- Sorguyu sadece `select('id, image_url')` ile sınırla.
- ID dizisi için veritabanı indeksinin (`tracks_pkey`) doğrudan kullanıldığından emin ol.
- Başarılı yanıta `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` ekleyerek aynı oturumda veya tarayıcıda tekrar eden çağrıları sıfırla.

---

## 3. Doğrulama Kriterleri
- Next.js dev/build ortamında gereksiz çift `.rsc` prefetch istekleri kesilmeli.
- `/api/images/tracks` endpoint yanıt süresi <150 ms seviyesine inmelidir.
- `npm run type-check`, `npm run lint`, `npm run test` ve `npm run build` hatasız tamamlanmalıdır.

---