-- 0299_maintenance_cron_ts_gecisi.sql
-- 01-yillik-kontrolsuz-calisma-plani.md devamı (2026-09-16).
--
-- account_purge/mood_pkg/playlist_refresh, GitHub Actions/Python'dan
-- TypeScript'e (Vercel serverless) taşındı — Efendim'in kararıyla
-- WORKER_GITHUB_PAT/GitHub Actions bağımlılığı bu üç kritik iş için
-- tamamen kaldırıldı. Yalnızca `catalog_maintenance` (ISRC/kapak/sanatçı
-- görsel bakımı — Deezer/Last.fm/MusicBrainz çok sağlayıcılı, olgun Python
-- kodu) GitHub Actions'ta kalıyor; düşük öncelikli/kozmetik olduğu için
-- otomatik zamanlaması korunuyor.
--
-- Desen: invoke_spotify_sync_cron() ile birebir aynı, ama artık
-- GitHub'a değil doğrudan yeni /api/cron/{account-purge,mood-pkg,
-- playlist-refresh} route'larına gidiyor.

CREATE OR REPLACE FUNCTION public.invoke_account_purge_cron()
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
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_account_purge_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
  v_target_url := rtrim(coalesce(v_app_url, 'https://project-rosso.vercel.app'), '/') || '/api/cron/account-purge';

  SELECT net.http_post(
    url := v_target_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := jsonb_build_object('source', 'pg_cron', 'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.invoke_mood_pkg_cron()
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
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_mood_pkg_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
  v_target_url := rtrim(coalesce(v_app_url, 'https://project-rosso.vercel.app'), '/') || '/api/cron/mood-pkg';

  SELECT net.http_post(
    url := v_target_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := jsonb_build_object('source', 'pg_cron', 'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.invoke_playlist_refresh_cron()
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
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_playlist_refresh_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
  v_target_url := rtrim(coalesce(v_app_url, 'https://project-rosso.vercel.app'), '/') || '/api/cron/playlist-refresh';

  SELECT net.http_post(
    url := v_target_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := jsonb_build_object('source', 'pg_cron', 'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    timeout_milliseconds := 60000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

-- Yetkiler — diğer invoke_*_cron fonksiyonlarıyla aynı (postgres + service_role).
REVOKE ALL ON FUNCTION public.invoke_account_purge_cron() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_account_purge_cron() TO postgres, service_role;

REVOKE ALL ON FUNCTION public.invoke_mood_pkg_cron() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_mood_pkg_cron() TO postgres, service_role;

REVOKE ALL ON FUNCTION public.invoke_playlist_refresh_cron() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_playlist_refresh_cron() TO postgres, service_role;

-- ── 3 job'u yeniden zamanla, artık invoke_worker_maintenance_cron değil
--    kendi doğrudan fonksiyonlarını çağırıyorlar. account_purge yine INAKTİF.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-mood-pkg-cron') THEN
    PERFORM cron.unschedule('rosso-mood-pkg-cron');
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-playlist-refresh-cron') THEN
    PERFORM cron.unschedule('rosso-playlist-refresh-cron');
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-account-purge-cron') THEN
    PERFORM cron.unschedule('rosso-account-purge-cron');
  END IF;
END $$;

SELECT cron.schedule('rosso-mood-pkg-cron', '30 2 * * *', $$SELECT public.invoke_mood_pkg_cron();$$);
SELECT cron.schedule('rosso-playlist-refresh-cron', '0 */12 * * *', $$SELECT public.invoke_playlist_refresh_cron();$$);

SELECT cron.schedule('rosso-account-purge-cron', '0 7 * * *', $$SELECT public.invoke_account_purge_cron();$$);
SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-account-purge-cron'),
  active := false
);

-- Eski task-yönlendirmeli fonksiyon artık yalnız catalog_maintenance için
-- kullanılıyor (bkz. /api/cron/trigger-worker-maintenance sadeleştirmesi).
-- Fonksiyonun kendisi (invoke_worker_maintenance_cron) korunuyor — imza
-- değişmedi, yalnız çağıran kod artık tek task gönderiyor.
