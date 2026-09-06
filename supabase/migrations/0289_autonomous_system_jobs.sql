-- 0289_autonomous_system_jobs.sql
-- Autonomous background schedules for:
-- 1. Dashboard, Taste, and Journey statistical packages (native Postgres)
-- 2. Recap generation and freezing (via Next.js API /api/cron/recap)
-- 3. Monthly auto-playlist generation (via Next.js API /api/cron/auto-playlists)

-- 1. Create all-user data refresh function (pure SQL, runs entirely inside Postgres)
CREATE OR REPLACE FUNCTION public.refresh_all_active_users_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net
AS $$
DECLARE
  r RECORD;
  v_users_count integer := 0;
  v_errors_count integer := 0;
  v_start_time timestamptz := clock_timestamp();
BEGIN
  FOR r IN (
    SELECT DISTINCT user_id FROM (
      SELECT user_id FROM play_events WHERE user_id IS NOT NULL
      UNION
      SELECT user_id FROM platform_connections WHERE is_active = TRUE
    ) u
  ) LOOP
    BEGIN
      -- Dashboard stats & counts
      PERFORM public.build_user_stats_pkg(r.user_id);

      -- Circadian hourly pattern
      PERFORM public.build_user_pattern_pkg(r.user_id);

      -- Weekly / monthly / yearly period summary
      PERFORM public.build_user_period_pkg(r.user_id);

      -- Taste profile & chronotype package
      PERFORM public.build_user_taste_pkg(r.user_id);

      -- Materialize recent top track & artist strips
      PERFORM public.materialize_user_top_strips(r.user_id, 20);

      -- Journey yearly milestones & telemetry
      PERFORM public.build_journey_year_pkg(r.user_id);

      -- Full taste model vector & archetype recalculation
      PERFORM public.refresh_user_taste(r.user_id);

      v_users_count := v_users_count + 1;
    EXCEPTION WHEN OTHERS THEN
      v_errors_count := v_errors_count + 1;
      RAISE WARNING '[refresh_all_active_users_data] User % refresh failed: %', r.user_id, SQLERRM;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'users_processed', v_users_count,
    'errors', v_errors_count,
    'duration_ms', EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_all_active_users_data() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refresh_all_active_users_data() FROM anon;
REVOKE ALL ON FUNCTION public.refresh_all_active_users_data() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_all_active_users_data() TO postgres;
GRANT EXECUTE ON FUNCTION public.refresh_all_active_users_data() TO service_role;

-- 2. Helper invocation function for Recap cron (/api/cron/recap)
CREATE OR REPLACE FUNCTION public.invoke_recap_cron()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net
AS $$
DECLARE
  v_secret text;
  v_request_id bigint;
BEGIN
  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_recap_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT net.http_post(
    url := 'https://project-rosso.vercel.app/api/cron/recap',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    body := jsonb_build_object(
      'source', 'pg_cron',
      'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_recap_cron() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invoke_recap_cron() FROM anon;
REVOKE ALL ON FUNCTION public.invoke_recap_cron() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_recap_cron() TO postgres;
GRANT EXECUTE ON FUNCTION public.invoke_recap_cron() TO service_role;

-- 3. Helper invocation function for Auto-Playlists cron (/api/cron/auto-playlists)
CREATE OR REPLACE FUNCTION public.invoke_auto_playlists_cron()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net
AS $$
DECLARE
  v_secret text;
  v_request_id bigint;
BEGIN
  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_auto_playlists_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT net.http_post(
    url := 'https://project-rosso.vercel.app/api/cron/auto-playlists',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    body := jsonb_build_object(
      'source', 'pg_cron',
      'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_auto_playlists_cron() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invoke_auto_playlists_cron() FROM anon;
REVOKE ALL ON FUNCTION public.invoke_auto_playlists_cron() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_auto_playlists_cron() TO postgres;
GRANT EXECUTE ON FUNCTION public.invoke_auto_playlists_cron() TO service_role;

-- 4. Idempotently register jobs in pg_cron

-- (A) Daily user stats & taste refresh (Every day at 03:00 UTC)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-daily-stats-refresh-cron') THEN
    PERFORM cron.unschedule('rosso-daily-stats-refresh-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-daily-stats-refresh-cron',
  '0 3 * * *',
  $$SELECT public.refresh_all_active_users_data();$$
);

-- (B) Daily recap check & freeze (Every day at 04:00 UTC)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-recap-cron') THEN
    PERFORM cron.unschedule('rosso-recap-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-recap-cron',
  '0 4 * * *',
  $$SELECT public.invoke_recap_cron();$$
);

-- (C) Monthly auto playlist generation (Every 1st of the month at 05:00 UTC)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-auto-playlists-cron') THEN
    PERFORM cron.unschedule('rosso-auto-playlists-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-auto-playlists-cron',
  '0 5 1 * *',
  $$SELECT public.invoke_auto_playlists_cron();$$
);
