# Backend, Worker & Infrastructure - Observation Report - context ve detay için önce 18-haziran-detaylı-rapor.md dosyasını inceleyebilirsin backend kısmını. 

Projenin backend ve worker mimarisi üzerinde manuel testler gerçekleştirdik. Sistemin genel *pipeline* akışında tespit ettiğimiz darboğazlar ve mantık hataları şunlardır:

### 1. Worker Lifecycle & Dependency Sorunları
- **Silent Failures:** Başlangıçta Python *worker* (FastAPI) tamamen sessiz çalışıyordu. `main.py` içinde sunucuyu ayağa kaldıracak bir `uvicorn.run` bloğu eksikti.
- **Lazy Import Crash:** `_worker_loop` ve `_metadata_loop` içindeki *lazy import* işlemleri hata aldığında *worker* log basmadan çöküyordu. Bu kısımları `try-except` bloklarına alarak *error logging* mekanizmasını görünür kıldık.
- **Missing Env:** Bu loglar sayesinde sanal ortamda (`.venv`) `python-dotenv` paketinin eksik olduğunu fark edip kurduk.

### 2. Export Pipeline & Performance Bottlenecks
- **Queue System:** Next.js üzerinden Spotify ZIP dosyası yüklendiğinde `202 Accepted` alıyoruz ve Supabase `export_jobs` tablosuna kayıt `queued` olarak düşüyor. Bu kısım sağlıklı.
- **Network Latency (Kritik):** *Worker* dosyayı işlemeye (`processing`) başladığında, 120.000 satırlık veride her bir *track matching* işlemi için Supabase'e bağımsız bir HTTP `GET` isteği atıyor. Terminal `httpx` loglarıyla doldu ve 4.000 kaydın işlenmesi bile çok uzun sürdü. Burada acilen bir *in-memory cache* mekanizması kurulması gerekiyor.
- **Smart Deduplication İhtiyacı:** Aynı export dosyası ikinci kez yüklendiğinde tüm verinin baştan işlenmemesi için, işleme başlamadan önce veritabanındaki en son `played_at` *timestamp* değerinin kontrol edilip, eski verilerin atlanması (*skip*) mantığı eksik.

### 3. Missing Migrations & Auth Logic Flaws
- **Metadata Queue 404:** *Worker*, metadata döngüsünde `metadata_queue_read` ve `metadata_queue_send` fonksiyonlarını bulamadığı için `404 Not Found (PGRST202)` hatası fırlatıyor. İlgili `pgmq` *migration* dosyasının Supabase'de eksik olduğunu veya *push* edilmediğini tespit ettik.
- **Middleware Flaw:** Giriş yapmış (*authenticated*) kullanıcıların `/login` ve `/register` rotalarına hala erişebildiğini gördük. *Middleware* tarafında bir *redirect* mekanizması eksik.
- **Platform Bağlantıları:** `/settings/platforms` sayfasındaki Spotify ve YouTube butonları `404` sayfasına düşüyor. Apple Music bağlantısının Faz 5'te *MusicKit JS* ile yapılacağını biliyoruz ancak diğerleri için *API route* tanımları kopuk.