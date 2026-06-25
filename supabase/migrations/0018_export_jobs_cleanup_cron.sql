-- Migration 0018: export_jobs otomatik 30 günlük temizleme cron'u
--
-- export_jobs tablosunda biriken eski completed/failed kayıtlar temizlenir.
-- pipeline_events ON DELETE CASCADE ile birlikte silinir (0017'de tanımlı).
-- Cron: her gece 03:00 UTC — düşük trafik saatinde çalışır.

-- pg_cron uzantısı yoksa bu migration sessizce devam eder (Railway'de kurulu).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    RAISE NOTICE 'pg_cron kurulu değil — cleanup cron atlandı';
  END IF;
END $$;

-- Varsa eski cron'u kaldır (idempotent)
SELECT cron.unschedule('export_jobs_cleanup')
WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'export_jobs_cleanup'
);

-- 30 günden eski completed/failed/cancelled job'ları sil
SELECT cron.schedule(
  'export_jobs_cleanup',
  '0 3 * * *',  -- her gece 03:00 UTC
  $$
    DELETE FROM public.export_jobs
    WHERE
      status IN ('completed', 'failed', 'cancelled')
      AND created_at < NOW() - INTERVAL '30 days';
  $$
);

-- Temizleme fonksiyonu (manüel çalıştırma için)
CREATE OR REPLACE FUNCTION public.cleanup_old_export_jobs(older_than_days integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.export_jobs
  WHERE
    status IN ('completed', 'failed', 'cancelled')
    AND created_at < NOW() - (older_than_days || ' days')::INTERVAL;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- RLS: sadece service_role çalıştırabilir
REVOKE EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) TO service_role;
