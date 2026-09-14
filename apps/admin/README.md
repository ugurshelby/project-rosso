# Rosso Admin Paneli (`@rosso/admin`)

Rosso ekosisteminin operasyonel durumunu, veri akışını, arka plan işçilerini ve servis sağlığını anlık olarak izlemek ve yönetmek için geliştirilmiş merkezi kontrol kulesidir.

> **Temel Mühendislik İlkesi:** *"Rosso çökse bile admin ayakta kalmalı."*  
> Veri tabanında bir tablo kilitlense, bir harici API çökse veya tek bir sorgu patlasa dahi, admin paneli tümden çökmez; hata bölüm bazında yalıtılır (`allSettled`) ve teşhis sunmaya devam eder. Ayrıca **"Yokluk başarı sayılmaz"** kuralı geçerlidir; bir cron hiç çalışmamışsa "sorunsuz" değil, **kritik** kabul edilir.

---

## 🚀 Hızlı Başlangıç

Admin paneli Next.js 16 (App Router) ve React 19 ile bağımsız bir portta çalışır.

### Kurulum

```bash
# Proje kökünden veya apps/admin dizininden
npm install
```

### Geliştirme Sunucusu

Admin paneli **3848** portunda ayağa kalkar:

```bash
# apps/admin dizininde
npm run dev

# veya monorepo kökünden
npm run dev:admin # (veya package.json altındaki komutla)
```

Erişim: `http://localhost:3848/admin`

---

## 🔑 Ortam Değişkenleri (`.env.local`)

`apps/admin/.env.local` dosyası aşağıdaki değişkenleri içermelidir:

```env
# Supabase Bağlantısı
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...

# Çift Kademeli Admin Güvenliği
ADMIN_PIN=123456                        # 6 haneli sayısal yönetici PIN kodu
ADMIN_SESSION_SECRET=super-secret-key-at-least-32-chars-long # HS256 JWT oturum anahtarı

# Güvenlik & CSP (Opsiyonel)
CSP_NONCE_MODE=on                       # 'on' | 'off' (Dinamik panelde CSP nonce uygular)
NEXT_PUBLIC_ROSSO_APP_URL=http://localhost:3000 # Rosso ana uygulamasına geri dönüş linki
```

---

## 🛡️ Güvenlik Mimarisi (3 Aşamalı Koruma)

Admin paneli en hassas operasyonel verileri ve servis anahtarlarını barındırdığı için katı bir güvenlik silsilesine sahiptir:

1. **Katman 1 — Supabase Auth & Role Kontrolü:**
   - Kullanıcı Supabase oturumuna sahip olmalıdır.
   - Kullanıcının `app_metadata.role === 'admin'` olmalıdır (kullanıcı tarafından manipüle edilemez metadata).
2. **Katman 2 — 6 Haneli Donanımsal/Kişisel PIN Doğrulaması:**
   - Rol kontrolünü geçen yönetici `/admin/verify` ekranına yönlendirilir.
   - Doğru PIN girildiğinde, `ADMIN_SESSION_SECRET` ile imzalanmış, 8 saat ömürlü HttpOnly `admin_session` JWT çerezi atanır.
3. **Katman 3 — Brute-Force & Güvenlik Kalkanı:**
   - **Rate Limiting:** IP bazlı 5 hatalı denemede 15 dakika otomatik kilitlenme (`checkRateLimit`, `timingSafeEqual`).
   - **Login Guard:** `/api/admin/login-guard` ile oturumsuz brute-force takibi.
   - **CSP Nonce:** Sayfa betiklerinde dinamik CSP Nonce enjeksiyonu (`ADMIN_CSP_NONCE_HEADER`) ile XSS saldırılarına karşı tam koruma.

---

## 🧭 Panel Modülleri ve Sayfalar

### 1. Sistem Kontrol Paneli (`/admin`)
Sistemin anlık sağlık durumunu tek bakışta özetleyen ana dashboard:
- **Worker Nabzı (Worker Health):** Arka plan işçisinin canlılık durumu (En üstte konumlanır; worker düştüyse alttaki sayıların bayatladığı hemen anlaşılır).
- **Akıllı KPI Kartları:** Eşikli durum rozetleri (`ok`, `warn`, `critical`, `unknown`) ve ışığın neden yandığını açıklayan gerekçe metinleri:
  - Kullanıcı sayısı ve günlük yeni kayıtlar
  - Toplam dinleme olayları (`play_events`) ve parça kataloğu (`tracks`)
  - Tür zenginleştirme oranı (`genre enrichment %`) ve başarısızlık yüzdesi
  - İçe aktarım işleri kuyruğu ve hata oranları
  - Dış API ceza/kota aşımları (`cooldowns`)
