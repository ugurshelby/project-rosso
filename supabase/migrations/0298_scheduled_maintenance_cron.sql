-- 0298_scheduled_maintenance_cron.sql
-- 01-yillik-kontrolsuz-calisma-plani.md ADIM 4.
--
-- Railway (7/24 worker) sonlandırılınca account_purge/mood_pkg/playlist_refresh/
-- katalog bakım işlerinin hiçbir tetikleyicisi kalmamıştı (bkz. ADIM 1 örtüşme
-- denetimi — taste_refresh/journey_pkg/taste_pkg/pattern_pkg/stats_pkg/
-- period_pkg/recap_refresh/auto_playlist/log_cleanup zaten Job 6/7/8/9
-- tarafından SQL/TS üzerinden karşılanıyor, TEKRAR ZAMANLANMADI).
--
-- Desen: invoke_spotify_sync_cron() ile birebir aynı — pg_cron (asla durmaz)
-- → pg_net → Next.js /api/cron/trigger-worker-maintenance → GitHub
-- repository_dispatch → worker/.github/workflows/scheduled-maintenance.yml.

CREATE OR REPLACE FUNCTION public.invoke_worker_maintenance_cron(p_task text)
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
  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_worker_maintenance_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url
  FROM vault.decrypted_secrets
  WHERE name = 'app_url'
  LIMIT 1;

  IF v_app_url IS NOT NULL AND length(v_app_url) > 0 THEN
    v_target_url := rtrim(v_app_url, '/') || '/api/cron/trigger-worker-maintenance';
  ELSE
    v_target_url := 'https://project-rosso.vercel.app/api/cron/trigger-worker-maintenance';
  END IF;

  SELECT net.http_post(
    url := v_target_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    body := jsonb_build_object(
      'task', p_task,
      'source', 'pg_cron',
      'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_worker_maintenance_cron(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invoke_worker_maintenance_cron(text) FROM anon;
REVOKE ALL ON FUNCTION public.invoke_worker_maintenance_cron(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_worker_maintenance_cron(text) TO postgres;
GRANT EXECUTE ON FUNCTION public.invoke_worker_maintenance_cron(text) TO service_role;

-- ── mood_pkg: günlük (mood_pkg tablosunun "B-Günlük" tazelik sözleşmesi) ────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-mood-pkg-cron') THEN
    PERFORM cron.unschedule('rosso-mood-pkg-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-mood-pkg-cron',
  '30 2 * * *',
  $$SELECT public.invoke_worker_maintenance_cron('mood_pkg');$$
);

-- ── playlist_refresh: 12 saatte bir (nightly.py'deki PLAYLIST_MIN_HOURS=12) ──
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-playlist-refresh-cron') THEN
    PERFORM cron.unschedule('rosso-playlist-refresh-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-playlist-refresh-cron',
  '0 */12 * * *',
  $$SELECT public.invoke_worker_maintenance_cron('playlist_refresh');$$
);

-- ── catalog_maintenance: haftalık (Job 9 log-cleanup ile aynı düşük-trafik
--    pencere, farklı gün — aynı anda iki ağır iş çakışmasın) ──────────────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-catalog-maintenance-cron') THEN
    PERFORM cron.unschedule('rosso-catalog-maintenance-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-catalog-maintenance-cron',
  '0 6 * * 3',
  $$SELECT public.invoke_worker_maintenance_cron('catalog_maintenance');$$
);

-- ── account_purge: GERİ ALINAMAZ (auth.users CASCADE). Migration'a yazılır
--    ama İNAKTİF eklenir — Efendim'in ADIM 3'teki açık onayı olmadan
--    otomatik çalışmaz (docs/plans/01-yillik-kontrolsuz-calisma-plani.md
--    ADIM 3 + Doğrulama Kriteri #4). Onay sonrası:
--      SELECT cron.alter_job((SELECT jobid FROM cron.job
--        WHERE jobname = 'rosso-account-purge-cron'), active := true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-account-purge-cron') THEN
    PERFORM cron.unschedule('rosso-account-purge-cron');
  END IF;
END $$;

SELECT cron.schedule(
  'rosso-account-purge-cron',
  '0 7 * * *',
  $$SELECT public.invoke_worker_maintenance_cron('account_purge');$$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-account-purge-cron'),
  active := false
);
