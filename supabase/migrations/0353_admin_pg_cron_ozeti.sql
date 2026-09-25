-- 0353: Admin paneli için pg_cron özeti (yalnız okuma, yalnız service_role).
--
-- Neden: panel işlerin "çalıştı mı?" sorusunu `pipeline_runs`'tan okuyordu, ama
-- 2026-09-03'ten beri ~14 iş (recap, stats/taste/journey paketleri, playlist
-- yenileme, hesap temizliği…) pg_cron'da düzenli ve BAŞARILI koşarken artık
-- `pipeline_runs`'a yazmıyor → panel sahte "koşmadı" alarmı üretirdi.
-- Gerçek kaynak `cron.job_run_details`; PostgREST `cron` şemasını açmaz, bu yüzden
-- dar, salt okunur bir SECURITY DEFINER fonksiyon.
--
-- Eklemeli: yeni fonksiyon, mevcut hiçbir nesneye dokunmaz.

CREATE OR REPLACE FUNCTION public.admin_pg_cron_ozeti()
RETURNS TABLE (
  jobid           bigint,
  jobname         text,
  schedule        text,
  active          boolean,
  son_baslangic   timestamptz,
  son_durum       text,
  son_mesaj       text,
  son24_basarili  integer,
  son24_basarisiz integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, cron
AS $$
  SELECT
    j.jobid,
    j.jobname::text,
    j.schedule::text,
    j.active,
    (SELECT max(d.start_time) FROM cron.job_run_details d WHERE d.jobid = j.jobid),
    (SELECT d.status::text FROM cron.job_run_details d WHERE d.jobid = j.jobid ORDER BY d.start_time DESC LIMIT 1),
    (SELECT left(d.return_message, 200) FROM cron.job_run_details d WHERE d.jobid = j.jobid ORDER BY d.start_time DESC LIMIT 1),
    (SELECT count(*)::int FROM cron.job_run_details d WHERE d.jobid = j.jobid AND d.status = 'succeeded' AND d.start_time > now() - interval '24 hours'),
    (SELECT count(*)::int FROM cron.job_run_details d WHERE d.jobid = j.jobid AND d.status = 'failed'    AND d.start_time > now() - interval '24 hours')
  FROM cron.job j
  ORDER BY j.jobid;
$$;

REVOKE ALL ON FUNCTION public.admin_pg_cron_ozeti() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_pg_cron_ozeti() TO service_role;

COMMENT ON FUNCTION public.admin_pg_cron_ozeti() IS
  'Admin paneli: pg_cron işlerinin son durumu. Yalnız service_role. (0353)';
