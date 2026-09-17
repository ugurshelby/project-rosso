-- 0308_gece_cron_service_role_baglami.sql
--
-- 🔴 SESSİZ PRODUCTION HATASI (2026-09-17 performans incelemesinde bulundu).
--
-- BELİRTİ: `journey_year_pkg` 2026-09-04'ten beri hiç güncellenmemişti. Journey
-- sayfası tek gerçek kullanıcıya 13 günlük bayat veri gösteriyordu. Hiçbir hata
-- mesajı, hiçbir log satırı, cron'da hiçbir "failed" sayacı yoktu.
--
-- KÖK NEDEN: pg_cron işleri `postgres` rolüyle çalışır; o bağlamda `auth.uid()`
-- ve `auth.role()` NULL'dur. `build_journey_year_pkg` verisini
-- `get_journey_years`'tan alıyor ve o fonksiyonun guard'ı bir CTE olup sorguya
-- CROSS JOIN ediliyor:
--
--     with guard as (select 1 where p_user_id = auth.uid() or auth.role() = 'service_role')
--     ... from play_events pe join tracks t on ... , guard
--
-- Şart tutmayınca guard SIFIR satır üretir, cross join tüm sonucu süpürür ve
-- fonksiyon **hatasız biçimde boş** döner. Builder 0 satır yazar, 0 döner.
-- Dıştaki `EXCEPTION WHEN OTHERS` bile tetiklenmez — ortada exception yok.
-- Yani başarısızlık, başarı gibi görünür.
--
-- ÖLÇÜLDÜ (iddia değil):
--   postgres (pg_cron bağlamı) -> get_journey_years: 0 satır, build: 0 yazdı
--   service_role               -> get_journey_years: 7 satır, build: 7 yazdı
--
-- ÇÖZÜM: Guard'lara DOKUNULMUYOR — onlar IDOR koruması ve gevşetilmeleri ayrı
-- bir güvenlik denetimi gerektirir (bkz. 0307). Bunun yerine cron girişi, işlem
-- kapsamında bir kez doğru bağlamı kuruyor. Bu, döngüdeki TÜM builder'ları
-- kapsar; yalnız journey'i değil — aynı desendeki başka bir builder ileride
-- eklenirse o da sessizce boş dönmez.
--
-- Güvenli, çünkü bu fonksiyonu `authenticated` çağıramaz (EXECUTE yetkisi yok;
-- yalnız postgres + service_role) ve `set_config(..., is_local => true)` değeri
-- yalnızca bu işlem boyunca geçerlidir.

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
  -- pg_cron bağlamında auth.* NULL olduğu için guard'lı iç RPC'ler sessizce
  -- boş dönüyordu. İşlem kapsamında service_role kimliğini kuruyoruz.
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  END IF;

  FOR r IN (
    SELECT DISTINCT user_id FROM (
      SELECT user_id FROM play_events WHERE user_id IS NOT NULL
      UNION
      SELECT user_id FROM platform_connections WHERE is_active = TRUE
    ) u
  ) LOOP
    BEGIN
      PERFORM public.refresh_listening_summary_cache(r.user_id);
      PERFORM public.build_user_stats_pkg(r.user_id);
      PERFORM public.build_user_pattern_pkg(r.user_id);
      PERFORM public.build_user_period_pkg(r.user_id);
      PERFORM public.build_user_taste_pkg(r.user_id);
      PERFORM public.materialize_user_top_strips(r.user_id, 20);
      PERFORM public.build_journey_year_pkg(r.user_id);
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
