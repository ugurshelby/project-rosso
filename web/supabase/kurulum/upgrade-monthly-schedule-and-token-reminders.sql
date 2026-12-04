-- Aylık veritabanı yedeği, GitHub sağlık alarmı ve token yenileme hatırlatıcıları
-- İleri yönlü, idempotent SQL güncellemesi (2026-12-04).

-- 1. Token / yenileme hatırlatıcı tablosu (yalnız tarih/meta tutar; ASLA gizli değer tutmaz)
CREATE TABLE IF NOT EXISTS public.token_hatirlaticilar (
  anahtar text PRIMARY KEY,
  baslik text NOT NULL,
  yer text NOT NULL,
  son_gecerlilik_tarihi date,
  uyari_gun int NOT NULL DEFAULT 14 CHECK (uyari_gun BETWEEN 1 AND 90),
  guncellendi timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.token_hatirlaticilar ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.token_hatirlaticilar FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.token_hatirlaticilar TO service_role;

INSERT INTO public.token_hatirlaticilar (anahtar, baslik, yer, uyari_gun)
VALUES
  ('saglik_github_token', 'GitHub sağlık & yedek tokenı', 'Supabase Vault (saglik_github_token)', 14),
  ('worker_github_pat', 'GitHub worker tokenı', 'Vercel (WORKER_GITHUB_PAT)', 14),
  ('domain_project_rosso', 'Alan adı yenileme (project-rosso.site)', 'Domain sağlayıcı + Zoho e-posta', 30),
  ('spotify_premium', 'Spotify Premium aboneliği', 'Spotify Hesap (Dev Mode zorunluluğu)', 14)
ON CONFLICT (anahtar) DO NOTHING;

-- 1b. Aylık DB yedeği tetikleyicisi: Vault tokenı varsa doğrudan GitHub'a, yoksa web /api/cron/github-dispatch köprüsüne gider
CREATE OR REPLACE FUNCTION public.invoke_db_yedek()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net, pg_temp
AS $$
DECLARE
  v_token   text;
  v_repo    text;
  v_app_url text;
  v_cron    text;
  v_istek   bigint;
BEGIN
  SELECT decrypted_secret INTO v_token FROM vault.decrypted_secrets WHERE name = 'saglik_github_token' LIMIT 1;
  SELECT decrypted_secret INTO v_repo  FROM vault.decrypted_secrets WHERE name = 'saglik_github_repo'  LIMIT 1;
  IF coalesce(v_token, '') <> '' AND coalesce(v_repo, '') ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' THEN
    SELECT net.http_post(
      url := 'https://api.github.com/repos/' || v_repo || '/dispatches',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || v_token,
        'Accept', 'application/vnd.github+json',
        'X-GitHub-Api-Version', '2022-11-28',
        'User-Agent', 'rosso-db-yedek',
        'Content-Type', 'application/json'),
      body := jsonb_build_object('event_type', 'db_yedek', 'client_payload', jsonb_build_object('zaman', now())),
      timeout_milliseconds := 15000
    ) INTO v_istek;
    RETURN v_istek;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
  SELECT decrypted_secret INTO v_cron    FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
  IF coalesce(v_app_url, '') <> '' AND coalesce(v_cron, '') <> '' THEN
    SELECT net.http_post(
      url := rtrim(v_app_url, '/') || '/api/cron/github-dispatch',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || v_cron,
        'Content-Type', 'application/json'),
      body := jsonb_build_object('eventType', 'db_yedek', 'clientPayload', jsonb_build_object('zaman', now())),
      timeout_milliseconds := 15000
    ) INTO v_istek;
    RETURN v_istek;
  END IF;

  RAISE WARNING '[invoke_db_yedek] Ne Vault GitHub tokenı ne de app_url/cron_secret tanımlı; yedek tetiklenmedi';
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_db_yedek() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_db_yedek() TO service_role;

