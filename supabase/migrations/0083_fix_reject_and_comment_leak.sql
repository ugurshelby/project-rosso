-- ============================================================
-- 0083_fix_reject_and_comment_leak.sql
-- İki canlı bug (Efendim'in gerçek hesabıyla testinde bulundu, 2026-07-13):
--
-- 1) respond_match_request(p_accept=false) match_daily_slots.state'i hiç
--    güncellemiyordu — reddedilen aday sonsuza dek "requested" (İstek
--    gönderildi) görünmeye devam ediyordu. pass_candidate zaten doğru
--    yapıyordu (state='rejected'), respond_match_request'e aynı satır eklendi.
--
-- 2) get_suggestions'ın havuz filtresi yalnız match_requests + match_daily_slots
--    durumlarını dışlıyordu, comments tablosuna hiç bakmıyordu — kabul edilmiş
--    bir yorumdan (tanışma isteği) sonra karşı taraf öneri havuzunda kalmaya
--    devam ediyordu. build_match_batch'in candidates CTE'sine de aynı eksiklik
--    sızmıştı (aday havuzu comments'i hiç bilmiyordu).
-- ============================================================

CREATE OR REPLACE FUNCTION public.respond_match_request(p_request UUID, p_accept BOOLEAN)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_sender UUID; v_conv UUID; v_pair UUID[];
BEGIN
  SELECT sender_id INTO v_sender FROM public.match_requests
  WHERE id=p_request AND receiver_id=v_me AND status='pending';
  IF v_sender IS NULL THEN RAISE EXCEPTION 'not_found_or_forbidden'; END IF;

  UPDATE public.match_requests
  SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END, resolved_at=now()
  WHERE id=p_request;

  IF p_accept THEN
    v_pair := public._ordered_pair(v_me, v_sender);
    INSERT INTO public.conversations (user_a, user_b, opened_via)
    VALUES (v_pair[1], v_pair[2], 'match')
    ON CONFLICT (user_a, user_b) DO UPDATE SET status='active', updated_at=now()
    RETURNING id INTO v_conv;
    UPDATE public.match_daily_slots SET state='matched'
    WHERE candidate_id IN (v_me, v_sender) AND user_id IN (v_me, v_sender);
    RETURN v_conv;
  END IF;

  -- Reddedilince slot artık aktif değil — sender'ın günlük eşleşme listesinden düşer.
  UPDATE public.match_daily_slots SET state='rejected'
  WHERE user_id=v_sender AND candidate_id=v_me;
  RETURN NULL;
END;
$$;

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
      AND NOT EXISTS (SELECT 1 FROM public.comments c
                      WHERE (c.sender_id=p_user_id AND c.receiver_id=sp.user_id)
                         OR (c.sender_id=sp.user_id AND c.receiver_id=p_user_id))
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
      AND NOT EXISTS (SELECT 1 FROM public.comments c
                      WHERE (c.sender_id=p_user_id AND c.receiver_id=sp.user_id)
                         OR (c.sender_id=sp.user_id AND c.receiver_id=p_user_id))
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
