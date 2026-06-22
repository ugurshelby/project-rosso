# Rosso — Altyapı Güçlendirme Paketi (Faz 0.x — Temel Sistem)

## Başlamadan Önce Oku

- `project rules` (temel kurallar)
- `2026-06-16-rosso-master-production-plan.md` (mevcut durum)
- `supabase/migrations/0001_initial_schema.sql` (token alanlarının mevcut halini görmek için)

Her görev bitince `npm run build && npm run type-check && npm run lint && npm run test` çalıştır. Hata varsa çıkma.

---

## GÖREV A — Token Sistemi Denetimi ve Sağlamlaştırma

### Bağlam

`0001_initial_schema.sql` dosyasında platform token'larına ait alanlar (Spotify refresh token, Apple musicUserToken, YT OAuth credentials) migration şemasında tanımlanmış durumda. Faz 5'te bu token'ları işleyen `token-cipher.ts` ve `token-refresh.ts` yazıldı. Ancak şu an için üç katmanın — **DB şeması, şifreleme katmanı ve refresh akışı** — birbirleriyle tutarlı çalışıp çalışmadığı bütünsel olarak doğrulanmadı.

### İnceleme Noktaları

`src/lib/crypto/token-cipher.ts`, `src/lib/services/token-refresh.ts` ve migration dosyasını birlikte oku. Aşağıdaki durumların mevcut kodda nasıl ele alındığını tespit et:

**Spotify ve YouTube Music token'ları için:**
- Access token süresi dolmadan önce refresh tetikleniyor mu? Eşik nedir (örn. `expires_at - now < 5 dakika`)?
- Refresh başarısız olursa (revoked token, network hatası) ne oluyor? Kullanıcı sessizce kilitli mi kalıyor yoksa `reauth_required` flag mi set ediliyor?
- Yenilenen token DB'ye yazılmadan önce `token-cipher` ile şifreleniyor mu?

**Apple Music token'ları için:**
- Refresh akışı olmadığı (apple-critical §2) kod katmanında da doğru modelleniyor mu? Yani kod hiçbir zaman Apple için refresh denemesi yapmamalı; 401 gelince direkt `apple_reauth_required = true` set etmeli.
- `apple_reauth_required` flag'i DB'de nerede duruyor? `user_platforms` tablosunda mı yoksa başka bir yerde mi? Eğer tanımsızsa oluşturulması gerekebilir.

**Apple JWT için:**
- JWT üretiminin cron veya DB job'a bağlı olmadığını doğrula. Her API çağrısında `apple_jwt.py` / `jwt.ts` anlık imzalamalı.

Tespitlerini yap, eksik veya yanlış olan her yeri düzelt. Yeni migration gerekirse `0002c_token_flags.sql` olarak oluştur (mevcut `0002a` ve `0002b` ile çakışmadan).

Sonunda bu davranışları kapsayan testler ekle:
- Spotify: expire yakınken refresh tetikleniyor (mock clock ile)
- Spotify: refresh 401 dönünce flag set ediliyor, exception fırlatılmıyor
- Apple: 401 gelince refresh denenmeden flag set ediliyor
- Apple JWT: her çağrıda yeni token üretiliyor, DB okuma yok

Commit: `fix: harden token lifecycle — refresh thresholds, Apple reauth flag, JWT stateless guarantee`

---

## GÖREV B — Merkezi Log ve Hata Takip Sistemi

### Bağlam

Şu an herhangi bir platform entegrasyonu, export işlemi veya background job başarısız olduğunda bu hata yalnızca sunucu loglarına düşüyor. Kullanıcı hata görüyor ama nedenini bilmiyor; geliştirici de database'e bakarak durumu anlayamıyor. Hedef: her anlamlı hata ve sistem olayı, yapılandırılmış bir biçimde database'e yazılsın — kullanıcı ne yaşadıysa bizim tarafımızda zaten bilinsin.

### Ne Oluşturulmalı

**1. Migration (`supabase/migrations/0002d_system_logs.sql`)**

