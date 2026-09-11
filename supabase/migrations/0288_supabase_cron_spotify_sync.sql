-- 0288_supabase_cron_spotify_sync.sql
-- Autonomous background Spotify sync via pg_cron + pg_net + Supabase Vault.
-- Operates indefinitely with zero Railway / external third-party dependency,
-- preventing data loss from Spotify's 50-track recently-played sliding window.

-- 1. Ensure required extensions exist
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS supabase_vault;

-- 2. Define the secure cron invocation function
CREATE OR REPLACE FUNCTION public.invoke_spotify_sync_cron()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net
AS $$
DECLARE
  v_secret text;
  v_app_url text;
  v_target_url text;
  v_request_id bigint;
BEGIN
  -- Retrieve encrypted secret from Supabase Vault
  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_spotify_sync_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  -- Optional dynamic APP_URL override from Vault (fallback to production Vercel URL)
  SELECT decrypted_secret INTO v_app_url
  FROM vault.decrypted_secrets
  WHERE name = 'app_url'
  LIMIT 1;

  IF v_app_url IS NOT NULL AND length(v_app_url) > 0 THEN
    v_target_url := rtrim(v_app_url, '/') || '/api/cron/sync-spotify';
  ELSE
    v_target_url := 'https://project-rosso.vercel.app/api/cron/sync-spotify';
  END IF;

  -- Fire async HTTP POST to Next.js API route
  SELECT net.http_post(
    url := v_target_url,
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

-- 3. Restrict permissions: prevent anon / authenticated execution
REVOKE ALL ON FUNCTION public.invoke_spotify_sync_cron() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invoke_spotify_sync_cron() FROM anon;
REVOKE ALL ON FUNCTION public.invoke_spotify_sync_cron() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_spotify_sync_cron() TO postgres;
GRANT EXECUTE ON FUNCTION public.invoke_spotify_sync_cron() TO service_role;

-- 4. Idempotently unschedule existing job if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-sync-spotify-cron') THEN
    PERFORM cron.unschedule('rosso-sync-spotify-cron');
  END IF;
END $$;

-- 5. Schedule hourly execution (at minute 0 of every hour)
SELECT cron.schedule(
  'rosso-sync-spotify-cron',
  '0 * * * *',
  $$SELECT public.invoke_spotify_sync_cron();$$
);
