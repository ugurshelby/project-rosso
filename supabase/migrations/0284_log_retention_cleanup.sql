-- ============================================================
-- 0284 — Operasyonel log ve cron kayıtları temizliği (Retention Cleanup)
--
-- Free tier veritabanı boyutunu (500 MB) korumak için 30 günden eski
-- rutin cron loglarını (pipeline_runs, system_logs, api_cooldowns) temizler.
-- Dinleme geçmişi (play_events), kullanıcı profilleri veya katalog asla silinmez.
-- Idempotent: CREATE OR REPLACE FUNCTION.
-- ============================================================

CREATE OR REPLACE FUNCTION public.cleanup_old_logs(p_days_to_keep integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days int := coalesce(p_days_to_keep, 30);
  v_runs_deleted int := 0;
  v_sys_logs_deleted int := 0;
  v_cooldowns_deleted int := 0;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- 1. pipeline_runs: Başarılı veya boş geçmiş rutin cron kayıtları (30 gün)
  WITH deleted AS (
    DELETE FROM public.pipeline_runs
    WHERE created_at < now() - (v_days || ' days')::interval
      AND outcome IN ('success', 'empty', 'partial')
    RETURNING 1
  )
  SELECT count(*) INTO v_runs_deleted FROM deleted;

  -- Hatalı kayıtları 90 gün tut, daha eskisini temizle
  WITH deleted_err AS (
    DELETE FROM public.pipeline_runs
    WHERE created_at < now() - interval '90 days'
    RETURNING 1
  )
  SELECT v_runs_deleted + count(*) INTO v_runs_deleted FROM deleted_err;

  -- 2. system_logs: 30 günden eski sistem logları
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'system_logs') THEN
    WITH deleted_sys AS (
      DELETE FROM public.system_logs
      WHERE created_at < now() - (v_days || ' days')::interval
      RETURNING 1
    )
    SELECT count(*) INTO v_sys_logs_deleted FROM deleted_sys;
  END IF;

  -- 3. api_cooldowns: Süresi 7 günden önce dolmuş eski cooldown kayıtları
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'api_cooldowns') THEN
    WITH deleted_cd AS (
      DELETE FROM public.api_cooldowns
      WHERE blocked_until < now() - interval '7 days'
      RETURNING 1
    )
    SELECT count(*) INTO v_cooldowns_deleted FROM deleted_cd;
  END IF;

  RETURN jsonb_build_object(
    'pipeline_runs_deleted', v_runs_deleted,
    'system_logs_deleted', v_sys_logs_deleted,
    'api_cooldowns_deleted', v_cooldowns_deleted,
    'days_threshold', v_days
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cleanup_old_logs(integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.cleanup_old_logs(integer) TO service_role;

-- pipeline_runs.run_type CHECK constraint'ine 'log_cleanup' eklenir
ALTER TABLE public.pipeline_runs
  DROP CONSTRAINT IF EXISTS pipeline_runs_run_type_check;

ALTER TABLE public.pipeline_runs
  ADD CONSTRAINT pipeline_runs_run_type_check
  CHECK (run_type = ANY (ARRAY[
    'export'::text,
    'enrichment'::text,
    'spotify_recently_played'::text,
    'playlist_refresh'::text,
    'nightly_sync'::text,
    'ytmusic_liked'::text,
    'ytmusic_history'::text,
    'taste_refresh'::text,
    'recap_refresh'::text,
    'auto_playlist'::text,
    'catalog_backfill'::text,
    'migration_queue'::text,
    'match_batch'::text,
    'isrc_backfill'::text,
    'cover_backfill'::text,
    'account_purge'::text,
    'artist_image_backfill'::text,
    'journey_pkg'::text,
    'taste_pkg'::text,
    'pattern_pkg'::text,
    'stats_pkg'::text,
    'period_pkg'::text,
    'mood_pkg'::text,
    'playlist_reco_pkg'::text,
    'log_cleanup'::text        -- 0284: Rutin log temizliği
  ]));