`system_logs` adında bir tablo oluştur. Tablonun içermesi gereken alanlar hakkında kendi kararını ver — ama en azından şu bilgilerin düşebileceği bir yapı olmalı: hangi kullanıcı, hangi işlem, hangi platform, hata kodu (string, örn. `APPLE_401_REAUTH_REQUIRED`), hata mesajı (kullanıcıya gösterilmeyecek iç detay), önem seviyesi (`info` / `warn` / `error` / `critical`), ilgili kayıt ID'si (job_id, playlist_id vb. — nullable), timestamp. RLS: kullanıcı sadece kendi kayıtlarını görebilir; sistem (`service_role`) her şeyi yazabilir.

**2. Log Servisi (`src/lib/logging/system-logger.ts`)**

Server-side, `server-only` guard'lı bir logger yardımcı fonksiyonu. Her hata yakalandığında bu fonksiyon `system_logs` tablosuna yazar. `ip_addr` hiçbir zaman yazılmaz — bu kural project rules'de belirtilmiş, burada da geçerli. Log yazma işlemi asla ana iş akışını bloke etmemeli; fire-and-forget veya try/catch ile izole edilmeli (log yazma başarısız olsa bile asıl işlem etkilenmemeli).

**3. Worker Tarafı (`worker/services/logger.py`)**

Python worker'ında da aynı `system_logs` tablosuna `service_role` ile yazan sade bir logger. Export işlemleri, metadata enrichment ve YT Music job'ları başarısız olduğunda buraya düşmeli.

**4. Mevcut Hata Noktalarına Entegrasyon**

Şu an try/catch olan ama sadece `console.error` yapılan yerleri tara:
- `src/app/api/export/upload/route.ts`
- `worker/jobs/process_export.py`
- `worker/jobs/metadata_enrichment.py`
- Platform servis dosyaları (`apple-music/index.ts`, `ytmusic.py`)

Bu dosyaların catch bloklarında mevcut `console.error`'ı koru, ama yanına `systemLogger.log(...)` çağrısı ekle. Her çağrıya anlamlı bir hata kodu ver (`EXPORT_UPLOAD_FAILED`, `METADATA_ENRICHMENT_APPLE_429`, `YTMUSIC_PLAYLIST_CREATE_FAILED` gibi).

**5. Test**

- Log yazma başarısız olursa ana işlem çökmüyor (izolasyon testi)
- Hata kodu ve seviye doğru düşüyor
- `ip_addr` hiçbir log satırında yok

Commit: `feat: add structured system logging to DB with error codes`

---

## GÖREV C — Geliştirme Portu Değişimi

### Bağlam

Next.js varsayılan olarak `localhost:3000` portunu kullanıyor. Bu proje birden fazla aktif projesi olan bir ortamda geliştiriliyor ve `3000`, `3001`, `3002`, `3003` portları muhtemelen başka projeler tarafından zaten kullanılıyor. Rosso'nun kendine özel, çakışma riski düşük bir portu olmalı.

### Yapılacak

Önce mevcut sistemdeki port referanslarını tara:
- `package.json` içindeki `dev` ve `start` script'leri
- `.env.local` veya `.env.example` içinde `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL` veya benzeri alanlar varsa
- `supabase/config.toml` içinde Supabase'in redirect URL'leri
- `src/` içinde `localhost:3000` geçen sabit string'ler (auth callback URL'leri, CORS ayarları vb.)

Belirleme kriterin: `3000`-`3099` aralığından kaçın (yaygın). `3847` portunu kullan — bu aralık tipik geliştirme araçları tarafından kullanılmaz ve akılda kalıcıdır.

Tüm referansları `3847` ile güncelle. `.env.example` dosyasında `PORT=3847` ve `NEXT_PUBLIC_APP_URL=http://localhost:3847` satırlarının bulunduğundan emin ol. `package.json` `dev` script'ini `next dev -p 3847` olarak güncelle.

**Not:** Supabase auth callback redirect URL'lerinde `localhost:3000` geçiyorsa bunları da `3847` ile güncelle — ancak Supabase Dashboard'da da güncellenmesi gerektiğini bir yorum olarak belirt, kodu sen düzeltirsin ama dashboard'u kullanıcı güncelleyecek.

