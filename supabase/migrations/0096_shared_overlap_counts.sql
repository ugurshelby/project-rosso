-- ============================================================
-- 0096_shared_overlap_counts.sql
-- Doküman-kod tutarlılık taraması (2026-07-15) buldu: rosso-social-media.md
-- §2.1 eşleşme kartı kırılımında "X ortak sanatçı · Y ortak şarkı" sayaçları
-- vaat ediyordu ama pair_match_score yalnız ORAN (strip_overlap, Jaccard-benzeri)
-- döndürüyordu — gerçek COUNT hiç hesaplanmıyordu. Efendim onayıyla eklendi.
--
-- pair_match_score dönüş tipine shared_artist_count/shared_track_count eklenir
-- (OUT-parametre değişikliği → DROP+CREATE gerekir, Postgres kısıtı).
-- get_match_slots ve get_suggestions bu iki alanı da geçirir.
-- ============================================================

DROP FUNCTION IF EXISTS public.pair_match_score(uuid, uuid);

CREATE FUNCTION public.pair_match_score(a UUID, b UUID)
RETURNS TABLE(
  raw_score REAL, now_overlap REAL, evergreen_overlap REAL, shared_rare JSONB,
  shared_artist_count INT, shared_track_count INT
)
LANGUAGE plpgsql STABLE AS $$
DECLARE
  s_now      REAL;
  s_ever     REAL;
  s_song     REAL;
  s_artist   REAL;
  s_genre    REAL;
  s_behav    REAL;
  s_core     REAL;
  rare       JSONB;
  n_artists  INT;
  n_tracks   INT;
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
  s_song := (s_now + s_ever) / 2.0;

  SELECT COALESCE(
    (SELECT sqrt(sum(wa.w * wb.w)) FROM
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
       JOIN
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
       USING (artist))
    / NULLIF(sqrt(
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a) *
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b)), 0),
  0)::real INTO s_artist;

  SELECT public.genre_cosine(ga.vector, gb.vector)
  INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  s_behav := public.behavior_similarity(a, b);
  s_core  := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;

  SELECT jsonb_agg(artist ORDER BY combined DESC)
  INTO rare
  FROM (
    SELECT wa.artist, (wa.w + wb.w) AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
    ORDER BY combined ASC
    LIMIT 3
  ) q;

  -- Gerçek ortak sanatçı/şarkı SAYISI (§2.1 kırılım metni) — strip_overlap'in
  -- döndürdüğü oran değil, kesişim kümesinin eleman sayısı.
  SELECT count(*) INTO n_artists
  FROM (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=a) wa
  JOIN (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=b) wb
    USING (artist);

  SELECT count(*) INTO n_tracks
  FROM (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=a) ta
  JOIN (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=b) tb
    USING (merge_key);

  raw_score           := (0.85*s_core + 0.15*s_behav)::real;
  now_overlap          := s_now;
  evergreen_overlap    := s_ever;
  shared_rare          := COALESCE(rare, '[]'::jsonb);
  shared_artist_count  := COALESCE(n_artists, 0);
  shared_track_count   := COALESCE(n_tracks, 0);
  RETURN NEXT;
END;
$$;

-- ── get_match_slots — shared_artist_count/shared_track_count geçir ───────────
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
  shared_rare             JSONB,
  shared_artist_count     INT,
  shared_track_count      INT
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
    sl.shared_rare,
    pm.shared_artist_count,
    pm.shared_track_count
  FROM slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  CROSS JOIN LATERAL public.pair_match_score(p_user_id, sl.candidate_id) pm
  ORDER BY sl.raw_score DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_match_slots(uuid) TO authenticated, service_role;

-- ── get_suggestions — aynı iki alanı geçir ────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_suggestions(uuid, integer);

CREATE FUNCTION public.get_suggestions(p_user_id UUID DEFAULT auth.uid(), p_limit INT DEFAULT 12)
RETURNS TABLE(
  candidate_id    UUID,
  username        CITEXT,
  display_name    TEXT,
  age             INT,
  bio             TEXT,
  main_photo_path TEXT,
  affinity_pct    INT,
  shared_rare     JSONB,
  source          TEXT,
  shared_artist_count INT,
  shared_track_count  INT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_gender    TEXT;
  v_pref      TEXT[];
  v_my_city   TEXT;
  v_age_min   SMALLINT;
  v_age_max   SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
  v_min_behavior CONSTANT REAL := 0.85;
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
  WITH social AS (
    SELECT sc.candidate_id AS cand
    FROM public.get_social_circle_candidates(p_user_id, p_limit) sc
  ),
  social_count AS (SELECT count(*)::int AS n FROM social),
  contrast_pool AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE (SELECT n FROM social_count) < 3
      AND sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM social s WHERE s.cand = sp.user_id)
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
      AND public.behavior_similarity(p_user_id, sp.user_id) >= v_min_behavior
  ),
  contrast_scored AS (
    SELECT c.cand,
      public.genre_contrast_raw(p_user_id, c.cand) AS contrast,
      pm.shared_rare, pm.shared_artist_count, pm.shared_track_count
    FROM contrast_pool c
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, c.cand) pm
  ),
  contrast_top AS (
    SELECT cand, contrast, shared_rare, shared_artist_count, shared_track_count,
      percent_rank() OVER (ORDER BY contrast) AS pr
    FROM contrast_scored
    ORDER BY contrast DESC
    LIMIT GREATEST(0, p_limit - (SELECT n FROM social_count))
  ),
  social_scored AS (
    SELECT s.cand, sc.raw_score, sc.shared_rare, sc.shared_artist_count, sc.shared_track_count,
      percent_rank() OVER (ORDER BY sc.raw_score) AS pr
    FROM social s
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, s.cand) sc
  ),
  social_pool_size AS (SELECT count(*)::int AS n FROM social_scored),
  combined AS (
    SELECT cand, public._affinity_pct(raw_score, pr::real, (SELECT n FROM social_pool_size)) AS pct,
      shared_rare, shared_artist_count, shared_track_count, 'social'::text AS src
    FROM social_scored
    UNION ALL
    SELECT cand, public._affinity_pct(contrast, pr::real, (SELECT count(*)::int FROM contrast_top)) AS pct,
      shared_rare, shared_artist_count, shared_track_count, 'contrast'::text AS src
    FROM contrast_top
  )
  SELECT
    cb.cand,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int AS age,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = cb.cand ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    cb.pct,
    cb.shared_rare,
    cb.src,
    cb.shared_artist_count,
    cb.shared_track_count
  FROM combined cb
  JOIN public.social_profiles sp ON sp.user_id = cb.cand
  ORDER BY (cb.src = 'social') DESC, cb.pct DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_suggestions(uuid, int) TO authenticated, service_role;

-- NOT: "FROM anon" tek başına yetersiz — anon PUBLIC'in üyesi, yeni
-- CREATE edilen fonksiyon varsayılan PUBLIC EXECUTE alır (0095'in düzelttiği
-- aynı desen; bu dosyadaki DROP+CREATE bu hatayı tekrar açtı, uygulama
-- sonrası doğrulamada bulundu ve ayrı bir migration'la kapatıldı).
REVOKE EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) TO authenticated, service_role;
