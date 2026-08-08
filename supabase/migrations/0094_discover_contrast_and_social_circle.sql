-- ============================================================
-- 0094_discover_contrast_and_social_circle.sql
-- Karar #7 — Zıt-Kutup Öneri Motoru (V1 = Yorum D) + FAZ 3 Sosyal Çevre.
-- Otorite: docs/plans/active/karar-7-zit-kutup-oneri-motoru.md
--
-- Besleme sırası (spec §1):
--   1. Sosyal çevre (birincil) — takip grafiğinin 2. derece bağlantıları
--   2. Zıt müzik zevki (fallback) — sosyal aday < 3 ise genre_contrast ile doldur
--
-- V1 = D: genre contrast ANA skor, davranış benzerliği yalnız EŞİK (çarpan değil).
-- MIN_BEHAVIOR_THRESHOLD ölçüldü (2026-07-15, 30 test profili + gerçek kullanıcı,
-- 325 çift): behavior_similarity dağılımı çok yüksek merkezli (medyan 0.94,
-- p25 0.85) — plan taslağındaki sabit 0.25-0.35 hiçbir adayı elemezdi. Alt
-- çeyrek (p25≈0.85) kullanıldı: %25 aday elenir, geri kalan genre_contrast'a
-- göre sıralanır.
-- ============================================================

-- get_suggestions dönüş tipi genişliyor (source kolonu eklendi) — Postgres
-- OUT-parametre değişikliğinde CREATE OR REPLACE yetmez, önce DROP gerekir.
DROP FUNCTION IF EXISTS public.get_suggestions(uuid, integer);

-- ── Yardımcı: iki kullanıcı arası HAM tür zıtlığı (1 - genre_cosine) ─────────
CREATE OR REPLACE FUNCTION public.genre_contrast_raw(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE AS $$
  SELECT (1.0 - COALESCE(public.genre_cosine(ga.vector, gb.vector), 0))::real
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id = a AND gb.user_id = b;
$$;

REVOKE EXECUTE ON FUNCTION public.genre_contrast_raw(uuid, uuid) FROM anon;

-- ── Sosyal çevre adayları — takip grafiğinin 2. derecesi ─────────────────────
-- "Benim takip ettiklerimin takip ettikleri" (kendim ve doğrudan takip
-- ettiklerim hariç). Aynı sert filtreler + discoverable/block/pass/anti-tekrar
-- kuralları uygulanır (spec: "her iki mod da aynı sert filtreleri okur").
CREATE OR REPLACE FUNCTION public.get_social_circle_candidates(p_user_id UUID, p_limit INT DEFAULT 12)
RETURNS TABLE(candidate_id UUID)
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
  WITH second_degree AS (
    -- Ben → A → B: B, benim 2. derece bağlantım (A doğrudan takip ettiğim).
    SELECT DISTINCT f2.followee_id AS cand
    FROM public.follows f1
    JOIN public.follows f2 ON f2.follower_id = f1.followee_id
    WHERE f1.follower_id = p_user_id
      AND f2.followee_id <> p_user_id
      AND NOT EXISTS (
        SELECT 1 FROM public.follows f0
        WHERE f0.follower_id = p_user_id AND f0.followee_id = f2.followee_id
      )
  )
  SELECT sd.cand
  FROM second_degree sd
  JOIN public.social_profiles sp ON sp.user_id = sd.cand
  WHERE sp.is_discoverable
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
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_social_circle_candidates(uuid, int) FROM anon;

-- ── get_suggestions — iki katmanlı: sosyal çevre (bir.) + zıt-kutup (fallback) ──
-- Spec §5 akışı:
--   1. Sosyal çevre adaylarını çek (yukarıdaki fonksiyon)
--   2. Sosyal aday < 3 ise → genre_contrast sıralı, behavior_similarity eşiğini
--      GEÇEN adaylarla doldur (kapı — çarpan değil)
--   3. Dedup: sosyal ∩ zıt boş kesişim (zıt-kutup sorgusu sosyal adayları hariç tutar)
--   4. Toplam 0 ise boş döner (empty-state, sahte öneri yok)
CREATE OR REPLACE FUNCTION public.get_suggestions(p_user_id UUID DEFAULT auth.uid(), p_limit INT DEFAULT 12)
RETURNS TABLE(
  candidate_id    UUID,
  username        CITEXT,
  display_name    TEXT,
  age             INT,
  bio             TEXT,
  main_photo_path TEXT,
  affinity_pct    INT,
  shared_rare     JSONB,
  source          TEXT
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
  v_social_count INT;
  -- V1=D kalibrasyonu (2026-07-15, 325 test çifti, alt çeyrek): davranış
  -- benzerliği bu eşiğin ALTINDAKİ adaylar zıt-kutup havuzuna hiç girmez.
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
  -- Zıt-kutup fallback yalnız sosyal aday < 3 ise devreye girer.
  contrast_pool AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE (SELECT n FROM social_count) < 3
      AND sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM social s WHERE s.cand = sp.user_id)  -- dedup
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
      -- V1=D kapısı: davranış eşiğini GEÇMEYEN aday zıt-kutup havuzuna hiç girmez.
      AND public.behavior_similarity(p_user_id, sp.user_id) >= v_min_behavior
  ),
  contrast_scored AS (
    SELECT c.cand,
      public.genre_contrast_raw(p_user_id, c.cand) AS contrast,
      (SELECT s.shared_rare FROM public.pair_match_score(p_user_id, c.cand) s) AS shared_rare
    FROM contrast_pool c
  ),
  contrast_top AS (
    SELECT cand, contrast, shared_rare,
      percent_rank() OVER (ORDER BY contrast) AS pr
    FROM contrast_scored
    ORDER BY contrast DESC
    LIMIT GREATEST(0, p_limit - (SELECT n FROM social_count))
  ),
  -- Sosyal aday skorlanır (mevcut pair_match_score ile — takip grafiği zaten
  -- birincil sinyal, uyum% ikincil bilgi olarak gösterilir).
  social_scored AS (
    SELECT s.cand, sc.raw_score, sc.shared_rare,
      percent_rank() OVER (ORDER BY sc.raw_score) AS pr
    FROM social s
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, s.cand) sc
  ),
  social_pool_size AS (SELECT count(*)::int AS n FROM social_scored),
  combined AS (
    SELECT cand, public._affinity_pct(raw_score, pr::real, (SELECT n FROM social_pool_size)) AS pct,
      shared_rare, 'social'::text AS src
    FROM social_scored
    UNION ALL
    SELECT cand, public._affinity_pct(contrast, pr::real, (SELECT count(*)::int FROM contrast_top)) AS pct,
      shared_rare, 'contrast'::text AS src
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
    cb.src
  FROM combined cb
  JOIN public.social_profiles sp ON sp.user_id = cb.cand
  ORDER BY (cb.src = 'social') DESC, cb.pct DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, int) FROM anon;