- **Cron Sağlık Matrisi:** Kritik arka plan cron'larının (Enrichment, Export, Spotify live follow, Playlist yenileme) canlılık takibi.
- **Spotify Dev Mode Kapasite Tablosu:** Spotify Geliştirici Modundaki kullanıcı kotası (kota doluluk uyarısı, bekleme listesi, allowlist ekleme/çıkarma).
- **API Kota ve Ceza Tablosu:** Harici sağlayıcılardan (Deezer, Last.fm, Spotify) alınan 429 rate limit cezalarının süresi ve nedenleri.

### 2. Kullanıcı Yönetimi (`/admin/users`)
- Kullanıcı arama (`?q=email`) ve URL tabanlı sayfalama (`?page=N`).
- Bağlı platformlar rozeti (Spotify, Apple Music, YouTube Music).
- Kullanıcının içe aktarma iş adedi (`export_jobs`).
- Sosyal profil durumu (Kullanıcı adı, keşfedilebilirlik, silinme bayrağı).
- Güvenli kullanıcı sorgulama (Bellek şişmesini önlemek için yalnızca o sayfada görüntülenen ID'ler için alt tablolar birleştirilir).

### 3. İşler ve Boru Hattı (`/admin/jobs`)
- İçe aktarım işleri listesi (`export_jobs`): İşlem adımı (`pipeline_step`), işlenen/toplam dinleme olayı, hata adedi.
- Başarısız veya takılı kalan işler için **Manuel Yeniden Deneme (`RetryButton`)**.
- Arka plan işlem geçmişi (`pipeline_runs`): Tür zenginleştirme ve export süreçlerinin başarı/hata kayıtları.

### 4. Sistem Teşhis & Sağlık (`/admin/system`)
- **Bölüm Bazlı Arıza İzolasyonu:** Sayfadaki her panel bağımsız yüklenir (`settle`); biri çökse bile hata mesajı kendi kutusunda izole edilir.
- **Hata Akışı (Error Stream):** Son 7 günün `system_logs` tablosundaki hata ve uyarıların gruplanmış görünümü.
- **İçe Aktarım Kapsamı (Import Coverage):** Kullanıcıların dinleme geçmişlerindeki eksik parça ve kapsam oranları (`coverageVerdict`).
- **Cron Watch (Tam Envanter):** Sistemde tanımlı 22+ cron görev türünün beklenen periyotları, son çalışma zamanları ve sessiz durma uyarıları.
- **API Cooldowns Yönetimi:** Aktif rate-limit cezalarının detayı ve acil durumlar için **Cezayı Elle Kaldırma Butonu (`CooldownDeleteButton`)**.

### 5. Platform Senkronizasyonları (`/admin/platform-sync`)
- Platform bazlı aktif/toplam bağlantı istatistikleri.
- Platform cron'larının son çalışma durumları:
  - Spotify Recently Played (Canlı dinleme takibi)
  - Spotify Playlist Refresh / CRUD
  - YouTube Music Liked Videos & Listening History

---

## 📊 Eşik ve Alarm Sistemi Mantığı (`thresholds.ts`)

Panelde hiçbir metrik çıplak bir sayı olarak bırakılmaz. Her verinin bir sağlık eşiği vardır:

| Seviye | Anlamı | Davranış |
| :--- | :--- | :--- |
| **`ok`** | Sağlıklı | Metrik hedeflenen değer aralığında. |
| **`warn`** | Uyarı | Dikkat gerektiren bir birikme veya gecikme var. |
| **`critical`** | Kritik | Sistem durmuş, boru hattı tıkanmış veya cron aksamış. |
| **`unknown`** | Bilinmiyor | Veri yoksa asla "başarılı" sayılmaz, bilinmeyen olarak işaretlenir. |

Her durum, arayüzde rengiyle birlikte mutlaka **açıklayıcı bir neden cümlesi** ile sunulur.

---

## 🧪 Testler ve Doğrulama

Admin modülü kritik eşiklerin, oturum güvenliğinin ve sayfalama mantığının bozulmaması için kapsamlı birim testlerine sahiptir:

```bash
# Testleri çalıştır
npm run test

# İzleme modunda çalıştır
npm run test:watch

# Tip kontrolü
npm run type-check

# Kod kalitesi kontrolü
npm run lint
```

### Başlıca Test Alanları
- `thresholds.test.ts`: Sağlık eşiklerinin sınır koşulları ve gerekçe mesajları.
- `cron-watch.test.ts`: Sessiz duran veya geciken zamanlanmış görevlerin tespiti.
- `csp.test.ts`: CSP Nonce oluşturma ve başlık doğrulama.
- `sayfalama.test.ts`: Arama terimi temizleme ve sayfalama sınır hesapları.
- `stats.test.ts`: İstatistik derleme ve metriksel doğruluk.
- `system-logs.test.ts`: Log gruplama ve özetleme mekanizması.
