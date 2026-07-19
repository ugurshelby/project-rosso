# YouTube Data API v3 — Playlist Taşıma için NotebookLM Soru Seti

Bağlam: Rosso'da Spotify→YT Music playlist taşıma özelliği `ytmusicapi` (resmi
olmayan iç API) ile denendi, artık OAuth ile tamamen kırık (400 invalid argument,
kütüphane genelinde). Manuel testte resmi YouTube Data API v3 ile playlist
listeleme/oluşturma/arama/ekleme/silme sorunsuz çalıştı (aynı device-code OAuth
token ile, ek scope gerekmedi). Şimdi bunu worker koduna kalıcı olarak entegre
etmeden önce kota, hata davranışı ve doğru kullanım desenlerini netleştirmemiz
gerekiyor.

## 1. Kota (Quota) ve Rate Limit

1. `search.list` çağrısının kota maliyeti kaç birim? `playlists.insert`,
   `playlistItems.insert`, `playlists.list`, `playlistItems.list` için de kota
   maliyetleri ayrı ayrı nedir? (Resmi API'de write işlemleri read'lerden çok
   daha pahalı olabiliyor — `errors.md`/`core_errors.md` ve `search.md`/
   `insert.md` dosyalarından teyit edilmeli.)
2. Günlük varsayılan kota limiti (proje başına) kaç birim? Bir playlist taşıma
   işleminde (örn. 50 şarkılık bir playlist) toplam kaç kota birimi harcanır —
   bunu hesaplayabilir miyiz (1 arama + 1 ekleme × N şarkı + 1 playlist oluşturma)?
3. Kota aşımında (`quotaExceeded`) API hangi HTTP status ve error `reason` alanını
   döner? Retry-After header'ı var mı, yoksa günlük reset'e kadar mı beklenir?
4. Kullanıcı başına ayrı bir rate limit var mı (per-user quota), yoksa tüm kota
   proje (bizim Google Cloud projemiz) genelinde mi paylaşılıyor? Çok kullanıcılı
   bir üründe (Rosso gibi) bu bizim için ne anlama gelir — tek kullanıcı kotayı
   tüketebilir mi?
5. `getting-started.md`/`implementation.md` içinde önerilen bir exponential
   backoff / retry stratejisi var mı, yoksa bunu kendimiz mi tasarlamalıyız?

## 2. Kimlik Doğrulama (authentication.md)

6. Resmi dokümantasyona göre bizim mevcut kullandığımız `https://www.googleapis.com/auth/youtube`
   scope'u playlist write (insert/update/delete) için yeterli mi, yoksa daha
   granüler bir scope (`youtube.force-ssl` vb.) mu önerilir?
7. Access token süresi dolduğunda (`invalid_token`/401) resmi refresh akışı
   `authentication.md`'de nasıl tarif ediliyor — bizim mevcut Spotify tarafında
   kullandığımız `grant_type=refresh_token` deseniyle birebir aynı mı?
8. Access Type = offline + prompt=consent kombinasyonu (bizim connect route'umuzda
   zaten var) refresh_token'ın süresiz mi yoksa süreli mi olduğunu nasıl etkiler?
   `refresh_token_expires_in` alanı (Google'ın bize döndüğü) ne anlama geliyor —
   biz bunu şu an hiç okumuyoruz, DB'ye kaydetmeli miyiz?

## 3. `search.list` — Doğru Kullanım (search.md, list.md, Ornekler-list.md)

9. `search.list`'te `type=video` + `videoCategoryId=10` (Music) dışında, isabet
   oranını artıracak başka önerilen parametreler var mı (`order`, `topicId`,
   `videoDuration` vb.)?
10. Resmi örnekler (`Ornekler-list.md`, `Ornekler-insert.md`) playlist taşıma /
    "bu şarkıyı bul" gibi bir senaryo için referans kod içeriyor mu?
11. `search.list`'in sonuçları, `ytmusicapi`'nin ATV/OMV video tipi ayrımı
    (official audio track vs official music video vs UGC) gibi bir sinyal
    veriyor mu (örn. `snippet.liveBroadcastContent`, kanal doğrulama rozeti)?
    Yoksa bu ayrımı manuel mi (kanal adı = sanatçı adı eşleşmesi, süre toleransı)
    yeniden inşa etmemiz gerekecek?

## 4. `playlists` / `playlistItems` — Insert/Update/Delete (playlists.md, playlistItems.md, insert.md, update.md, delete.md)

12. `playlistItems.insert`'te `position` alanı opsiyonel mi? Belirtmezsek
    Spotify'daki sıra korunur mu, yoksa ekleme sırası neyse o mu olur?
13. Playlist açıklaması/başlığı için karakter sınırı veya yasak karakter var mı
    (`ytmusicapi`'de `<`/`>` sorunluydu, resmi API'de de bir kısıt var mı)?
14. `playlistItems.insert` çağrısı tekilleştirme (duplicate) yapıyor mu, yoksa
    aynı videoId'yi iki kez eklersek playlist'te iki kayıt mı oluşur? Rosso
    tarafında bunu bizim mi kontrol etmemiz gerekiyor?
15. Toplu ekleme (batch) desteği var mı, yoksa her track için ayrı bir
    `playlistItems.insert` çağrısı mı gerekiyor (kota maliyeti bunu nasıl etkiler)?

## 5. Hata Davranışı (errors.md, core_errors.md)

16. `playlistNotFound`, `videoNotFound`, `forbidden` gibi hangi spesifik error
    `reason` değerleri playlist taşıma akışında karşımıza çıkabilir, her biri
    için doğru kullanıcı mesajı/retry stratejisi ne olmalı?
17. Video bölgesel kısıtlama (region restriction) veya yaş sınırı nedeniyle
    playliste eklenemezse hangi hata döner — bunu "eşleşme bulunamadı" (mevcut
    `unmatched` mantığımız) ile mi yoksa ayrı bir kategoriyle mi ele almalıyız?

## Amaç

Bu soruların yanıtları NotebookLM'deki resmi dosyalardan çıkarılıp bir karar
özeti haline getirilecek; ardından worker'daki `ytmusic.py`/`ytmusic_router.py`
ve `migration/engine.ts`'in resmi API'ye geçiş tasarımı bu özete göre TDD ile
uygulanacak. Kör kod yazmadan önce özellikle **kota bütçesi** ve **arama isabet
kalitesi (ATV/OMV eşdeğeri sinyal var mı)** netleşmeli.
