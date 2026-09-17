-- ============================================================
-- 0303_listening_summary_cache_gunluk_yenileme.sql
-- BUG (Efendim gözlemi 2026-09-17): dashboard ana sayfadaki temel istatistik
-- paneli (TRACK/ARTIST/GENRE/LISTENING) 2 haftadır hiç değişmiyordu.
--
-- KÖK NEDEN: `recap_listening_summary(user_id, NULL, now())` — parametresiz
-- (özet) çağrıda `user_listening_summary_cache` tablosundan okuyor, AMA
-- yalnızca satır HİÇ YOKSA `refresh_listening_summary_cache()` çağırıyor.
-- Satır bir kez oluştuktan sonra hiçbir yerde bir daha yenilenmiyordu —
-- ne bir cron ne bir trigger. `rosso-daily-stats-refresh-cron`
-- (`refresh_all_active_users_data()`) her gece `build_user_stats_pkg()`'ı
-- çağırıyordu ama o da aynı donmuş cache'i okuyup "taze" gibi paketliyordu
-- (`user_stats_pkg.generated_at` her gün güncelleniyordu, İÇERİK aynı
-- kalıyordu — sahte tazelik). Canlı doğrulandı: Efendim'in cache satırı
-- `refreshed_at = 2026-09-03` — tam 2 hafta önce, ilk (ve tek) yazım.
--
-- ÇÖZÜM: `refresh_all_active_users_data()`'a döngünün İLK adımı olarak
-- `refresh_listening_summary_cache(user_id)` eklendi — artık her gece,
-- her aktif kullanıcı için cache GERÇEKTEN yenileniyor, sonra
-- `build_user_stats_pkg` güncel veriyi paketliyor.
-- ============================================================

CREATE OR REPLACE FUNCTION public.refresh_all_active_users_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'net'
AS $function$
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
      -- Dashboard'un okuduğu özet cache — build_user_stats_pkg BUNU okur,
      -- kendisi yenilemez (0303'ün kök nedeni tam burasıydı).
      PERFORM public.refresh_listening_summary_cache(r.user_id);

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
$function$;

-- ── Tek seferlik geriye dönük düzeltme: mevcut donmuş cache satırlarını
--    şimdi yenile (yarınki cron'u beklemeden Efendim doğru sayıları görsün).
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT DISTINCT user_id FROM public.user_listening_summary_cache LOOP
    PERFORM public.refresh_listening_summary_cache(r.user_id);
    PERFORM public.build_user_stats_pkg(r.user_id);
  END LOOP;
END $$;
