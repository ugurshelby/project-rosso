-- ============================================================
-- 0324_eslesme_filtre_paneli.sql
-- Efendim kararı (2026-09-20): yaş / cinsiyet tercihi / "aynı şehir" filtreleri
-- eşleşmelerde KULLANICI SEÇİMİYLE serbesttir (eski "dating jargonu yasağı" kalktı).
-- Filtre kullanıcının kendi tercihidir; varsayılan KAPALI, satır yoksa no-op.
--
-- Bu migration:
--   1. build_suggestion_batch → öneriler de filtreleri uygular (eşleşme motoru
--      build_match_batch bunu zaten yapıyordu; öneri kanalı atlıyordu).
--   2. get_match_filters()  → panelin okuma yüzeyi (yalnız kendi tercihleri).
--   3. set_match_filters()  → panelin yazma yüzeyi (doğrular, kaydeder, günlük
--      paketleri yeni filtreyle yeniden kurar).
-- Hepsi SECURITY DEFINER + REVOKE/GRANT sertleştirmeli (ders 16).
-- ============================================================

-- ── 1. Öneri motoru filtreleri uygular ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.build_suggestion_batch(
  p_user_id uuid, p_date date DEFAULT rosso_bugun(), p_limit integer DEFAULT 12)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_inserted int := 0;
  w_d2 real; w_d3 real;
  v_gender    text;
  v_pref      text[];
  v_my_city   text;
  v_age_min   smallint;
  v_age_max   smallint;
  v_same_city boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT COALESCE((SELECT value FROM public.algo_params WHERE key='sugg_w_degree2'), 1.0),
         COALESCE((SELECT value FROM public.algo_params WHERE key='sugg_w_degree3'), 0.6)
  INTO w_d2, w_d3;

  SELECT gender, COALESCE(gender_pref, '{}'), city
  INTO v_gender, v_pref, v_my_city
  FROM public.social_profiles WHERE user_id = p_user_id;
  v_pref := COALESCE(v_pref, '{}');

  SELECT age_min, age_max, same_city_only
  INTO v_age_min, v_age_max, v_same_city
  FROM public.user_match_filters WHERE user_id = p_user_id;
  v_same_city := COALESCE(v_same_city, false);

  UPDATE public.suggestion_daily_pkg
  SET state = 'expired'
  WHERE user_id = p_user_id AND batch_date < p_date AND state = 'active';

  DELETE FROM public.suggestion_daily_pkg
  WHERE user_id = p_user_id AND batch_date = p_date AND state = 'active';

  WITH cevre AS (
    SELECT sc.candidate_id AS cand, sc.degree
    FROM public.social_circle_degrees(p_user_id) sc
  ),
  havuz AS (
    SELECT sp.user_id AS cand,
           COALESCE(c.degree, 0)::smallint AS degree
    FROM public.social_profiles sp
    LEFT JOIN cevre c ON c.cand = sp.user_id
    WHERE sp.user_id <> p_user_id
      AND sp.deleted_at IS NULL
      AND sp.is_discoverable
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.suggestion_passes sps
                      WHERE sps.user_id = p_user_id AND sps.passed_id = sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id = p_user_id AND ms.candidate_id = sp.user_id
                        AND ms.batch_date = p_date
                        AND ms.state IN ('active','requested','matched'))
      AND NOT EXISTS (SELECT 1 FROM public.follows f
                      WHERE f.follower_id = p_user_id AND f.followee_id = sp.user_id)
      -- ── Kullanıcının seçtiği filtreler (boşsa no-op; build_match_batch ile aynı kurallar) ──
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (v_gender IS NULL OR sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND (v_age_min IS NULL OR date_part('year', age(sp.birth_date)) >= v_age_min)
      AND (v_age_max IS NULL OR date_part('year', age(sp.birth_date)) <= v_age_max)
      AND (NOT v_same_city OR (v_my_city IS NOT NULL AND sp.city = v_my_city))
  ),
  skorlu AS (
    SELECT h.cand, h.degree,
      CASE h.degree WHEN 2 THEN w_d2 WHEN 3 THEN w_d3 ELSE 0 END
        + public.behavior_affinity(p_user_id, h.cand) AS score,
      CASE h.degree WHEN 2 THEN 'social_2' WHEN 3 THEN 'social_3'
           ELSE 'behavior' END AS source
    FROM havuz h
  )
  INSERT INTO public.suggestion_daily_pkg
    (user_id, candidate_id, batch_date, score, source, state)
  SELECT p_user_id, s.cand, p_date, s.score, s.source, 'active'
  FROM (SELECT * FROM skorlu ORDER BY score DESC LIMIT GREATEST(1, LEAST(50, p_limit))) s
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$function$;

