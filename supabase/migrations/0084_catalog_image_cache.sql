-- ============================================================
-- 0084_catalog_image_cache.sql
-- Görsel kalıcı altyapısı — "lazy cache on view" (2026-07-14).
-- Otorite: docs/plans/active/gorsel-kalici-altyapi-oneri.md
--
-- track/artist/playlist kapak görselleri artık ilk görüntülemede
-- Spotify'dan indirilip bizim Storage'ımıza yüklenir, DB'ye kalıcı URL
-- yazılır. Görseller Spotify'da zaten herkese açık ve kullanıcıdan
-- bağımsız (aynı track = aynı kapak) → bucket PUBLIC, profile-photos
-- (kişisel foto, private) deseninden bilinçli olarak ayrılıyor.
-- ============================================================

ALTER TABLE public.tracks    ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.artists   ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.playlists ADD COLUMN IF NOT EXISTS image_url TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'catalog-images',
  'catalog-images',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Herkes okuyabilir (bucket zaten public, bu ikinci savunma hattı).
DROP POLICY IF EXISTS ci_bucket_select ON storage.objects;
CREATE POLICY ci_bucket_select ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'catalog-images');

-- Yazma yalnız service_role (RLS'i zaten bypass eder, bu policy'ler yalnız
-- netlik için). `authenticated` rolüne YAZMA izni verilmez — kanonik varlık
-- deposu, herhangi bir giriş yapmış kullanıcı rastgele dosya yazamamalı.
-- Kaydetme her zaman sunucu tarafı cacheImageInBackground()'dan gelir.
DROP POLICY IF EXISTS ci_bucket_insert ON storage.objects;
CREATE POLICY ci_bucket_insert ON storage.objects
  FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'catalog-images');

DROP POLICY IF EXISTS ci_bucket_update ON storage.objects;
CREATE POLICY ci_bucket_update ON storage.objects
  FOR UPDATE TO service_role
  USING (bucket_id = 'catalog-images');
