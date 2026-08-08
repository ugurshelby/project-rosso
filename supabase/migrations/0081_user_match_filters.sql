-- ============================================================
-- 0081_user_match_filters.sql
-- Sert filtreler (FAZ 1, Efendim kararı 2026-07-13): yaş/şehir/ilgi alanı +
-- ters-ilgi. Varsayılan KAPALI — satır yoksa/alanlar boşsa filtre uygulanmaz.
-- Hem eşleşme (build_match_batch) hem öneri (get_suggestions) kanalında geçerli.
-- Plan: docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md §3
-- ============================================================

CREATE TABLE public.user_match_filters (
  user_id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  age_min                    SMALLINT,
  age_max                    SMALLINT,
  same_city_only             BOOLEAN NOT NULL DEFAULT false,
  interest_keys              TEXT[] NOT NULL DEFAULT '{}',
  desired_partner_interests  TEXT[] NOT NULL DEFAULT '{}'
    CHECK (array_length(desired_partner_interests, 1) IS NULL OR array_length(desired_partner_interests, 1) <= 5),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_match_filters ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_match_filters_select_own ON public.user_match_filters
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY user_match_filters_upsert_own ON public.user_match_filters
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY user_match_filters_update_own ON public.user_match_filters
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY user_match_filters_delete_own ON public.user_match_filters
  FOR DELETE USING (auth.uid() = user_id);

-- ── build_match_batch — filtre entegrasyonu (0079'un candidates CTE'sine ek WHERE) ──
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
      -- ── FAZ 1 sert filtreler (satır yoksa/alan boşsa no-op) ──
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
      public.strip_overlap(p_user_id, c.cand, false) AS now_s,
      public.strip_overlap(p_user_id, c.cand, true)   AS ever_s,
      public.rare_overlap_raw(p_user_id, c.cand)      AS rare_raw,
      (SELECT s.shared_rare FROM public.pair_match_score(p_user_id, c.cand) s) AS shared_rare
    FROM candidates c
  ),
  bounds AS (
    SELECT min(rare_raw) AS lo, max(rare_raw) AS hi FROM raw_scores
  ),
  normalized AS (
    SELECT rs.cand, rs.now_s, rs.ever_s, rs.shared_rare,
      CASE WHEN b.hi = b.lo THEN 0
        ELSE (rs.rare_raw - b.lo) / (b.hi - b.lo)
      END AS rare_s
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

-- ── get_suggestions — aynı filtre bloğu (FAZ 1 kararı: filtre iki kanalda da geçerli) ──
CREATE OR REPLACE FUNCTION public.get_suggestions(p_user_id UUID DEFAULT auth.uid(), p_limit INT DEFAULT 12)
RETURNS TABLE(
  candidate_id    UUID,
  username        CITEXT,
  display_name    TEXT,
  age             INT,
  bio             TEXT,
  main_photo_path TEXT,
  affinity_pct    INT,
  shared_rare     JSONB
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_gender    TEXT;
  v_pref      TEXT[];
  v_pool      INT;
  v_my_city   TEXT;
  v_age_min   SMALLINT;
  v_age_max   SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT gender, gender_pref, city INTO v_gender, v_pref, v_my_city
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN; END IF;

  SELECT age_min, age_max, same_city_only, interest_keys, desired_partner_interests
  INTO v_age_min, v_age_max, v_same_city, v_interests, v_desired
  FROM public.user_match_filters WHERE user_id = p_user_id;
  v_same_city := COALESCE(v_same_city, false);
  v_interests := COALESCE(v_interests, '{}');
  v_desired   := COALESCE(v_desired, '{}');

  RETURN QUERY
  WITH pool AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id=p_user_id AND ms.candidate_id=sp.user_id
                        AND ms.batch_date=CURRENT_DATE AND ms.state IN ('active','requested','matched'))
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id=p_user_id AND mr.receiver_id=sp.user_id)
                         OR (mr.sender_id=sp.user_id AND mr.receiver_id=p_user_id))
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id)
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
  scored AS (
    SELECT p.cand, s.raw_score, s.shared_rare,
      percent_rank() OVER (ORDER BY s.raw_score) AS pr
    FROM pool p
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, p.cand) s
  ),
  cnt AS (SELECT count(*)::int AS n FROM scored)
  SELECT
    sc.cand,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int AS age,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = sc.cand ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    public._affinity_pct(sc.raw_score, sc.pr::real, (SELECT n FROM cnt)),
    sc.shared_rare
  FROM scored sc
  JOIN public.social_profiles sp ON sp.user_id = sc.cand
  ORDER BY sc.raw_score DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.build_match_batch(uuid, date) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, int) FROM anon;
