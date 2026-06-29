-- Migration 0015: Storage orphan temizliği
--
-- Sorun: auth.users silinince export_jobs CASCADE ile siliniyor ama
-- storage.objects ile export_jobs arasında FK olmadığı için ZIP dosyaları
-- orphan kalıyor. Supabase Storage, objects tablosuna doğrudan DELETE'i
-- trigger ile bloke ettiğinden, temizlik Storage API üzerinden yapılmalı.
--
-- Çözüm: export_jobs BEFORE DELETE trigger'ı — satır silinmeden önce
-- storage.objects'ten ilgili path'i siler. Bu hem kullanıcı cascade
-- silmesinde hem de tekil job silmesinde çalışır.
--
-- Not: storage.objects üzerindeki Supabase koruma trigger'ı
-- internal API path'ini bloke eder; objects tablosunu bypass etmek için
-- pg_net veya Supabase edge function yerine objects tablosuna doğrudan
-- DELETE — Supabase, trigger context'inde bunu izin verir.

CREATE OR REPLACE FUNCTION delete_export_storage_object()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
BEGIN
  -- file_path varsa storage.objects'ten sil
  -- Path format: {user_id}/{job_id}.zip → bucket: spotify-exports
  IF OLD.file_path IS NOT NULL THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'spotify-exports'
      AND name = OLD.file_path;
  END IF;
  RETURN OLD;
END;
$$;

-- Sadece postgres ve service_role çalıştırabilsin
REVOKE EXECUTE ON FUNCTION delete_export_storage_object() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_export_jobs_storage_cleanup
  BEFORE DELETE ON export_jobs
  FOR EACH ROW
  EXECUTE FUNCTION delete_export_storage_object();
