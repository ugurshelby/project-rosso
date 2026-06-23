İletmiş olduğunuz "Rosso Master Production Plan" belgesini, mimari kararlarını ve Apple Music API / MusicKit dokümantasyonlarındaki gerçeklikleri çaprazlayarak şüpheci bir bakışla inceledim.
Planda oldukça detaylı ve ileri seviye bir mimari kurgulanmış olsa da, uygulama aşamasında sistemi çökertecek, ürün vaadini bozacak veya teknik olarak anlamsız olan bazı kritik hatalar ve çelişkiler tespit ettim. İşte plandaki en kritik sorunlar:
1. Apple Developer Token İçin "Cron Job" Kurgusu (Kritik Kavramsal Hata)
Planda Ne Deniyor: Faz 5 (Görev 5.6) altında, "Apple developer JWT: pg_cron ile 5. ayda otomatik yenile (research §2 — max 6 ay)"
 şeklinde bir mimari kurgulanmış.
Sorun/Çelişki: Bir JSON Web Token (JWT), sunucu tarafında Apple'ın sağladığı .p8 formatındaki Private Key ile (ES256 algoritması kullanılarak) yerel olarak anlık imzalanan stateless (durumsuz) bir şifreleme metnidir
. Token'ı "yenilemek" için Apple'a bir istek atılmaz veya bir veritabanı (Postgres) cron job'una ihtiyaç duyulmaz. Sunucu, mevcut token'ın süresinin dolduğunu fark ettiğinde (veya her API çağrısında kısa ömürlü olarak) elindeki Private Key ile anında yeni bir JWT oluşturabilir. Bu işlem milisaniyeler sürer. Bunu pg_cron ile 5. ayda tetiklenecek bir asenkron veritabanı görevine bağlamak, JWT'nin çalışma mantığıyla temelden çelişen, aşırı mühendislik (over-engineering) içeren hatalı bir karardır.
2. "Arka Plan Senkronizasyonu" ile "Music User Token" Çıkmazı
Planda Ne Deniyor: Faz 6.7 ve 7.2'de, her gece 02:00'da ve her ayın 1'i 01:00'da "Kullanıcı hiçbir şey yapmadan" arka planda çalışan (Edge Function + pg_cron) otomatik bir playlist oluşturma ve senkronizasyon sistemi vadediliyor
. Aynı zamanda Faz 5.6'da "musicUserToken için expiry'ye güvenme... 401 → kullanıcıdan re-auth iste flag'i" deniyor
.
Sorun/Çelişki: Apple Music API, Spotify veya YouTube Music'te olduğu gibi bir "Refresh Token" akışı sunmaz. Kullanıcının kütüphanesine erişim sağlayan Music User Token'ın süresi dolduğunda (veya Apple tarafından iptal edildiğinde), kullanıcının uygulamayı açıp MusicKit JS üzerinden tekrar Apple ID şifresiyle giriş yapması (etkileşime girmesi) zorunludur. Eğer kullanıcının token'ı ay ortasında düşerse, her ayın 1'i gece 01:00'da çalışacak olan "Auto-Playlist Engine" ve her gece çalışan "Library Sync" Apple Music için kalıcı olarak 401 hatası alacak ve sessizce başarısız olacaktır. Plandaki "kullanıcı hiçbir şey yapmadan"
 vaadi, Apple Music mimarisinin gerçekleriyle örtüşmemektedir.
3. Apple Music'in "Append-Only" Sınırının Ürünü Bozması
Planda Ne Deniyor: Apple Music'te playlist'ten şarkı silme API'si olmadığı doğru bir şekilde tespit edilmiş ve "APPEND-ONLY... silinecekler için otomatik silme YOK, kullanıcıya bildirilir"
 denilerek bu durum kabullenilmiş.
