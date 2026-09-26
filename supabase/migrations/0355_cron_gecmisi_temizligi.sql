-- 0355 — cron.job_run_details ve pipeline_runs bakımı (worker/cron denetimi, 2026-09-26)
--
-- Bulgu: 5 dakikada bir çalışan 2 iş + diğerleri günde ~1000 satır üretir;
-- cleanup_old_logs yalnız pipeline_runs/system_logs/api_cooldowns'a bakıyordu,
-- cron.job_run_details sınırsız büyüyordu (free-tier 500 MB kotası).
-- Ek: 'sira' kaydı tutan yeni pipeline_runs satırları 'empty' yazılmaz (TS tarafı),
-- eski Python kalıntısı run_type'lar (ytmusic_*, nightly_sync, match_batch)
-- 90 gün kuralıyla zaten süpürülür.
-- Yalnız eklemeli: CREATE OR REPLACE FUNCTION (imza ve dönüş tipi aynı).

CREATE OR REPLACE FUNCTION public.cleanup_old_logs(p_days_to_keep integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_days int := coalesce(p_days_to_keep, 30);
  v_runs_deleted int := 0;
  v_sys_logs_deleted int := 0;
  v_cooldowns_deleted int := 0;
  v_cron_deleted int := 0;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  WITH deleted AS (
    DELETE FROM public.pipeline_runs
    WHERE created_at < now() - (v_days || ' days')::interval
      AND outcome IN ('success', 'empty', 'partial')
    RETURNING 1
  )
  SELECT count(*) INTO v_runs_deleted FROM deleted;

  WITH deleted_err AS (
    DELETE FROM public.pipeline_runs
    WHERE created_at < now() - interval '90 days'
    RETURNING 1
  )
  SELECT v_runs_deleted + count(*) INTO v_runs_deleted FROM deleted_err;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'system_logs') THEN
    WITH deleted_sys AS (
      DELETE FROM public.system_logs
      WHERE created_at < now() - (v_days || ' days')::interval
      RETURNING 1
    )
    SELECT count(*) INTO v_sys_logs_deleted FROM deleted_sys;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'api_cooldowns') THEN
    WITH deleted_cd AS (
      DELETE FROM public.api_cooldowns
      WHERE blocked_until < now() - interval '7 days'
      RETURNING 1
    )
    SELECT count(*) INTO v_cooldowns_deleted FROM deleted_cd;
  END IF;

  -- pg_cron çalışma geçmişi: 14 gün yeter (admin panel son 7 günü okur).
  IF to_regclass('cron.job_run_details') IS NOT NULL THEN
    WITH deleted_cron AS (
      DELETE FROM cron.job_run_details
      WHERE start_time < now() - interval '14 days'
      RETURNING 1
    )
    SELECT count(*) INTO v_cron_deleted FROM deleted_cron;
  END IF;

  RETURN jsonb_build_object(
    'pipeline_runs_deleted', v_runs_deleted,
    'system_logs_deleted', v_sys_logs_deleted,
    'api_cooldowns_deleted', v_cooldowns_deleted,
    'cron_job_run_details_deleted', v_cron_deleted,
    'days_threshold', v_days
  );
END;
$function$;
