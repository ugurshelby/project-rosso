-- ═══════════════════════════════════════════════════════════════════════════
-- 0328 — Katalog zenginleştirmesine KENDİ cron'u
--
-- 🔴 SORUN (ÖLÇÜLDÜ, 2026-09-20): zenginleştirme `/api/cron/mood-pkg`
-- turunun sonunda artakalan bütçeyle çalışıyordu. O rota 60 sn'lik
-- `maxDuration` ile yaşıyor ve kullanıcıya dokunan adımlar bitince geriye
-- bir-iki batch'lik süre kalıyordu. Sonuç: günde ~40 öğe.
--   • Mood adayı olabilecek parça: 6.706 · etiketli: 459 (%7)
--   • Etiketsiz parçaların kullanıcı tarafından çıkarılma oranı %68,5;
--     parça etiketi olanların %50,3. Kapsama doğrudan kalite.
--
-- Bu migration `/api/cron/catalog-enrichment` (maxDuration 300, ~20 batch)
-- rotasını günde bir tetikler. Mood turundaki artakalan-bütçe yolu yerinde
-- kalıyor (yedek); ikisi AYNI günlük kota sayacını paylaşıyor
-- (`ai_usage_counter`, operation='catalog_enrichment'), yani maliyet iki
-- katına çıkmıyor — tavan neyse o.
--
-- SAAT: 03:10 UTC. Mood turu 02:30'da başlıyor ve en fazla ~1 dk sürüyor;
-- 03:00'ta `rosso-daily-stats-refresh-cron` var. 03:10, ikisinin arasına
-- girmeyen ve 04:00'taki recap turundan önce biten bir boşluk.
--
-- Geri alınabilirlik: `cron.unschedule('rosso-catalog-enrichment-cron')`.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.invoke_catalog_enrichment_cron()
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
    RAISE WARNING '[invoke_catalog_enrichment_cron] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;
  v_target_url := rtrim(coalesce(v_app_url, 'https://project-rosso.vercel.app'), '/') || '/api/cron/catalog-enrichment';

  SELECT net.http_post(
    url := v_target_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := jsonb_build_object('source', 'pg_cron', 'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    -- Rota `maxDuration` 300 sn; pg_net beklemesi onun üstünde olmalı ki
    -- yanıt "timeout" diye kaydedilmesin.
    timeout_milliseconds := 300000
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

-- 🔴 16. DERS: `GRANT` var olanı geri ALMAZ — önce REVOKE.
REVOKE EXECUTE ON FUNCTION public.invoke_catalog_enrichment_cron() FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.invoke_catalog_enrichment_cron() TO postgres;

COMMENT ON FUNCTION public.invoke_catalog_enrichment_cron() IS
  '0328 — /api/cron/catalog-enrichment tetikler. Zenginleştirme artık mood '
  'turunun artakalan bütçesine mahkûm değil (ölçüldü: günde ~40 öğe → ~500).';

-- Aynı isimli iş varsa önce kaldır (idempotent yeniden uygulama).
DO $$
BEGIN
  PERFORM cron.unschedule('rosso-catalog-enrichment-cron');
EXCEPTION WHEN OTHERS THEN
  NULL; -- yoktu, sorun değil
END;
$$;

SELECT cron.schedule(
  'rosso-catalog-enrichment-cron',
  '10 3 * * *',
  $$SELECT public.invoke_catalog_enrichment_cron();$$
);

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — iş gerçekten kuruldu mu, doğru fonksiyonu mu çağırıyor?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_schedule text;
  v_command text;
  v_acik boolean;
BEGIN
  SELECT j.schedule, j.command INTO v_schedule, v_command
  FROM cron.job j WHERE j.jobname = 'rosso-catalog-enrichment-cron';

  IF v_schedule IS NULL THEN
    RAISE EXCEPTION '0328 KIRIK: rosso-catalog-enrichment-cron kurulmadi';
  END IF;

  IF v_command NOT LIKE '%invoke_catalog_enrichment_cron%' THEN
    RAISE EXCEPTION '0328 KIRIK: is yanlis fonksiyonu cagiriyor: %', v_command;
  END IF;

  SELECT has_function_privilege('authenticated', p.oid, 'EXECUTE')
      OR has_function_privilege('anon', p.oid, 'EXECUTE')
    INTO v_acik
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'invoke_catalog_enrichment_cron';

  IF v_acik THEN
    RAISE EXCEPTION '0328 KIRIK: tetikleyici fonksiyon authenticated/anon icin acik';
  END IF;

  RAISE NOTICE '0328 nobetci gecti: is kurulu (schedule=%)', v_schedule;
END;
$$;
