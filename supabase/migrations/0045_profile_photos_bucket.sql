-- ============================================================
-- 0045_profile_photos_bucket.sql
-- FAZ SOCIAL S2 — profil fotoğrafları için PRIVATE storage bucket + RLS.
-- Otorite: spec §4 (foto pipeline), Modül 4.6.
--
-- Bucket private (public=false) → yalnız signed URL ile okunur.
-- Klasör düzeni: profile-photos/{user_id}/{uuid}.webp  (ilk path segmenti = sahip)
-- Yazma/silme yalnız sahibi; okuma sahibi + değil-block başkaları.
-- EXIF/GPS strip uygulama katmanında (server re-encode) yapılır.
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profile-photos',
  'profile-photos',
  false,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ── Bucket RLS: storage.objects üzerinde policy'ler ──────────────────────────
-- İlk klasör segmenti (storage.foldername(name))[1] = sahip user_id.

DROP POLICY IF EXISTS pp_bucket_insert ON storage.objects;
CREATE POLICY pp_bucket_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS pp_bucket_update ON storage.objects;
CREATE POLICY pp_bucket_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS pp_bucket_delete ON storage.objects;
CREATE POLICY pp_bucket_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Okuma: sahibi her zaman; başkaları yalnız block yoksa (signed URL üretimi
-- server tarafında olsa da, RLS ikinci savunma hattı).
DROP POLICY IF EXISTS pp_bucket_select ON storage.objects;
CREATE POLICY pp_bucket_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR NOT public.are_blocked(auth.uid(), ((storage.foldername(name))[1])::uuid)
    )
  );
