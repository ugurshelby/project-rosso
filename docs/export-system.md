# Export Sistemi — Referans Notu

> **Amaç:** Bu doküman, Rosso'nun Spotify ZIP export sistemini — Next.js upload
> katmanını, pgmq kuyruğunu ve Python worker servisini — tek bir yerden belgeler.
> Her export sistemi değişikliğinde bu dosya güncellenir.
> Claude Code ve diğer agentlar için bağlam dosyasıdır.
>
> **Son güncelleme:** 2026-06-25

---

## Upload Mimarisi (2026-06-25 itibarıyla)

### Akış

```
Browser
  │
  ├─ POST /api/export/upload  {fileName, fileSize, fileType}
  │    └─ export_jobs kaydı aç (status: queued)
  │    └─ createSignedUploadUrl → {jobId, signedUrl, path, token}
  │
  ├─ supabase.storage.uploadToSignedUrl(path, token, file)
  │    └─ ZIP doğrudan Supabase Storage'a gider (Vercel'den GEÇMEZ)
  │
  └─ POST /api/export/queue  {jobId}
       └─ export_queue_send RPC → pgmq mesajı
       └─ Worker (Railway) mesajı alır → process_export()
```

### Neden bu mimari?

Vercel App Router route'larında **4.5 MB body limiti** var. ZIP dosyaları
bunu aşıyor. Çözüm: browser ZIP'i Supabase Storage'a **signed URL** üzerinden
direkt yükler, Vercel'den geçmez.

### Kritik: `/api/export/queue` RPC davranışı

`export_queue_send` RPC'si pgmq'ya mesaj atar. Eğer queue route çağrıldı ama
mesaj görünmüyorsa (`pgmq.q_export_processing` tablosu boşsa), RPC session
izni sorununu kontrol et — servis rolü yerine user token'la çağrılmış olabilir.
Geçici çözüm: Supabase SQL Editor'dan `pgmq.send(...)` direkt çalıştır.

---

## Worker Nerede Çalışıyor

Python worker servisi Railway'e deploy edildi, production'da 7/24 ayakta.
Geliştirme sürecinde artık `worker/` klasöründe lokal `python main.py`
çalıştırmaya gerek yok — Railway zaten bağlı GitHub branch'ine push
edilen her değişiklikte otomatik redeploy yapıyor.

**Railway servis bilgisi:**
- Proje: `project-rosso`
- Servis: worker (Root Directory: `/worker`)
- Builder: Dockerfile (otomatik tespit edildi, `worker/Dockerfile` kullanılıyor)
- Branch: `feature/phase-5` (auto-deploy aktif)
- Health endpoint: `GET /health` → `{"status":"ok","service":"rosso-worker"}`
- Public domain: Railway dashboard → Networking sekmesinden alınabilir

**Bunun anlamı:** `worker/` altında kod değişikliği yapıp `git push`
yapıldığında Railway otomatik olarak yeni image build edip deploy ediyor.
Lokal test hâlâ mümkün ve faydalı (hızlı iterasyon için), ama production
davranışı her zaman Railway loglarından doğrulanmalı.

---

## ZIP Doğrulama ve Dayanıklı Parser (2026-06-25)

### Felsefe

ZIP'in dosya adı veya alt klasör yapısı ne olursa olsun, **içerik formatı
geçerliyse işlenir; geçerli değilse sessizce atlanır, sistem patlamaz.**

### Nasıl çalışıyor?

`classify_zip_entry(name)` → dosya adına göre hızlı sınıflandırma:
- `Streaming_History_*` veya `StreamingHistory_*` → `"streaming"` (doğrudan işle)
- Adı bilinmeyen `.json` → `"unknown_json"` (içerik taramasına gönder)
- `identity.json` → `"identity"` (işlenmez, güvenlik)
- Diğer → `"ignore"`

`_iter_streaming_events(zf)`:
- `"streaming"` dosyalar → direkt parse
- `"unknown_json"` dosyalar → ilk JSON item okunur; `ts`, `ms_played`,
  `master_metadata_track_name`, `spotify_track_uri` vb. alanlardan
  **herhangi biri** varsa streaming kabul edilip işlenir
- Bozuk veya parse edilemeyen dosyalar `try/except` ile atlanır

### Ne zaman güncellenir?

Spotify yeni bir export format veya alan ekleyince `_STREAMING_SIGNAL_KEYS`
setine yeni alanlar eklenir. Minimum 1 alan eşleşmesi yeterli — set genişletmek
güvenli (false-positive riski düşük, false-negative riski sıfıra yakın).

---

## Geçmişte Çözülen Sorunlar (Bağlam İçin)

Bu bölüm "ne oldu, neden oldu" bağlamı için — agentlar yeni bir worker
sorunuyla karşılaştığında burada benzer bir desen olup olmadığını
kontrol edebilir.

### 1. `metadata_queue_read` RPC eksikti
`0002e_metadata_queue.sql` migration dosyası repoda vardı ama Supabase
production DB'sine hiç uygulanmamıştı. Worker her 30 saniyede bir bu RPC'yi
çağırıp `PGRST202` hatası alıyordu. SQL Editor'dan migration içeriği
manuel çalıştırılarak çözüldü.

