# Proje Rosso: Spotify Export Sistemi — Teknik Gelişim Günlüğü

## 1. Mimari Tasarım & İlk Hatalar
- **Başlangıç:** Sistem, Next.js API (upload) -> Storage -> Database (`export_jobs`) -> PGMQ -> Python Worker akışı üzerine kuruldu.
- **Sorun 1 (Ghost Data):** API, `pgmq` mesajı gönderemediğinde 500 hatası dönüyor ancak veritabanına açılan `queued` kaydı `failed` statüsüne çekilmediği için asılı kalıyordu.
- **Çözüm:** `route.ts` içerisine `try/catch` blokları eklenerek hata durumunda işlemin `failed` olarak güncellenmesi sağlandı.

## 2. RLS & Yetkilendirme Sorunları
- **Sorun 2 (Permission Denied):** `export_queue_send` fonksiyonu `42501` hatası veriyordu.
- **Sorun 3 (Session Downgrade):** `createServiceClient` fonksiyonu `@supabase/ssr` üzerinden çağrıldığı için, *service role* yetkisi kullanıcının *cookie* bilgisiyle eziliyor ve kısıtlanıyordu.
- **Çözüm:** - `export_queue_send` fonksiyonu için `GRANT EXECUTE` yetkisi verildi.
    - `createServiceClient`, `@supabase/ssr` yerine `server-side` güvenli olan `@supabase/supabase-js` ile güncellenerek RLS bypass mekanizması stabilize edildi.

## 3. Veri İşleme (Parser) Sorunları
- **Sorun 4 (Empty Results):** İşlem `completed` statüsüne geçiyor ancak `0 event` işleniyordu.
- **Tespit:** `worker/jobs/process_export.py` içindeki `classify_zip_entry` fonksiyonu, Spotify'ın güncel isimlendirme formatı olan `Streaming_History_` (alt çizgili) formatını tanımıyordu.
- **Çözüm:** Parser güncellenerek hem eski hem yeni formatlar desteklendi.

## 4. Güncel Durum & Çözülmesi Gereken Son İki Sorun
Sistemin şu anki durumunda karşılaştığımız son iki engel:

### A. Route Handler vs. Server Action Karışıklığı
- **Sorun:** UI bileşeninden (`spotify-export.tsx`) API route'unu (`/api/export/upload`) doğrudan JS fonksiyonu gibi import edip çağırmaya çalışıyorsun.
- **Çözüm:** Bu fonksiyonlar HTTP endpoint'idir; `fetch()` ile tetiklenmelidir. Import silinip yerine `fetch` metodu getirilmelidir.

### B. Route Not Found (404)
- **Sorun:** `/api/export/upload` endpoint'i `404` dönüyor.
- **Tespit:** Next.js *cache* mekanizması veya *Turbopack* derleme durumu güncel `route.ts` dosyasını görmüyor olabilir veya dosya sistemi *build* hatası barındırıyor.
- **Plan:** `.next` klasörünün silinmesi ve geliştirme sunucusunun temiz bir şekilde yeniden başlatılması gerekmektedir.