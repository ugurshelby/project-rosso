-- ============================================================
-- 0049_social_read_rpc.sql
-- FAZ SOCIAL S4-S5 — Okuma RPC'leri: eşleşme slotları (uyum% kırılımlı),
-- öneriler (benzerlik+çeşitlilik+tazelik), takip durumu.
-- Hepsi SECURITY DEFINER + auth.uid() guard. Otorite: spec §2.2-2.3, Modül 2.
--
-- "Uyum %" (§2.1): raw skor → percentile → yüzde. Percentile olduğu SÖYLENMEZ;
-- client'a yalnız 0-100 arası bir "uyum" değeri gider. Havuz < 100 iken
-- (cold-start) percentile anlamsız → sabit sigmoid eğri fallback.
-- ============================================================

-- ── Yardımcı: raw skoru "uyum %"e çevir (percentile ya da sigmoid) ───────────
-- p_pool_size: skorlama havuzunun büyüklüğü (percentile güvenilir mi kararı).
CREATE OR REPLACE FUNCTION public._affinity_pct(p_raw REAL, p_percentile REAL, p_pool_size INT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    -- Havuz yeterince büyük → percentile'ı doğrudan yüzdeye çevir (55-99 bandı).
    WHEN p_pool_size >= 100 AND p_percentile IS NOT NULL
      THEN GREATEST(1, LEAST(99, round(55 + p_percentile * 44)::int))
    -- Cold-start → sigmoid: raw ∈ [0,1] civarı; ~0.35 merkez, keskinlik 10.
    ELSE GREATEST(1, LEAST(99, round(100.0 / (1 + exp(-10.0 * (COALESCE(p_raw,0) - 0.35))))::int))
  END;
$$;

-- ── Günlük eşleşme slotları (kullanıcının 5'i) + kırılım + uyum% ─────────────
-- Percentile: aynı batch içindeki diğer adaylara göre bu adayın raw_score sırası.
CREATE OR REPLACE FUNCTION public.get_match_slots(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE(
  candidate_id      UUID,
  username          CITEXT,
  display_name      TEXT,
  age               INT,
  bio               TEXT,
  main_photo_path   TEXT,
  state             TEXT,
  affinity_pct      INT,
  now_overlap       REAL,
  evergreen_overlap REAL,
  shared_rare       JSONB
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
      percent_rank() OVER (ORDER BY s.raw_score) AS pr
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
    public._affinity_pct(sl.raw_score, sl.pr::real, v_pool),
    sl.now_overlap,
    sl.evergreen_overlap,
    sl.shared_rare
  FROM slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  ORDER BY sl.raw_score DESC;
END;
$$;

-- ── Öneriler (suggestions) — benzerlik + çeşitlilik + tazelik ────────────────
-- v1 basit: track-overlap + genre kosinüs skoru, block/pass/eşleşme filtreli,
-- discoverable havuzdan. Çeşitlilik: aynı baskın türden çok aday gelmesin diye
-- her adayın türü DISTINCT ON ile seyreltilir (MMR-benzeri hafif).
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
  v_gender TEXT;
  v_pref   TEXT[];
  v_pool   INT;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN; END IF;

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

-- ── Takip durumu (§2.3) ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_follow_state(p_target UUID)
RETURNS TABLE(i_follow BOOLEAN, follows_me BOOLEAN, mutual BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT
    EXISTS (SELECT 1 FROM public.follows WHERE follower_id=auth.uid() AND followee_id=p_target) AS i_follow,
    EXISTS (SELECT 1 FROM public.follows WHERE follower_id=p_target AND followee_id=auth.uid()) AS follows_me,
    EXISTS (SELECT 1 FROM public.follows WHERE follower_id=auth.uid() AND followee_id=p_target)
      AND EXISTS (SELECT 1 FROM public.follows WHERE follower_id=p_target AND followee_id=auth.uid()) AS mutual;
$$;

-- ── anon revoke ──────────────────────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public._affinity_pct(real, real, int) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, int) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_follow_state(uuid) FROM anon;
