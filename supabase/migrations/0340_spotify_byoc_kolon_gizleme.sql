-- 0340 — spotify_byoc_credentials: client_secret kolonunu istemciden gizle
-- 2026-09-23, 0339'un hemen devamı — 0275'te platform_connections için
-- kurulan defans katmanını (token kolonlarını `authenticated`'dan REVOKE)
-- burada da uyguluyoruz.
--
-- RLS (`auth.uid() = user_id`) kullanıcıyı kendi satırıyla sınırlıyor ama
-- o satırın client_secret kolonunu okumasını engellemez. Sızıntı riski
-- 0275'teki kadar ciddi değil (client_secret AES-256-GCM ile şifreli,
-- anahtar server-only — çekse bile anlamsız metin görür) ama AYNI ilke
-- geçerli: şifreli metnin dışarı çıkması gereksiz ifşa, gelecekte
-- şifrelemeyi atlayan bir yazma yolu eklenirse kolon açık olduğu için
-- ham sır sessizce sızar. Yetki, ihtiyaç kadar olmalı — burada da.
--
-- client_id kasıtlı olarak AÇIK bırakılıyor: zaten Spotify'ın yetkilendirme
-- URL'sinde parametre olarak gidiyor, gizli değil; kullanıcı arayüzünün
-- "hangi app'e bağlısın" göstermesi için okunabilir kalması gerekiyor.
--
-- Sunucu kodu etkilenmiyor: BYOC kimlik bilgilerini okuyan tek yer
-- `lib/spotify/byoc.ts`, `createServiceClient()` kullanıyor (aynı 0275
-- deseni, token-refresh.ts ile aynı gerekçe).

begin;

revoke select (client_secret) on public.spotify_byoc_credentials from authenticated;
revoke select (client_secret) on public.spotify_byoc_credentials from anon;
revoke select on public.spotify_byoc_credentials from anon;
revoke truncate, trigger, references on public.spotify_byoc_credentials from authenticated;

commit;
