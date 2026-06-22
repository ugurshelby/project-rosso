Sağladığınız 2026-06-16-rosso-master-production-plan.md (Rosso Master Production Plan) belgesini diğer kaynaklar ve önceki konuşmalarımız ışığında şüpheci ve eleştirel bir gözle inceledim. Planda son derece detaylı ve iyi düşünülmüş kısımlar olmakla birlikte, mimari kararların temellerini sarsabilecek, birbiriyle çelişen ve canlı ortamda (production) uygulamanın çökmesine veya hatalı çalışmasına yol açacak kritik mimari ve mantık hataları bulunmaktadır.
İşte plandaki en kritik hatalar ve çelişkiler:
1. Dil ve Çalışma Ortamı Uyuşmazlığı (En Ölümcül Hata)
Planda Ne Deniyor? Faz 0 ve Faz 3'te
, geçmişteki Python/FastAPI tabanlı worker mimarisinin tamamen iptal edildiği, uygulamanın Next.js ve Supabase'in Deno tabanlı Edge Function'ları ile "serverless-native" çalışacağı ve "ayrı worker/FastAPI yoktur" denilmektedir
. Faz 5'te ise YouTube Music entegrasyonu için ytmusicapi kütüphanesinin bu izole Edge Function içerisinde çalıştırılacağı belirtilmektedir
.
Neden Hatalı/Çelişkili? Kaynaklarda açıkça belirtildiği üzere ytmusicapi, bir Python 3 kütüphanesidir
. Supabase Edge Function'ları ise yalnızca JavaScript, TypeScript (Deno) ve WebAssembly destekler. Bir Python kütüphanesini doğrudan Deno Edge Function içinde çalıştıramazsınız.
Sonuç: Planın "Python/Worker sunucusu kullanmayalım, her şeyi Edge Function'da çözelim" kararı ile "YT Music için ytmusicapi kullanalım" kararı teknik olarak birbiriyle doğrudan çelişmektedir. Ya mimariye tekrar bir Python worker'ı (FastAPI/Celery vb.) eklenmeli ya da Deno/TS için ytmusicapi'nin resmi olmayan bir portu yazılmalıdır (ki bu çok büyük bir efordur).
2. YouTube Kota Hesaplamasındaki Ciddi Kavram Karmaşası
Planda Ne Deniyor? Faz 5, Görev 5.7'de
, YT Music için "Kullanıcı başına günlük 10.000 unit kota (research §9) — KRİTİK: her playlist yazımı 50 + (şarkı × 50) unit tüketir" denilerek katı bir kota takip sistemi (yt_quota_usage tablosu) kurulması planlanmıştır
. Ancak aynı planın Faz 6'sında
, ytmusicapi.remove_playlist_items metodunun Data API'den farklı olarak "0 quota" harcadığı belirtiliyor.
Neden Hatalı/Çelişkili? Plan, Resmi YouTube Data API v3 ile Gayriresmi ytmusicapi kavramlarını birbirine karıştırmıştır. Günlük 10.000 unit limiti ve "yazma işlemi = 50 unit" kuralı, doğrudan Google Cloud üzerinden alınan resmi YouTube Data API v3'ün kısıtlamasıdır
. Oysa ytmusicapi resmi API'yi değil, web tarayıcısının davranışını taklit ederek arka plandaki youtubei (internal) uç noktalarını kullanır
.
Sonuç: Eğer ytmusicapi kullanıyorsanız, Google Cloud'un 10.000 unitlik Data API kotasına tabi olmazsınız (önceki konuşmalarımızda da silme işleminin Data API kotasını tüketmediğini konuşmuştuk). Ancak ytmusicapi'nin kendi limitleri vardır (örn. HTTP 429 Rate Limit)
. Sistemin resmi API'nin matematiksel kota formülüyle (50 + trackCount*50) gayriresmi bir kütüphaneyi kısıtlamaya çalışması mantık hatasıdır.
3. Edge Function İçerisinde 500MB ZIP İşleme Riski
Planda Ne Deniyor? Faz 3'te Spotify veri dışa aktarım (export) dosyasının (max 500MB) Supabase Storage'dan Edge Function içerisine indirilip, stream edilerek bellekte (memory) Deno ile açılacağı, içindeki JSON dosyalarının okunup işleneceği söyleniyor
.
Neden Hatalı/Çelişkili? Serverless (Edge) ortamların katı bellek (genellikle 256MB veya 512MB) ve çalışma süresi (wall-clock) sınırları vardır. 500MB'lık bir ZIP dosyasının içindeki devasa StreamingHistory.json dosyalarını stream edip JSON olarak parse etmeye çalışmak (JSON.parse belleğe tüm objeyi alır), bir Edge Function'ı saniyeler içinde "Memory Limit Exceeded" (Bellek Sınırı Aşıldı) veya "Timeout" (Zaman Aşımı) hatasıyla çökertecektir.
Sonuç: Planda "Ağır uzun süren işler Edge Function + pgmq ile çalışır" varsayımı
, bu büyüklükteki dosyalar için teknik bir felakete dönüşebilir. Bu işlem için geleneksel bir arka plan worker'ına ihtiyaç vardır.
4. ytmusicapi OAuth Dayatması ve "Upload" Özelliği Çelişkisi
Planda Ne Deniyor? Planda YT Music bağlantısının yalnızca OAuth (Client ID+Secret) ile yapılacağı
 özellikle vurgulanıyor.