REVOKE ALL ON FUNCTION public.build_suggestion_batch(uuid, date, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.build_suggestion_batch(uuid, date, integer) TO authenticated, service_role;

-- ── 2. Panel okuma yüzeyi ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_match_filters()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT jsonb_build_object(
    'age_min',        f.age_min,
    'age_max',        f.age_max,
    'same_city_only', COALESCE(f.same_city_only, false),
    'gender_pref',    COALESCE(sp.gender_pref, '{}'),
    'city',           sp.city
  )
  FROM public.social_profiles sp
  LEFT JOIN public.user_match_filters f ON f.user_id = sp.user_id
  WHERE sp.user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_match_filters() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_match_filters() TO authenticated, service_role;

-- ── 3. Panel yazma yüzeyi ────────────────────────────────────────────────────
-- Doğrulama SQL'de de yapılır (yalnız TS'e güvenilmez). Başarıda bugünün paketleri
-- yeni filtreyle yeniden kurulur; kullanıcı değişikliği hemen görür.
CREATE OR REPLACE FUNCTION public.set_match_filters(
  p_age_min int, p_age_max int, p_same_city boolean, p_gender_pref text[])
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pref text[] := COALESCE(p_gender_pref, '{}');
  v_city text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;

  IF p_age_min IS NOT NULL AND (p_age_min < 18 OR p_age_min > 99) THEN
    RAISE EXCEPTION 'age_min_invalid';
  END IF;
  IF p_age_max IS NOT NULL AND (p_age_max < 18 OR p_age_max > 99) THEN
    RAISE EXCEPTION 'age_max_invalid';
  END IF;
  IF p_age_min IS NOT NULL AND p_age_max IS NOT NULL AND p_age_min > p_age_max THEN
    RAISE EXCEPTION 'age_range_invalid';
  END IF;
  IF NOT (v_pref <@ ARRAY['female','male','non-binary']) THEN
    RAISE EXCEPTION 'gender_pref_invalid';
  END IF;

  SELECT city INTO v_city FROM public.social_profiles WHERE user_id = v_uid;
  IF COALESCE(p_same_city, false) AND v_city IS NULL THEN
    RAISE EXCEPTION 'city_missing';
  END IF;

  INSERT INTO public.user_match_filters (user_id, age_min, age_max, same_city_only, updated_at)
  VALUES (v_uid, p_age_min::smallint, p_age_max::smallint, COALESCE(p_same_city, false), now())
  ON CONFLICT (user_id) DO UPDATE
    SET age_min = excluded.age_min,
        age_max = excluded.age_max,
        same_city_only = excluded.same_city_only,
        updated_at = now();

  UPDATE public.social_profiles
  SET gender_pref = v_pref, updated_at = now()
  WHERE user_id = v_uid;

  PERFORM public.build_match_batch(v_uid, public.rosso_bugun());
  PERFORM public.build_suggestion_batch(v_uid, public.rosso_bugun(), 12);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.set_match_filters(int, int, boolean, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_match_filters(int, int, boolean, text[]) TO authenticated, service_role;

-- ── Nöbetçi: sertleştirme gerçekten uygulandı mı? ────────────────────────────
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.set_match_filters(int,int,boolean,text[])', 'EXECUTE')
     OR has_function_privilege('anon', 'public.get_match_filters()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.build_suggestion_batch(uuid,date,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION '0324: anon bu fonksiyonları çalıştırabiliyor';
  END IF;
END $$;
