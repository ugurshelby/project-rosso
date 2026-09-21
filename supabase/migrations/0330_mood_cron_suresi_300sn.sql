-- ═══════════════════════════════════════════════════════════════════════════
-- 0330 — Mood cron'unun pg_net zaman aşımı 60 sn → 300 sn
--
-- 🔴 NEDEN (ÖLÇÜLDÜ, 2026-09-20): `/api/cron/mood-pkg` rotasının
-- `maxDuration` değeri 60 → 300 sn'ye çıkarıldı, çünkü 60 sn'lik pencere
-- kürasyon KALİTESİNİ kesiyordu:
--
--   `mood-v4-semantik` prompt'u (mood/vibe etiketleri + semantik playlist
--   tanımı + pozitif/negatif örnekler) çağrı gecikmesini 2,5 sn'den 5,0 sn'ye
--   çıkardı (en kötü 10,4 sn — `ai_generation_logs`'tan). Canlı koşumda 12
--   mood'un yalnız 6'sı AI penceresine sığdı, kalan 6'sı SQL fallback'ine
--   düştü. Hiçbir hata üretmedi (tasarım gereği sessiz fallback) — yanıttaki
--   `aiCurated: 6` olmasa fark edilmezdi.
--
-- Bu migration pg_net tarafını hizalar. Aksi hâlde Vercel 300 sn çalışsa bile
-- pg_net 60 sn'de bağlantıyı keser ve tur "timeout" olarak kaydedilirdi;
-- daha kötüsü, kesilen turun ortasından sonrası (Spotify senkronu) hiç
-- çalışmazdı.
--
-- Maliyet: günde BİR kez çalışan bir serverless fonksiyon. 7/24 açık
-- konteyner yok — Sıfır Maliyet Disiplini korunuyor.
--
-- Geri alınabilirlik: `CREATE OR REPLACE`, tek sayı değişiyor.
-- ═══════════════════════════════════════════════════════════════════════════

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
    -- 🔴 0330: rota `maxDuration` 300 sn. Buradaki değer ONUN ÜSTÜNDE olmalı,
    -- yoksa pg_net turu ortasından keser ve Spotify senkronu hiç çalışmaz.
    timeout_milliseconds := 300000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.invoke_mood_pkg_cron() FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.invoke_mood_pkg_cron() TO postgres;

COMMENT ON FUNCTION public.invoke_mood_pkg_cron() IS
  '0330 — pg_net zaman aşımı 60 sn → 300 sn (rota maxDuration ile hizalı). '
  '60 sn penceresi 12 mood''un yarısını AI''sız bırakıyordu (ölçüldü).';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — süre gerçekten 300000 mü, iş hâlâ bu fonksiyonu mu çağırıyor?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_kaynak text;
  v_command text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_kaynak
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'invoke_mood_pkg_cron';

  IF v_kaynak IS NULL OR v_kaynak NOT LIKE '%300000%' THEN
    RAISE EXCEPTION '0330 KIRIK: invoke_mood_pkg_cron hala 300000 zaman asimi tasimiyor';
  END IF;

  SELECT j.command INTO v_command FROM cron.job j WHERE j.jobname = 'rosso-mood-pkg-cron';
  IF v_command IS NULL THEN
    RAISE EXCEPTION '0330 KIRIK: rosso-mood-pkg-cron isi yok';
  END IF;
  IF v_command NOT LIKE '%invoke_mood_pkg_cron%' THEN
    RAISE EXCEPTION '0330 KIRIK: is yanlis fonksiyonu cagiriyor: %', v_command;
  END IF;

  RAISE NOTICE '0330 nobetci gecti: zaman asimi 300 sn, is yerinde';
END;
$$;