Commit: `chore: change dev port to 3847 — avoid common port conflicts`

---

## Kapanış

Üç görev tamamlanınca master plana yeni bir bölüm ekle:
Altyapı Güçlendirme Notları (Faz 0.x — 2026-06-17)

Token yaşam döngüsü: refresh eşikleri, Apple reauth flag, JWT stateless garantisi doğrulandı
Merkezi log sistemi: system_logs tablosu, server-side ve worker logger, mevcut catch bloklarına entegre
Dev portu: 3847 (tüm referanslar güncellendi)


Sonra build + test:
- `npm run build` — sıfır hata
- `npm run type-check` — sıfır hata
- `npm run lint` — sıfır uyarı
- `npm run test` — yeşil
- `pytest` (worker/) — yeşil
# Rosso — Görev Paketi (Öncelik Sırası: Export Fix → Mimari Güçlendirme → UI Redesign)

## Başlamadan Önce Oku

Aşağıdaki referans dosyaları sırasıyla tara, sonra göreve geç:
- `project rules` (temel kurallar)
- 'export-system-update.md'
- `2026-06-16-rosso-master-production-plan.md` (master plan)
- `re-design.md` (Faz 2.7 görev listesi)
- `brillian-idea-isrc-missing-data.md` (ISRC mimari kararlar)

Her görevi bitirince `npm run build && npm run type-check && npm run lint && npm run test` çalıştır. Hata varsa o görevden çıkma, düzelt.

---

## ÖNCELIK 1 — Export Pipeline: Aktif Hatalar

Faz 3 "tamamlandı" işaretli ama gemini ile beraber birkaç kez export data yükledim denedim ve biryerlerde hatalar verdi, supabase'de completed olarak bir export job var şuan ama veriyi göremiyorum. Bu denemeleri Uğur Acıelma hesabıyla yaptım. production'da iki hata rapor edildi. Kodu incele, kendi teşhisini koy, düzelt.

### 1A — UI → API Çağrısı Sorunu

`src/app/(dashboard)/settings/spotify-export.tsx` dosyasını aç. Bileşenin upload işlemini nasıl tetiklediğine bak. Eğer bir API route fonksiyonu doğrudan import edilerek çağrılıyorsa, bu Next.js'te geçerli bir pattern değildir — HTTP endpoint'leri `fetch()` ile çağrılmalıdır. Import'ları ve tetikleme mekanizmasını incele; gerekli düzeltmeyi yap.

### 1B — 404 Sorunu

`/api/export/upload` endpoint'i 404 dönüyor. Olası nedenler: `.next` cache'i, Turbopack derleme state'i veya `route.ts` dosyasında bir build hatası. Önce dosyanın varlığını ve Next.js App Router kurallarına (`app/api/.../route.ts`, export edilen HTTP metod isimleri) uygunluğunu doğrula. Sonra geliştirme sunucusunu temiz başlat (`.next` kaldırılarak). Sorun devam ederse `route.ts` içinde import veya syntax hatası ara.

### 1C — Ghost Data (Asılı Kayıtlar)

`export_jobs` tablosunda `queued` statüsünde takılı kalan kayıtlar oluşabiliyor. `src/app/api/export/upload/route.ts` içinde pgmq mesajı gönderme adımının hata senaryosunu incele. Mesaj gönderilemediğinde `export_jobs` kaydının `failed` statüsüne çekilip çekilmediğini kontrol et; çekilmiyorsa ekle.

---

## ÖNCELIK 2 — Mimari Güçlendirme: Master Plan Güncellemesi

Bu iki teknik risk master plana henüz işlenmedi. Kodu yazmadan önce `2026-06-16-rosso-master-production-plan.md` dosyasını güncelle; sonra kodu yaz.

### 2A — Apple Music 429 Fallback

