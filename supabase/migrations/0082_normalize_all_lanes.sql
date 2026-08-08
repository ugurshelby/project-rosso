-- ============================================================
-- 0082_normalize_all_lanes.sql
-- Üç kulvarın (now/evergreen/rare) adil karşılaştırılabilmesi için ÜÇÜ DE
-- kullanıcının kendi aday havuzunda min-max normalize edilir (Efendim kararı,
-- 2026-07-13). Önceden yalnız rare normalize ediliyordu, now/evergreen ham
-- skordu — rare her zaman havuzun en yükseğini 1.0'a çektiği için sistematik
-- olarak kazanıyordu (0'dan hiç 1'e yaklaşamayan ham skorlara karşı haksız
-- avantaj). Artık üçü de aynı 0..1 ölçekte yarışıyor.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_match_batch(p_user_id UUID, p_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inserted INTEGER := 0;
  v_gender   TEXT;
  v_pref     TEXT[];
  v_my_city  TEXT;
  v_age_min  SMALLINT;
  v_age_max  SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref, city INTO v_gender, v_pref, v_my_city
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN 0; END IF;

  SELECT age_min, age_max, same_city_only, interest_keys, desired_partner_interests
  INTO v_age_min, v_age_max, v_same_city, v_interests, v_desired
  FROM public.user_match_filters WHERE user_id = p_user_id;
  v_same_city := COALESCE(v_same_city, false);
  v_interests := COALESCE(v_interests, '{}');
  v_desired   := COALESCE(v_desired, '{}');

  WITH candidates AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp WHERE mp.user_id=p_user_id AND mp.passed_id=sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id=p_user_id AND mr.receiver_id=sp.user_id)
                         OR (mr.sender_id=sp.user_id AND mr.receiver_id=p_user_id))
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id LIMIT 1)
      AND (v_age_min IS NULL OR date_part('year', age(sp.birth_date)) >= v_age_min)
      AND (v_age_max IS NULL OR date_part('year', age(sp.birth_date)) <= v_age_max)
      AND (NOT v_same_city OR sp.city = v_my_city)
      AND (v_interests = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_interests)))
      AND (v_desired = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_desired)))
  ),
  raw_scores AS (
    SELECT c.cand,
      public.strip_overlap(p_user_id, c.cand, false) AS now_raw,
      public.strip_overlap(p_user_id, c.cand, true)   AS ever_raw,
      public.rare_overlap_raw(p_user_id, c.cand)      AS rare_raw,
      (SELECT s.shared_rare FROM public.pair_match_score(p_user_id, c.cand) s) AS shared_rare
    FROM candidates c
  ),
  bounds AS (
    SELECT
      min(now_raw)  AS now_lo,  max(now_raw)  AS now_hi,
      min(ever_raw) AS ever_lo, max(ever_raw) AS ever_hi,
      min(rare_raw) AS rare_lo, max(rare_raw) AS rare_hi
    FROM raw_scores
  ),
  normalized AS (
    -- Her kulvar AYRI AYRI, bu kullanıcının kendi aday havuzu içinde 0..1
    -- min-max normalize edilir — üçü de aynı ölçekte adil yarışır.
    SELECT rs.cand, rs.shared_rare,
      CASE WHEN b.now_hi = b.now_lo THEN 0 ELSE (rs.now_raw - b.now_lo) / (b.now_hi - b.now_lo) END AS now_s,
      CASE WHEN b.ever_hi = b.ever_lo THEN 0 ELSE (rs.ever_raw - b.ever_lo) / (b.ever_hi - b.ever_lo) END AS ever_s,
      CASE WHEN b.rare_hi = b.rare_lo THEN 0 ELSE (rs.rare_raw - b.rare_lo) / (b.rare_hi - b.rare_lo) END AS rare_s
    FROM raw_scores rs CROSS JOIN bounds b
  ),
  scored AS (
    SELECT n.cand, n.now_s, n.ever_s, n.rare_s, n.shared_rare,
      sorted.v1 AS best_s,
      sorted.v2 AS second_s,
      CASE
        WHEN n.now_s >= n.ever_s AND n.now_s >= n.rare_s THEN 'now'
        WHEN n.ever_s >= n.rare_s THEN 'evergreen'
        ELSE 'rare'
      END AS m_type
    FROM normalized n
    CROSS JOIN LATERAL (
      SELECT a[1] AS v1, a[2] AS v2
      FROM (SELECT array_agg(v ORDER BY v DESC) AS a
            FROM unnest(ARRAY[n.now_s, n.ever_s, n.rare_s]) v) t
    ) sorted
    WHERE n.now_s > 0 OR n.ever_s > 0 OR n.rare_s > 0
  ),
  top5 AS (
    SELECT * FROM scored
    ORDER BY best_s DESC, second_s DESC
    LIMIT 5
  )
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, now_overlap, evergreen_overlap,
     rare_score, match_type, shared_rare, state)
  SELECT p_user_id, cand, p_date, best_s, now_s, ever_s, rare_s, m_type, shared_rare, 'active'
  FROM top5
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;
