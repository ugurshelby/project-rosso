-- ============================================================
-- 0044_social_match_engine_rpc.sql
-- FAZ SOCIAL S4 — Eşleşme motoru RPC'leri (Modül 1.11-1.12, 2.2-2.5).
-- P6 taste tabloları (user_track_weights/genre_vectors/taste_profile/top_strips)
-- üzerine oturur. v1: SQL kosinüs + overlap (HNSW v2'ye ertelendi).
-- Otorite: rosso-social-media.md §1.11; spec §2.2.
-- ============================================================

-- ── Yardımcı: iki jsonb tür vektörü arası kosinüs benzerliği ─────────────────
CREATE OR REPLACE FUNCTION public.genre_cosine(a JSONB, b JSONB)
RETURNS REAL LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  dot   NUMERIC := 0;
  na    NUMERIC := 0;
  nb    NUMERIC := 0;
  k     TEXT;
  va    NUMERIC;
  vb    NUMERIC;
BEGIN
  IF a IS NULL OR b IS NULL THEN RETURN 0; END IF;
  -- a'nın anahtarları üzerinden dot + |a|; b üstünden |b|
  FOR k, va IN SELECT key, value::numeric FROM jsonb_each_text(a) LOOP
    na := na + va*va;
    vb := (b ->> k)::numeric;
    IF vb IS NOT NULL THEN dot := dot + va*vb; END IF;
  END LOOP;
  FOR vb IN SELECT value::numeric FROM jsonb_each_text(b) LOOP
    nb := nb + vb*vb;
  END LOOP;
  IF na = 0 OR nb = 0 THEN RETURN 0; END IF;
  RETURN (dot / (sqrt(na) * sqrt(nb)))::real;
END;
$$;

-- ── Yardımcı: iki kullanıcının davranışsal profil kosinüsü (§1.11 %15 eksen) ──
CREATE OR REPLACE FUNCTION public.behavior_similarity(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE AS $$
  WITH pa AS (SELECT * FROM public.user_taste_profile WHERE user_id = a),
       pb AS (SELECT * FROM public.user_taste_profile WHERE user_id = b)
  SELECT COALESCE(1.0 - (
    ( abs(COALESCE(pa.intentionality,0)      - COALESCE(pb.intentionality,0))
    + abs(COALESCE(pa.shuffle_reliance,0)    - COALESCE(pb.shuffle_reliance,0))
    + abs(COALESCE(pa.completion_loyalty,0)  - COALESCE(pb.completion_loyalty,0))
    + abs(COALESCE(pa.exploration_rate,0)    - COALESCE(pb.exploration_rate,0))
    ) / 4.0
  ), 0)::real
  FROM pa, pb;
$$;

-- ── Yardımcı: iki şerit örtüşmesi (§1.11 iki şerit ayrı) ─────────────────────
-- merge_key kesişimi, final_weight ağırlıklı (Jaccard-benzeri normalize).
CREATE OR REPLACE FUNCTION public.strip_overlap(a UUID, b UUID, p_evergreen BOOLEAN)
RETURNS REAL LANGUAGE sql STABLE AS $$
  WITH ta AS (
    SELECT merge_key, final_weight FROM public.user_track_weights
    WHERE user_id = a AND is_evergreen = p_evergreen
  ),
  tb AS (
    SELECT merge_key, final_weight FROM public.user_track_weights
    WHERE user_id = b AND is_evergreen = p_evergreen
  ),
  shared AS (
    SELECT ta.final_weight * tb.final_weight AS w
    FROM ta JOIN tb USING (merge_key)
  )
  SELECT COALESCE(
    (SELECT sqrt(sum(w)) FROM shared)
    / NULLIF(sqrt((SELECT sum(final_weight) FROM ta) * (SELECT sum(final_weight) FROM tb)), 0),
  0)::real;
$$;

-- ── Ana skorlama: iki kullanıcı arası S_final ───────────────────────────────
-- S = 0.40şarkı + 0.30sanatçı + 0.30tür (rosso-social-media §1.11 basitleştirilmiş v1:
--   şarkı = strip_overlap(now+evergreen ortalaması), sanatçı = artist overlap,
--   tür = genre_cosine). S_final = 0.85·S + 0.15·davranış.
CREATE OR REPLACE FUNCTION public.pair_match_score(a UUID, b UUID)
RETURNS TABLE(raw_score REAL, now_overlap REAL, evergreen_overlap REAL, shared_rare JSONB)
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
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
  s_song := (s_now + s_ever) / 2.0;

  -- Sanatçı örtüşmesi: ortak sanatçı final_weight ağırlıklı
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

  -- Tür kosinüsü
  SELECT public.genre_cosine(ga.vector, gb.vector)
  INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  s_behav := public.behavior_similarity(a, b);
  s_core  := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;

  -- Ortak nadir sanatçılar (konuşma başlatıcı) — düşük toplam ağırlık = nadir
  SELECT jsonb_agg(artist ORDER BY combined DESC)
  INTO rare
  FROM (
    SELECT wa.artist, (wa.w + wb.w) AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
    ORDER BY combined ASC   -- en nadir (düşük ağırlık) önce → sonra üstten al
    LIMIT 3
  ) q;

  raw_score        := (0.85*s_core + 0.15*s_behav)::real;
  now_overlap      := s_now;
  evergreen_overlap:= s_ever;
  shared_rare      := COALESCE(rare, '[]'::jsonb);
  RETURN NEXT;
END;
$$;

-- ── Günlük batch üretici (service_role/cron — IDOR guard) ────────────────────
-- Multi-Channel Retrieval (v1 basit): genre kosinüs + track overlap adayları →
-- hard filter (cinsiyet çift-taraflı + block + anti-tekrar) → heavy scoring → top-5.
CREATE OR REPLACE FUNCTION public.build_match_batch(p_user_id UUID, p_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inserted INTEGER := 0;
  v_gender   TEXT;
  v_pref     TEXT[];
BEGIN
  -- Guard: yalnız kendisi veya service_role
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN 0; END IF;

  -- Aday havuzu: discoverable + karşılıklı cinsiyet + block yok + anti-tekrar
  WITH candidates AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      -- çift taraflı cinsiyet (§2.4): benim tercihim onu, onun tercihi beni kapsar
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp WHERE mp.user_id=p_user_id AND mp.passed_id=sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id=p_user_id AND mr.receiver_id=sp.user_id)
                         OR (mr.sender_id=sp.user_id AND mr.receiver_id=p_user_id))
      -- taste verisi olan (uygunluk eşiği §1.10 — track weights var)
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id LIMIT 1)
  ),
  scored AS (
    SELECT c.cand, s.raw_score, s.now_overlap, s.evergreen_overlap, s.shared_rare
    FROM candidates c
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, c.cand) s
    ORDER BY s.raw_score DESC
    LIMIT 5
  )
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, now_overlap, evergreen_overlap, shared_rare, state)
  SELECT p_user_id, cand, p_date, raw_score, now_overlap, evergreen_overlap, shared_rare, 'active'
  FROM scored
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.build_match_batch(uuid, date) FROM anon;
REVOKE EXECUTE ON FUNCTION public.genre_cosine(jsonb, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.behavior_similarity(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.strip_overlap(uuid, uuid, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) FROM anon;