**İncelemeye değer:** Migration dosyalarının "repoda var" ile "DB'de
uygulanmış" durumu arasında fark olabiliyor. Yeni bir migration eklenirken
bunun gerçekten Supabase'e push edildiğini doğrulamak faydalı olur —
özellikle CI/CD migration otomasyonu henüz kurulmadığı için (Faz 8.5
kapsamında).

### 2. Boş `tracks` tablosunda export job'ları `WinError 10035` ile çöküyordu
`process_export.py` içindeki eşleştirme döngüsü, `tracks` tablosu boşken
bile her play_event için `find_fuzzy_candidates()` çağırıyordu. Binlerce
event için binlerce gereksiz HTTP isteği → bağlantı havuzu tükeniyor →
job `failed` oluyordu.

**Uygulanan çözüm:** `process_export.py`'a, batch döngüsü başlamadan önce
tek seferlik bir `tracks` count sorgusu eklendi. Sayı sıfırsa
`skip_matching=True` bayrağı set ediliyor ve döngü boyunca `match_track()`
hiç çağrılmıyor, `track_id` direkt `None` atanıyor.

**İncelemeye değer:** Bu fix geçici bir bypass, kalıcı çözüm değil. Asıl
ihtiyaç `tracks` tablosunun gerçek veriyle doldurulması — bu Faz 5 Spotify
API entegrasyonunun (track arama/ISRC lookup) görevi. `tracks` tablosu
dolmaya başladığında bu bypass'ın davranışı tekrar gözden geçirilmeli;
örneğin kısmi doluluk durumunda (1000 track var ama event 50.000 tane)
mevcut "ya hep ya hiç" mantığının yeterli olup olmadığı sorgulanabilir.

### 3. Aynı job UUID'sinin tekrar işlenmesi
Worker yeniden başlatıldığında, pgmq visibility timeout'u dolmamış eski
mesajları tekrar alıyordu — bu da aynı export job'unun birden fazla kez
işlenmeye çalışılmasına yol açtı. Manuel olarak `export_jobs` tablosu
temizlenip `pgmq.purge_queue()` çağrılarak geçici olarak aşıldı.

**İncelemeye değer:** Bu, Faz 8 blokör listesinde işaretlenen "stale job
guard" ihtiyacının canlı bir örneği. Worker crash sonrası otomatik
toparlanma mantığı (job `processing` durumunda X dakikadan uzun süredir
takılıysa stale kabul edip sıfırlama) henüz kod tabanında yok. Railway'in
otomatik restart davranışı düşünüldüğünde bu senaryo production'da
gerçekleşme ihtimali yüksek bir durum — öncelik verilmesi faydalı olabilir.

### 4. Railway başlangıçta yanlış build edildi
İlk deploy denemesinde Railway, `worker/` klasörünü değil repo kökünü
build etti ve `package.json`'ı bulup Next.js olarak build etmeye çalıştı.
Sebep: Root Directory ayarı boş bırakılmıştı. `/worker` olarak set
edilince Railway otomatik olarak `worker/Dockerfile`'ı tespit etti ve
doğru build gerçekleşti.

**İncelemeye değer:** Bu bir kod sorunu değildi, Railway servis
konfigürasyonuydu — ama gelecekte yeni bir Railway servisi (örneğin
ayrı bir microservice) eklenirse aynı adım unutulabilir. Root Directory
ve Dockerfile Path ayarlarının doğru olduğunu teyit etmek, yeni servis
kurulumlarında ilk kontrol noktası olabilir.

---

## Şu An Bilinen Sınırlamalar

Bunlar "bug" değil, henüz tamamlanmamış iş parçaları. Birisi bu alanlarda
çalışırken karşılaşacağı davranış sürpriz olmasın diye not edildi.

- **`matched_events` her zaman 0 dönüyor (track eşleştirme aktif değilken).**
  `tracks` tablosu boş olduğu sürece tüm play_events `track_id=None` ile
  kaydediliyor. Bu, recap ve analytics'in `raw_track_name` /
  `raw_artist_name` alanlarına dayanarak çalıştığı anlamına geliyor —
  ki bu zaten tasarım gereği böyle olacak şekilde kurulmuştu, ama
  matching aktif olunca davranış farkı (örneğin aynı şarkının farklı
  yazımlarının ayrı satırlar olarak görünmesi vs. tek bir track'e
  toplanması) UI'da gözle görülür şekilde değişecek.

- **Apple Music metadata enrichment yapılandırılmamış.** Worker logunda
  düzenli olarak "Apple private key yapılandırılmamış — metadata
  enrichment atlandı" uyarısı görünüyor. Bu beklenen bir durum —
  Apple Music kurulumu henüz ertelenmiş durumda (master planda da
  belirtildiği gibi). Bu uyarı bir hata değil, sadece bekleyen bir
  konfigürasyon eksikliğinin sinyali.