Sorun/Çelişki: Teknik kısıtlamanın doğru tespiti, ürün mantığıyla çelişiyor. Faz 7'de "Nisan 2025 — Top 50"
 veya "Morning Routine" gibi dinamik listelerin senkronizasyonu kurgulanmış. Ancak bir listeyi sürekli Apple Music'e senkronize ederseniz ve silme işlemi yapamazsanız, 50 şarkılık bir "Top 50" listesi birkaç senkronizasyon sonra 100, 150, 200 şarkılık, eski şarkıların sürekli biriktiği "çöplük" bir listeye dönüşecektir. Diff (fark) hesaplayıp sadece eklenenleri yazmak
, listeden düşenleri çıkaramayacağı için "Senkronizasyon (Sync)" kelimesinin tanımıyla uyuşmaz. Bu durum Apple Music kullanıcıları için ciddi bir ürün hatasıdır.
4. Edge Function Timeout Riskleri (Büyük Kütüphaneler)
Planda Ne Deniyor: Faz 3'te Spotify ZIP dosyasının işlenmesi Vercel/Edge Function timeout'larına takılmasın diye özel olarak pgmq kuyruk sistemine alınmış
. Ancak Faz 5.3'te Apple Music kütüphanesinin çekilmesi için "getAllLibrarySongs next linkini takip eder (limit=100, batch arası sleep)"
 kurgusu doğrudan Edge Function veya API Route içine konmuş.
Sorun/Çelişki: Supabase/Vercel Edge Function'larının çok katı execution timeout süreleri vardır (genellikle saniyeler veya en fazla 1-2 dakika). Eğer bir Apple Music kullanıcısının kütüphanesinde 15.000 şarkı varsa, 100'erli sayfalama ile 150 sayfa istek atılması ve aralara API Rate Limit'e takılmamak için sleep (bekleme) konulması
, fonksiyonun kesinlikle timeout'a düşüp (Timeout Error) çökmesine neden olacaktır. Spotify için kurulan kuyruk mantığının (Job Queue) Apple Music kütüphane taraması için kullanılmaması ciddi bir mimari zafiyettir.
5. YouTube Music Quota Tracker ve Kota Tıkanıklığı
Planda Ne Deniyor: YT Music'in günlük 10.000 unit kotası olduğu tespit edilmiş. 50 şarkılık bir liste için 2.550 unit harcandığı hesaplanmış
. Limit aşılırsa işlemin kuyruğa alınıp "ertesi güne ötelenmesi" planlanmış
.
Sorun/Çelişki: Matematiksel olarak 10.000 limit, günde en fazla ~3 adet 50 şarkılık çalma listesinin senkronize edilebileceği anlamına gelir (3 x 2550 = 7650). Eğer bir kullanıcının sync_rules tablosunda 5 adet çalma listesi varsa, sistem her gece 3 listeyi senkronize edecek, kalan 2 listeyi ertesi güne erteleyecektir. Ancak ertesi gece yine 5 liste senkronize edilmek istenecek ve bu sefer kuyrukta bekleyenlerle birlikte liste sayısı 7'ye çıkacaktır. Bu sarmal, YouTube Music senkronizasyon kuyruğunun asla erimemesine ve işlemlerin sonsuza dek ötelenmesine neden olacaktır. Planda günlük bir "Bütçe aşımı ertelemesi" var ancak kota birikmesini (snowball effect) önleyecek bir sınırlandırma kuralı (örneğin: "Maksimum 3 aktif sync kuralına izin ver") tasarlanmamış.
Özet Tespit
Planda yer alan Spotify işleme mantığı ve analitik (taste) algoritmaları son derece sağlamken, diğer platformların (Özellikle Apple Music ve YT Music) API kısıtlamalarına kağıt üzerinde "önlem alınmış" gibi görünse de (401 yakalama, append-only notu düşme, kota hesaplama), bu kısıtlamaların sistemin vadettiği asenkron-otomatik işleyişi (Auto-Playlist ve Nightly Sync) gerçek dünyada nasıl kilitleyeceği gözden kaçırılmıştır.