-- 2. Sağlık nöbetçisi: aylık yedek eşiği (33 gün) + token bitiş tarihi kontrolü
CREATE OR REPLACE FUNCTION public.saglik_kontrolu(p_test text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net, cron, pg_temp
AS $$
DECLARE
  c_senkron_esik  constant interval := interval '3 hours';
  c_http_pencere  constant interval := interval '2 hours';
  c_http_min      constant int      := 6;
  c_cron_pencere  constant interval := interval '2 hours';
  c_cron_min      constant int      := 3;
  c_mood_esik     constant interval := interval '3 hours';
  c_zip_esik      constant interval := interval '3 hours';
  c_tekrar        constant interval := interval '12 hours';
  c_yedek_esik    constant interval := interval '33 days';
  c_sira_hata     constant int      := 6;

  v_sorunlar      jsonb := '[]'::jsonb;
  v_olcum         jsonb := '{}'::jsonb;
  v_son_senkron   timestamptz;
  v_http_top      int;
  v_http_hata     int;
  v_cron_hata     int;
  v_son_mood      timestamptz;
  v_zip_takili    int;
  v_son_yedek     record;
  v_son_basari    timestamptz;
  v_liste_eksik   int;
  v_sira_hatali   jsonb;
  v_token_uyari   jsonb;
  v_onceki        record;
  v_son_alarm     timestamptz;
  v_olay          text;
  v_token         text;
  v_repo          text;
  v_istek         bigint;
  v_kanal         text := 'yok';
BEGIN
  -- spotify_senkron (yalnız bağlı bir Spotify hesabı varsa anlamlı)
  IF EXISTS (SELECT 1 FROM platform_connections WHERE platform = 'spotify' AND coalesce(is_active, true)) THEN
    SELECT max(created_at) INTO v_son_senkron FROM pipeline_runs
     WHERE run_type = 'spotify_recently_played' AND outcome IN ('success', 'empty', 'partial');
    v_olcum := v_olcum || jsonb_build_object('son_senkron', v_son_senkron);
    IF v_son_senkron IS NULL OR v_son_senkron < now() - c_senkron_esik THEN
      v_sorunlar := v_sorunlar || jsonb_build_array(format('Spotify senkronu %s saattir başarılı değil',
        coalesce(round(extract(epoch FROM now() - v_son_senkron) / 3600)::text, '?')));
    END IF;
  END IF;

  -- http_hata (pg_net yanıtları; NULL durum kodu = zaman aşımı/bağlantı hatası)
  SELECT count(*), count(*) FILTER (WHERE status_code IS NULL OR status_code NOT BETWEEN 200 AND 299)
    INTO v_http_top, v_http_hata
    FROM net._http_response WHERE created > now() - c_http_pencere;
  v_olcum := v_olcum || jsonb_build_object('http_toplam', v_http_top, 'http_hata', v_http_hata);
  IF v_http_hata >= c_http_min AND v_http_hata * 2 > v_http_top THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format(
      'Cron istekleri başarısız: son 2 saatte %s/%s yanıt 2xx değil (401 ise CRON_SECRET ya da app_url yönlendirmesi)',
      v_http_hata, v_http_top));
  END IF;

  -- cron_hata
  SELECT count(*) INTO v_cron_hata FROM cron.job_run_details
   WHERE start_time > now() - c_cron_pencere AND status = 'failed';
  v_olcum := v_olcum || jsonb_build_object('cron_hata', v_cron_hata);
  IF v_cron_hata >= c_cron_min THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format('Son 2 saatte %s pg_cron çalışması başarısız', v_cron_hata));
  END IF;

  -- mood_turu
  SELECT max(created_at) INTO v_son_mood FROM pipeline_runs WHERE run_type = 'mood_pkg';
  v_olcum := v_olcum || jsonb_build_object('son_mood', v_son_mood);
  IF v_son_mood IS NULL OR v_son_mood < now() - c_mood_esik THEN
    v_sorunlar := v_sorunlar || jsonb_build_array('Mood turu 3 saattir hiç kayıt düşmedi');
  END IF;

  -- zip_takili
  SELECT count(*) INTO v_zip_takili FROM export_jobs
   WHERE status NOT IN ('completed', 'failed', 'error', 'cancelled')
     AND coalesce(updated_at, created_at) < now() - c_zip_esik;
  v_olcum := v_olcum || jsonb_build_object('zip_takili', v_zip_takili);
  IF v_zip_takili > 0 THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format('%s ZIP işi 3 saattir bitmedi (worker uyanmıyor olabilir)', v_zip_takili));
  END IF;

  -- yedek: aylık db_yedek (her ayın 1'i 04:00 UTC). Hiç başarılı kayıt yoksa ilk yedeği bekle,
  -- ama son kayıt hata ise hemen söyle; 33 günü geçtiyse alarm ver.
  SELECT outcome, created_at, error INTO v_son_yedek FROM pipeline_runs
   WHERE run_type = 'db_yedek' ORDER BY created_at DESC LIMIT 1;
  SELECT max(created_at) INTO v_son_basari FROM pipeline_runs WHERE run_type = 'db_yedek' AND outcome = 'success';
  v_olcum := v_olcum || jsonb_build_object('son_yedek', v_son_basari);
  IF v_son_yedek.outcome = 'error' THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format('Son aylık veritabanı yedeği başarısız (%s)', coalesce(left(v_son_yedek.error, 120), 'ayrıntı yok')));
  ELSIF v_son_basari IS NOT NULL AND v_son_basari < now() - c_yedek_esik THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format('Aylık veritabanı yedeği %s gündür alınmadı', round(extract(epoch FROM now() - v_son_basari) / 86400)));
  END IF;

  -- otomatik_liste: ayın 3'ünden sonra bir önceki ayın listesi hâlâ yoksa.
  IF extract(day FROM now() AT TIME ZONE 'UTC') > 3 THEN
    SELECT count(*) INTO v_liste_eksik
      FROM auto_playlist_rules r
     WHERE r.enabled AND r.rule_type = 'top_month'
       AND r.created_at < date_trunc('month', now()) - interval '1 month'
       AND EXISTS (SELECT 1 FROM platform_connections c
                    WHERE c.user_id = r.user_id AND c.platform = 'spotify' AND coalesce(c.is_active, true))
       AND NOT EXISTS (SELECT 1 FROM auto_playlist_runs x
                        WHERE x.rule_id = r.id AND x.status = 'completed'
                          AND x.donem = to_char(date_trunc('month', now()) - interval '1 month', 'YYYY-MM'));
    v_olcum := v_olcum || jsonb_build_object('liste_eksik', v_liste_eksik);
    IF v_liste_eksik > 0 THEN
      v_sorunlar := v_sorunlar || jsonb_build_array(format('%s kullanıcının geçen ay otomatik listesi üretilmedi (%s)',
        v_liste_eksik, to_char(date_trunc('month', now()) - interval '1 month', 'YYYY-MM')));
    END IF;
  END IF;

  -- kuyruk_hata: kullanıcı başına kayan sıra işlerinde art arda hata.
  SELECT coalesce(jsonb_agg(jsonb_build_object('is', is_adi, 'kullanici', n, 'hata', son)), '[]'::jsonb)
    INTO v_sira_hatali
    FROM (SELECT is_adi, count(*) AS n, left(max(son_hata), 120) AS son
            FROM cron_kullanici_sirasi
           WHERE ardisik_hata >= c_sira_hata AND guncellendi > now() - interval '1 day'
           GROUP BY is_adi) x;
  v_olcum := v_olcum || jsonb_build_object('sira_hatali', v_sira_hatali);
  IF jsonb_array_length(v_sira_hatali) > 0 THEN
    v_sorunlar := v_sorunlar || jsonb_build_array(format('Kullanıcı kuyruğunda art arda hata: %s',
      (SELECT string_agg(format('%s (%s kullanıcı: %s)', e ->> 'is', e ->> 'kullanici', e ->> 'hata'), '; ')
         FROM jsonb_array_elements(v_sira_hatali) e)));
  END IF;

  -- token_suresi: süresi yaklaşan veya dolan token/yenileme hatırlatıcıları
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'anahtar', t.anahtar,
        'baslik', t.baslik,
        'yer', t.yer,
        'tarih', t.son_gecerlilik_tarihi,
        'kalan_gun', (t.son_gecerlilik_tarihi - (now() AT TIME ZONE 'UTC')::date)
      ) ORDER BY t.son_gecerlilik_tarihi ASC
    ),
    '[]'::jsonb
  )
    INTO v_token_uyari
    FROM public.token_hatirlaticilar t
   WHERE t.son_gecerlilik_tarihi IS NOT NULL
     AND t.son_gecerlilik_tarihi <= ((now() AT TIME ZONE 'UTC')::date + t.uyari_gun);
  v_olcum := v_olcum || jsonb_build_object('token_uyari', v_token_uyari);
  IF jsonb_array_length(v_token_uyari) > 0 THEN
    v_sorunlar := v_sorunlar || (
      SELECT jsonb_agg(
        CASE
          WHEN (e ->> 'kalan_gun')::int < 0 THEN
            format('Yenileme süresi geçti: %s (%s gün önce, %s) — %s', e ->> 'baslik', abs((e ->> 'kalan_gun')::int), e ->> 'tarih', e ->> 'yer')
          WHEN (e ->> 'kalan_gun')::int = 0 THEN
            format('Yenileme bugün doluyor: %s (%s) — %s', e ->> 'baslik', e ->> 'tarih', e ->> 'yer')
          ELSE
            format('Yenileme yaklaşıyor: %s (%s gün kaldı, %s) — %s', e ->> 'baslik', e ->> 'kalan_gun', e ->> 'tarih', e ->> 'yer')
        END
      )
      FROM jsonb_array_elements(v_token_uyari) e
    );
  END IF;

  -- Önceki durum ve son alarm zamanı
  SELECT outcome, created_at INTO v_onceki FROM pipeline_runs
   WHERE run_type = 'saglik' AND NOT coalesce((stats ->> 'test')::boolean, false)
   ORDER BY created_at DESC LIMIT 1;
  SELECT max((stats ->> 'alarm_at')::timestamptz) INTO v_son_alarm FROM pipeline_runs
   WHERE run_type = 'saglik' AND stats ? 'alarm_at' AND NOT coalesce((stats ->> 'test')::boolean, false);

  IF p_test = 'alarm' THEN
    v_olay := 'saglik_alarm';
    v_sorunlar := jsonb_build_array('TEST: sağlık nöbetçisi deneme alarmı (gerçek arıza değil)');
  ELSIF p_test = 'token' THEN
    v_olay := 'saglik_alarm';
    v_sorunlar := jsonb_build_array('TEST: token yenileme hatırlatma e-postası denemesi (gerçek süre dolumu değil)');
  ELSIF p_test = 'duzeldi' THEN
    v_olay := 'saglik_duzeldi';
  ELSIF p_test IS NOT NULL THEN
    v_olay := NULL;
  ELSIF jsonb_array_length(v_sorunlar) > 0 THEN
    IF v_onceki.outcome IS DISTINCT FROM 'error' OR v_son_alarm IS NULL OR v_son_alarm < now() - c_tekrar THEN
      v_olay := 'saglik_alarm';
    END IF;
  ELSIF v_onceki.outcome = 'error' THEN
    v_olay := 'saglik_duzeldi';
  END IF;

  -- Alarm kanalı: Vault GitHub tokenı varsa doğrudan GitHub'a, yoksa web /api/cron/github-dispatch köprüsüne
  IF v_olay IS NOT NULL THEN
    SELECT decrypted_secret INTO v_token FROM vault.decrypted_secrets WHERE name = 'saglik_github_token' LIMIT 1;
    SELECT decrypted_secret INTO v_repo  FROM vault.decrypted_secrets WHERE name = 'saglik_github_repo'  LIMIT 1;
    IF coalesce(v_token, '') <> '' AND coalesce(v_repo, '') ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' THEN
      SELECT net.http_post(
        url := 'https://api.github.com/repos/' || v_repo || '/dispatches',
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || v_token,
          'Accept', 'application/vnd.github+json',
          'X-GitHub-Api-Version', '2022-11-28',
          'User-Agent', 'rosso-saglik-nobetcisi',
          'Content-Type', 'application/json'),
        body := jsonb_build_object('event_type', v_olay, 'client_payload',
          jsonb_build_object('sorunlar', v_sorunlar, 'olcum', v_olcum, 'zaman', now())),
        timeout_milliseconds := 15000
      ) INTO v_istek;
      v_kanal := 'github';
    ELSE
      SELECT decrypted_secret INTO v_repo FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
      SELECT decrypted_secret INTO v_token FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
      IF coalesce(v_repo, '') <> '' AND coalesce(v_token, '') <> '' THEN
        SELECT net.http_post(
          url := rtrim(v_repo, '/') || '/api/cron/github-dispatch',
          headers := jsonb_build_object(
            'Authorization', 'Bearer ' || v_token,
            'Content-Type', 'application/json'),
          body := jsonb_build_object(
            'eventType', v_olay,
            'clientPayload', jsonb_build_object('sorunlar', v_sorunlar, 'olcum', v_olcum, 'zaman', now())),
          timeout_milliseconds := 15000
        ) INTO v_istek;
        v_kanal := 'github_bridge';
      END IF;
    END IF;
  END IF;

  INSERT INTO pipeline_runs (run_type, outcome, stats, error)
  VALUES (
    'saglik',
    CASE WHEN p_test IS NOT NULL OR jsonb_array_length(v_sorunlar) = 0 THEN 'success' ELSE 'error' END,
    v_olcum || jsonb_build_object('sorunlar', v_sorunlar, 'olay', v_olay, 'kanal', v_kanal, 'istek', v_istek)
      || CASE WHEN v_olay = 'saglik_alarm' AND v_kanal IN ('github', 'github_bridge') THEN jsonb_build_object('alarm_at', now()) ELSE '{}'::jsonb END
      || CASE WHEN p_test IS NOT NULL THEN jsonb_build_object('test', true) ELSE '{}'::jsonb END,
    CASE WHEN jsonb_array_length(v_sorunlar) > 0 AND p_test IS NULL THEN left(v_sorunlar ->> 0, 500) END
  );

  RETURN v_olcum || jsonb_build_object('sorunlar', v_sorunlar, 'olay', v_olay, 'kanal', v_kanal);
END;
$$;

REVOKE ALL ON FUNCTION public.saglik_kontrolu(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.saglik_kontrolu(text) TO service_role;

-- 3. DB yedeğini haftalıktan aylığa geçir (her ayın 1'i 04:00 UTC)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rosso-db-yedek-cron') THEN
    PERFORM cron.unschedule('rosso-db-yedek-cron');
  END IF;
  PERFORM cron.schedule('rosso-db-yedek-cron', '0 4 1 * *', 'SELECT public.invoke_db_yedek();');
END $$;
