-- 0341 — platform_connections.oauth_client_id: bağlantı HANGİ app'le kuruldu (2026-09-23)
--
-- BYOC (0339) sonrası gözden geçirmede bulundu: token yenileme, kullanıcının
-- BYOC kaydı varsa HEMEN onun kimliğini kullanıyordu. Ama BYOC kaydı OAuth
-- tamamlanmadan önce yazılıyor (POST /api/spotify/byoc → sonra /authorize).
-- Kullanıcı paylaşılan app'le zaten bağlıysa ve BYOC OAuth'u yarıda kalırsa,
-- elindeki refresh_token paylaşılan app'e aitken yenileme BYOC kimliğiyle
-- denenir → Spotify `invalid_client` döner → saatlik senkron bağlantıyı
-- düşürür. Efendim'in kendi test senaryosu tam buydu.
--
-- Çözüm: refresh_token'ı ÜRETEN app'in client_id'si bağlantıyla birlikte
-- saklanır; yenileme her zaman o app'in kimliğiyle yapılır.
--   • NULL (eski bağlantılar) → paylaşılan app (0339 öncesi tek yol buydu)
--   • paylaşılan env id'sine eşit → paylaşılan app
--   • BYOC client_id'sine eşit → BYOC
--   • hiçbiri → yenilenemez (kimlik silinmiş/değişmiş, yeniden bağlanmalı)
--
-- client_id gizli değil (Spotify'ın /authorize URL'sinde açık parametre).
-- Eklemeli, geri alınabilir; mevcut satırlar NULL kalır = bugünkü davranış.
--
-- Uygulama: `db-migration-uygula.mjs` ağda takıldı (doğrudan Postgres
-- bağlantısı); dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

ALTER TABLE public.platform_connections
  ADD COLUMN IF NOT EXISTS oauth_client_id text;