`worker/jobs/metadata_enrichment.py` dosyasını (veya Apple API'yi çağıran servis katmanını) aç. Apple Music API'nin `429 Too Many Requests` döndürdüğü senaryoda `Retry-After` header'ının her zaman gelmediğini varsay. Header yoksa ne oluyor? Eğer sabit bir bekleme veya hemen hata fırlatma varsa, bunun yerine exponential backoff uygula: ilk deneme 5sn, ikinci 10sn, üçüncü 20sn. Maksimum retry sayısını belirle. Bu davranışı `metadata_enrichment.py` içine yaz ve master plandaki ilgili göreve (Görev 3.8, Adım 5) işle.

### 2B — Kuyruk Önceliklendirmesi (Queue Starvation)

Worker şu an `process_export` (kullanıcı tetiklemeli, anlık) ve `enrich_metadata` (pg_cron tetiklemeli, arka plan) işlerini aynı kuyruktan mı yoksa farklı kuyruktan mı çekiyor? `worker/main.py` ve `worker/queue.py` dosyalarını incele. Eğer aynı kuyrukta birleşiyorlarsa veya bir öncelik mekanizması yoksa, kullanıcının beklediği export işlerinin arka plan zenginleştirme job'ları tarafından bloke edilebileceği bir risk var. Mimariyi incele ve önerinle birlikte bir çözüm uygula — ya ayrı kuyruk, ya pgmq priority alanı, ya da izole thread. Tercihini ve gerekçeni master plana yaz.

### 2C — Geriye Dönük Faz Taraması

`2026-06-16-rosso-master-production-plan.md` içinde `✅ TAMAMLANDI` işaretli Faz 1, 2, 2.5, 3 ve 5 bölümlerini tara. Yukarıdaki 2A ve 2B değişiklikleri, ISRC Bridge eklentisi veya yeni JWT akışları bu fazlarda halihazırda "tamamlandı" sayılan bir adımı etkiliyorsa, o adımı `- [ ]` olarak işaretle ve açıklama ekle. Mevcut çalışan auth, upload ve realtime mekanizmalarına dokunma — sadece etkilenen kısımları tespit et ve işaretle.

---

## ÖNCELIK 3 — UI Redesign (Faz 2.7)

`re-design.md` dosyasını referans al. Görevleri sırayla uygula. Her görev sonrası build ve test çalıştır.

### 3A — Global Token Revizyonu (`src/app/globals.css`)

Light mode arka planını `#F5F5F7`, metin rengini `#1D1D1F` olarak güncelle. Dark mode değerlerini `design.md` ile kontrol et. `next-themes` geçişlerinde `border-border` ve kart arka planlarının tutarlı davrandığını doğrula.

### 3B — Çekirdek UI Componentleri

`src/components/ui/` altındaki `card.tsx`, `button.tsx`, `input.tsx`, `toggle.tsx` dosyalarını aç. `re-design.md` Görev 2'deki listeyi uygula: gölge derinliği, `transition-all duration-300 ease-in-out`, `rounded-xl`/`rounded-2xl`, amber yoğunluğu azaltma, ikincil buton soft border. Boyut ve layout dayatma — flex/grid kararlarını Tailwind'e bırak.

### 3C — Sidebar (`src/components/nav/sidebar.tsx`)

Aktif nav item için amber arka plan veya kalın çizgi kaldır. Aktif öge: metin/ikon tam opak + yanında 4px amber dot. Pasif ögeler: `opacity-50`. Sol alt profil alanı ve tema toggle (`light-dark-mode-toggle.css`) hizalamasını ve padding değerlerini sabitle.

### 3D — Boş Durum (Empty State) Bileşenleri

`src/components/ui/skeleton.tsx` ve boş durum barındıran sayfalara bak (`settings/automations` dahil). İkon boyutunu büyüt, `opacity-20` uygula, `space-y-3` dikey boşluğu rafine et. CTA butonunun etrafında geniş negatif alan bırak.

---

## Kapanış Kapısı

Tüm görevler bitince:
- `npm run build` — sıfır hata
- `npm run type-check` — sıfır hata  
- `npm run lint` — sıfır uyarı
- `npm run test` — tüm testler yeşil
- `pytest` (worker dizininde) — tüm testler yeşil

Sonra commit'leri hazırla. Her öncelik grubu ayrı commit olsun:
- `fix: resolve export upload route and ghost job state`
- `feat: add apple 429 exponential backoff and queue priority isolation`  
- `style: premium ui redesign phase 2.7`