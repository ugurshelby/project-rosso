-- ============================================================
-- 0009_storage.sql
-- Storage bucket + politikalar
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'spotify-exports',
  'spotify-exports',
  FALSE,
  524288000,
  ARRAY['application/zip', 'application/x-zip-compressed']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Kullanici kendi exportunu yukleyebilir" ON storage.objects;
CREATE POLICY "Kullanici kendi exportunu yukleyebilir"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Kullanici kendi exportunu gorebilir" ON storage.objects;
CREATE POLICY "Kullanici kendi exportunu gorebilir"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Kullanici kendi exportunu silebilir" ON storage.objects;
CREATE POLICY "Kullanici kendi exportunu silebilir"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