Neden Hatalı/Çelişkili? Daha önceki detaylı incelemelerimizde de netleştiği üzere, ytmusicapi'nin OAuth doğrulaması Kasım 2024'te zorunlu hale gelmiş olsa da, önemli bir teknik kısıtlaması vardır: Müzik yükleme (upload) işlemleri OAuth ile yapılamaz, yalnızca Browser Authentication (çerez) ile desteklenmektedir.
Sonuç: Planın şu anki halinde Upload fonksiyonu yer almasa da, ytmusicapi'nin desteklediği "Uploads" (Fazladan parça yükleme) yetenekleri
, alınan katı OAuth kararı nedeniyle ileride kalıcı olarak kilitlenmiş durumdadır. Planda "browser auth yasak" gibi katı bir tutum
 gelecekteki ölçeklenebilirliğe zarar verir.
5. Senkronizasyon (Sync) İşleminde Çakışma ve Veri Kaybı İhtimali
Planda Ne Deniyor? Faz 6'daki
 "Library Sync" (Kütüphane Senkronizasyonu) kurallarında YT Music için şöyle bir not düşülmüş: "Sync başında get_playlist ile fresh snapshot al (ETag yok), önce ekle sonra sil".
Neden Hatalı/Çelişkili? Resmi YouTube Data API v3, aynı anda bir listeye müdahale edilirse verinin ezilmesini (overwrite) engellemek için ETag (Entity Tag) kullanır
. ytmusicapi ise bunu desteklemez. Plandaki "önce ekle sonra sil" stratejisi, uzun süren bir senkronizasyon (örneğin 500 şarkılık bir listede) sırasında kullanıcı uygulamadan manuel olarak şarkı ekler veya silerse, o anki snapshot geçersiz kalacağı için kullanıcının yaptığı son değişikliklerin API tarafından silinmesine neden olacaktır. ETag güvenliği olmadan yapılan bu diff (fark) eşlemesi güvenli değildir.
Özet Tespit
Plandaki "Front-end ve veritabanı kararları" (Next.js + Supabase + RLS vb.) son derece modern ve uygunken; özellikle arka plandaki veri taşıma (Migration/Sync) mantığı, Python kütüphanesini JavaScript ortamında (Deno) çalıştırma fantezisi ve Resmi API Kotaları ile Gayriresmi API yeteneklerinin birbirine karıştırılması projenin mevcut haliyle hayata geçmesini imkansız kılmaktadır. İşlem yükü ağır kısımlar için Python/FastAPI gibi ayrı bir worker servisine dönülmesi zorunlu görünmektedir.
