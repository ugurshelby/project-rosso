Project Rosso — AI Assistant Guidelines
1. Core Workflow & Directives
Daily Logging: Her prompt sonrasında, yapılan işlemleri kısa ve net bir şekilde günün tarihiyle 0.logs/ klasörüne kaydet.

Strict Typing: Yalnızca TypeScript kullan. any kullanımı kesinlikle yasaktır; eksiksiz interface ve type tanımlamaları yap.

Service Isolation: Platform entegrasyonları izole edilmiş microservice mantığıyla çalışmalıdır. Herhangi bir platform servisi (ör. YT Music) çökerse fail-safe devreye girmeli ve ana sistem çalışmaya devam etmelidir.

Database Actions: Doğrudan şema değişikliği yapma. Tüm veritabanı operasyonları için supabase/migrations/ altında yeni bir migration dosyası oluştur.

2. Architecture & Data Model
Universal Identification: Şarkılar platform bağımsız olarak ISRC kodları ile eşleştirilir. Cross-platform matching sürecinin tek kaynağı (SSOT) budur.

Event Structure: play_events tablosunda content_type (music, podcast, audiobook, unknown) ayrımı zorunludur.

Fault-Tolerant Ingestion: track_id alanı nullable tutulmalıdır. Eğer ISRC veya metin eşleşmesi başarısız olursa, event silinmez; raw_track_name ve raw_artist_name kaydedilerek daha sonra retry mekanizması için bekletilir.

Analytic Integrity: Atlanan şarkılar veritabanından silinmez, skipped=true flag'i ile işaretlenir (İstatistiksel analizler için gereklidir).

3. Platform Integrations & Limitations
Her platformun API çağrıları try/catch blokları ile sarılmalı ve spesifik rate limit kurallarına göre yönetilmelidir:

Spotify: Development Mode kısıtlamaları altındadır. Sadece açık endpoint'ler (/me/top, /me/playlists, vb.) ve data export kullanılır.

YouTube Music: Resmi API yoktur. ytmusicapi (Python) izole bir servis olarak çalışır. Günlük 10.000 unit quota limitine (YouTube Data API v3) dikkat edilmelidir.

Apple Music: MusicKit JS ve JWT Developer Token gerektirir. Kullanıcının aktif aboneliği kontrol edilmeli ve maksimum 6 aylık JWT token için otomatik yenileme (auto-refresh) mantığı kurulmalıdır.

4. Security & Compliance
Data Privacy (GDPR): Cascade delete zorunludur. Kullanıcı silindiğinde ona ait tüm veriler (tokenlar, loglar, eventler) yok edilmelidir. Spotify export'undan gelen ip_addr gibi kişisel veriler asla veritabanına yazılmaz.

Key Management: Service role key ve Apple JWT private key kesinlikle client-side'a sızdırılmamalıdır. Yalnızca anon key client tarafında, katı RLS (Row Level Security) kuralları ile kullanılabilir.

5. Data Processing (Spotify ZIP Exports)
pg-boss ile yönetilen işleme kuyruğunda aşağıdaki filtreleme kuralları geçerlidir:

ms_played < 5000 (5 saniyeden kısa) dinlemeleri discard et.

Aynı timestamp ve uri değerine sahip duplicate kayıtları discard et.

track_name = null olan verileri classification sürecine sok (podcast veya audiobook kontrolü).

identity.json dosyasını sadece işle ve ardından güvenli bir şekilde sil.

6. Design Tokens & Taste Skill (CRITICAL)
Arayüz bileşenlerinde generic tasarımlardan kaçınılacak, aşağıdaki katı premium estetik kuralları uygulanacaktır:

Premium Spacing & Negative Space: Elementleri sıkıştırma. Bölümler arası padding'leri üst sınırlarda tut (py-12, md:py-16). Card yapılarında iç padding'leri geniş bırak (p-6, p-8).

Minimalist Typography: Geist font ailesi kullanılacaktır. Karakter aralıklarını daralt (tracking-tight). İkincil metinlerde (text-muted-foreground) ağırlığı düşür (font-normal veya font-light).

Component Fluidity: design-components/ içindeki bileşenleri React'e aktarırken, sabit genişlik/yükseklik (width/height) dayatmalarını kaldır. Tailwind'in responsive layout esnekliğini kullan ancak animasyon hızlarını, easing eğrilerini ve gölge (blur/radius) derinliklerini birebir koru.