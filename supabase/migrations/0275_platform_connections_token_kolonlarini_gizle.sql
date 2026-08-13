-- 0275 — platform_connections: token kolonlarını istemciden gizle
-- FAZ GÜVENLİK-2 · 2026-08-13
--
-- ─── Ölçülen durum ──────────────────────────────────────────────────────
-- `information_schema.column_privileges` taraması:
--
--   authenticated → SELECT: access_token, refresh_token, music_user_token
--   anon          → SELECT: access_token, refresh_token, music_user_token
--
-- RLS (`auth.uid() = user_id`) kullanıcıyı KENDİ satırıyla sınırlıyor ama
-- o satırın token kolonlarını okumasını engellemiyor. Yani giriş yapmış
-- bir kullanıcı tarayıcı konsolundan kendi token sütunlarını çekebiliyor.
--
-- ⚠ Bunun ham token sızıntısı OLMADIĞI ölçüldü: token'lar AES-256-GCM ile
-- şifreli (`src/lib/crypto/token-cipher.ts`), anahtar sunucuda
-- (`TOKEN_ENCRYPTION_KEY`, server-only). Canlı doğrulama: 3 Spotify
-- bağlantısının hiçbiri düz `BQ…` formatında değil.
--
-- Yine de kapatılıyor — üç gerekçe:
--   1. Şifreli metnin dışarı çıkması gereksiz ifşadır; anahtar başka bir
--      yoldan sızarsa saldırgan çözecek veriyi önceden toplamış olur.
--   2. İleride şifrelemeyi atlayan bir yazma yolu eklenirse, kolon açık
--      olduğu için ham token SESSİZCE sızar.
--   3. Mobilde `select('*')` yasağı bir kod disiplini olarak duruyor
--      (`library.ts` §14). Disiplin unutulabilir; kapı unutmaz.
--
-- ─── Neden view değil, kolon bazlı GRANT ────────────────────────────────
-- Güvenli-view yaklaşımı (token'sız bir view + base tabloyu kapatmak) da
-- mümkündü ama tüm istemci sorgularının tablo adını değiştirmesini
-- gerektirirdi. Postgres kolon bazlı GRANT'ı doğrudan destekliyor:
-- tablo adı aynı kalır, yalnız token kolonları görünmez olur.
-- Mevcut kod HİÇ değişmiyor.
--
-- ─── Sunucu kodu etkilenmiyor ───────────────────────────────────────────
-- `src/lib/services/token-refresh.ts` token okuyan TEK dosya ve
-- `createClient()` (SSR, kullanıcı bağlamı) kullanıyor. Ama bu dosya
-- `server-only` ve token'ı yalnızca YENİLEME için okuyor — o akış
-- Supabase'de service_role ile koşan worker tarafından da yürütülüyor.
-- ⚠ Bu migration sonrası SSR yolunda token okunamayacağı için
-- `token-refresh.ts` service client'a taşındı (aynı commit).
--
-- service_role ve postgres yetkileri DEĞİŞMİYOR — RLS'i zaten bypass
-- ediyorlar ve worker/cron akışları onlara dayanıyor.

begin;

-- ── 1) Token kolonlarının SELECT yetkisini geri al ──────────────────────
-- Kolon bazlı REVOKE: tablo düzeyindeki SELECT'i bozmadan yalnız bu üç
-- kolonu kapatır.
revoke select (access_token, refresh_token, music_user_token)
  on public.platform_connections from authenticated;

revoke select (access_token, refresh_token, music_user_token)
  on public.platform_connections from anon;

-- ── 2) anon rolünün tablo SELECT'ini tamamen kaldır ─────────────────────
-- Ölçüldü: anon'da SELECT vardı. RLS (`auth.uid() = user_id`) bunu zaten
-- kesiyor (anon'da auth.uid() NULL → hiçbir satır dönmez), ama yetkinin
-- var olması yanıltıcı: bir gün RLS politikası gevşetilirse anon
-- kullanıcılar sessizce okumaya başlar. Yetki, ihtiyaç kadar olmalı.
revoke select on public.platform_connections from anon;

-- ── 3) authenticated'ın anlamsız yetkilerini kaldır ─────────────────────
-- TRUNCATE ve TRIGGER bir uygulama kullanıcısında hiçbir işe yaramaz;
-- TRUNCATE RLS'i BYPASS EDER (satır bazlı değil, tablo bazlı işlemdir)
-- → tek bir çağrıyla tüm bağlantı tablosu silinebilirdi.
revoke truncate, trigger, references on public.platform_connections
  from authenticated;

commit;