- **Worker tek instance, tek thread.** Railway'de şu an bir replica
  çalışıyor. Birden fazla kullanıcı aynı anda export yüklerse sıraya
  girecekler. Şu anki kullanıcı sayısında (test/geliştirme aşaması) bu
  bir sorun değil, ama gerçek kullanıcı trafiği büyüdüğünde concurrent
  işleme ihtiyacı tekrar gündeme gelebilir (Railway replica sayısı
  artırılabilir, ama kuyruk mantığının bunu doğru paylaşacağından emin
  olmak gerekir).

- **Batch insert hata toleransı var ama görünürlüğü sınırlı.**
  `process_export.py` bir batch'te hata olursa `errors` sayacını artırıp
  devam ediyor — işin tamamı çökmüyor, bu iyi. Ama hangi event'lerin
  hangi sebeple başarısız olduğuna dair detaylı log/iz şu an yok, sadece
  toplam sayı tutuluyor. Çok sayıda kısmi hata olduğunda kullanıcıya
  veya geliştiriciye "neden" sorusunun cevabı kolay bulunamayabilir.

---

## Worker'a Dokunurken Genel Dikkat Noktaları

Bunlar kural değil, bugünkü deneyimden çıkan gözlemler:

- **`process_export.py` ve `matcher.py`/`repo.py` arasındaki bağımlılık
  ince.** Matching mantığını değiştirirken `skip_matching` bayrağının
  hâlâ doğru yerde kontrol edildiğinden emin olmak faydalı — bu bayrak
  şu an `process_export.py` içinde lokal bir değişken, başka bir yerden
  okunmuyor ama ileride matching mantığı genişlerse (örneğin kısmi
  eşleştirme, farklı eşik değerleri) bu kontrolün merkezi bir yere
  taşınması düşünülebilir.

- **Supabase client'ın connection reuse durumu netleştirilmedi.**
  Bugünkü `WinError 10035` hatası muhtemelen sadece "boş tabloya aşırı
  sorgu" kaynaklıydı, ama worker'ın HTTP client'ı (`httpx` üzerinden)
  her çağrıda yeni bağlantı mı açıyor yoksa connection pool mu kullanıyor
  net olarak doğrulanmadı. Yüksek hacimli gerçek kullanım senaryosunda
  bu konunun ayrıca incelenmesi, ileride benzer bir tükenme durumunu
  önceden önleyebilir.

- **Railway log seviyesi (`severity: error`) yanıltıcı olabiliyor.**
  Worker'ın normal `INFO` logları Railway tarafında `error` severity
  ile gösterildi — bu Railway'in stdout/stderr ayrımıyla ilgili bir
  davranış, kod tarafında bir sorun değil. Railway loglarına bakarken
  "error" etiketine takılmadan mesaj içeriğine bakmak gerekiyor. İleride
  worker'ın logging konfigürasyonunda stdout/stderr ayrımı netleştirilirse
  bu karışıklık ortadan kalkabilir.

- **`.env` ile Railway environment variable'ları arasında tutarlılık.**
  Lokal `.env` dosyasındaki değişken isimleri ile Railway'e girilen
  değişken isimlerinin birebir eşleştiğinden emin olmak, ileride yeni bir
  env variable eklendiğinde (örneğin Apple Music kurulduğunda) iki yerde
  ayrı ayrı güncellenmesi gerektiğini hatırlatmak için faydalı bir kontrol
  noktası olabilir.

---

## Sırada Ne Var (Bağlamsal, Zorunlu Değil)

Bunlar mevcut Faz 8 planıyla örtüşen, ama bu worker deneyiminden sonra
önceliklendirilmesi mantıklı görünen noktalar:

1. **Stale job guard** — yukarıda detaylandırıldığı gibi, Railway'in
   otomatik restart'ı düşünüldüğünde bu konunun erken ele alınması
   production'da sessiz kuyruk tıkanıklıklarını önleyebilir.

2. **`tracks` tablosunu gerçek veriyle doldurma yolu** — Spotify API
   üzerinden ISRC/arama bazlı track lookup, matching bypass'ının kalıcı
   olmaktan çıkıp gerçek eşleştirmeye dönüşmesi için gerekli ön koşul.

3. **Connection pool / retry stratejisi netleştirme** — bugünkü hatanın
   kök nedeni anlaşıldı ve geçici çözüldü, ama worker'ın genel HTTP
   dayanıklılığı (timeout, retry, backoff) ayrı bir inceleme konusu
   olarak değerlendirilebilir.

4. **Railway çoklu replica senaryosu** — kullanıcı sayısı arttığında
   tek instance'ın yeterli olup olmayacağı, pgmq'nun concurrent worker
   senaryosunda mesaj kilitleme davranışıyla birlikte test edilmeli.

---

## Bu Dosyanın Kullanım Amacı

Bu doküman bir görev listesi değil, bir hafıza notu. Worker ile ilgili
yeni bir konuşma başladığında veya yeni bir agent worker koduna
dokunacağında, "bugün buraya nasıl gelindi" sorusuna hızlı cevap vermek
için var. Yeni bulgular veya çözülen noktalar oldukça bu dosyanın
güncellenmesi, ileride aynı hataların tekrar keşfedilmesini önleyebilir.
