-- ============================================================
-- 0080_get_match_slots_three_lane.sql
-- get_match_slots — üç kulvarın (now/evergreen/rare) her biri KENDİ percentile'ıyla
-- ayrı ayrı "uyum %"e çevrilir (0079'un devamı — hero + diğer skorların gösterimi,
-- Efendim kararı §3.7). _affinity_pct aynı kalır, üç kez farklı percent_rank ile çağrılır.
-- ============================================================

DROP FUNCTION IF EXISTS public.get_match_slots(uuid);

CREATE FUNCTION public.get_match_slots(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE(
  candidate_id            UUID,
  username                CITEXT,
  display_name            TEXT,
  age                     INT,
  bio                     TEXT,
  main_photo_path         TEXT,
  state                   TEXT,
  match_type              TEXT,
  now_affinity_pct        INT,
  evergreen_affinity_pct  INT,
  rare_affinity_pct       INT,
  now_overlap             REAL,
  evergreen_overlap       REAL,
  rare_score              REAL,
  shared_rare             JSONB
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_pool INT;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT count(*) INTO v_pool
  FROM public.match_daily_slots
  WHERE user_id = p_user_id AND batch_date = CURRENT_DATE;

  RETURN QUERY
  WITH slots AS (
    SELECT s.*,
      percent_rank() OVER (ORDER BY s.now_overlap)       AS pr_now,
      percent_rank() OVER (ORDER BY s.evergreen_overlap) AS pr_ever,
      percent_rank() OVER (ORDER BY s.rare_score)        AS pr_rare
    FROM public.match_daily_slots s
    WHERE s.user_id = p_user_id
      AND s.batch_date = CURRENT_DATE
      AND s.state IN ('active','requested')
      AND NOT public.are_blocked(p_user_id, s.candidate_id)
  )
  SELECT
    sl.candidate_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int AS age,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = sl.candidate_id ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    sl.state,
    sl.match_type,
    public._affinity_pct(sl.now_overlap, sl.pr_now::real, v_pool),
    public._affinity_pct(sl.evergreen_overlap, sl.pr_ever::real, v_pool),
    public._affinity_pct(sl.rare_score, sl.pr_rare::real, v_pool),
    sl.now_overlap,
    sl.evergreen_overlap,
    sl.rare_score,
    sl.shared_rare
  FROM slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  ORDER BY sl.raw_score DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM anon;
