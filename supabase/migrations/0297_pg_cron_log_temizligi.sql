-- 0297_pg_cron_log_temizligi.sql
-- docs/plans/cron-system.md ADIM 1 — "Eksik Hafif Cron Denetimi": pipeline_runs
-- ve system_logs tablolarında 30 günden eski kayıtları budayan bir cron
-- eksikti. `cleanup_old_logs(p_days_to_keep integer DEFAULT 30)` fonksiyonu
-- zaten mevcuttu (worker/app/cron/log_cleanup.py'nin Railway-dönemi Python
-- sürümü ve nightly.py dispatcher'ı artık tetiklenmiyor — Railway
-- sonlandırıldı, nightly.py'ye bağlı hiçbir GitHub Actions/pg_cron yok).
-- Bu migration aynı işi doğrudan SQL fonksiyonunu pg_cron'a bağlayarak yapar
-- (mevcut Job 2/6/7/8 desenine uygun — Python'a ihtiyaç duymaz).

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-log-cleanup-cron') THEN
    PERFORM cron.unschedule('rosso-log-cleanup-cron');
  END IF;
END $$;

-- Haftada bir, düşük trafik saatinde (Pazar 05:00 UTC = 08:00 TR).
SELECT cron.schedule(
  'rosso-log-cleanup-cron',
  '0 5 * * 0',
  $$SELECT public.cleanup_old_logs(30);$$
);
