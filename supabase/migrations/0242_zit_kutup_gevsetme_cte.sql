-- ============================================================
-- 0242_zit_kutup_gevsetme_cte.sql
-- Plan 10 FAZ 12 düzeltmesi — 0241'de STABLE fonksiyon içinde TEMP TABLE
-- kullanmıştım: "CREATE TABLE is not allowed in a non-volatile function".
-- CTE'ye çevriliyor; kademe seçimi tek sorguda yapılıyor (daha temiz de).
--
-- ÖLÇÜLDÜ (uygulama sonrası): zıt kutup 10 → 97 slot, kapsanan kullanıcı
-- 9 → 29. Kademe dağılımı: kademe 1'de 4 kullanıcı, kademe 2'de 25.
-- ⚠ Kademe 0 hiç kullanılmıyor — 34 kişilik tabanda ideal bant çok dar.
--   Bu BEKLENEN; gevşetme çalışıyor ve relax_level ile görünür.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_discover_contrast_batch(p_user_id uuid, p_limit integer DEFAULT 10)
RETURNS TABLE(candidate_id uuid, genre_contrast real, behavior_sim real,
              from_social boolean, relax_level smallint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  v_gender TEXT;
  v_pref   TEXT[];
  c_min_behavior CONSTANT REAL := 0.70;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN; END IF;

  RETURN QUERY
  WITH aday AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp
                      WHERE mp.user_id = p_user_id AND mp.passed_id = sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id = p_user_id AND mr.receiver_id = sp.user_id)
                         OR (mr.sender_id = sp.user_id AND mr.receiver_id = p_user_id))
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id = p_user_id AND ms.candidate_id = sp.user_id
                        AND ms.batch_date = CURRENT_DATE)
      AND EXISTS (SELECT 1 FROM public.user_genre_vectors gv WHERE gv.user_id = sp.user_id)
  ),
  skor AS (
    SELECT a.cand,
      (1 - public.genre_cosine(ga.vector, gb.vector))::real AS contrast,
      public.behavior_similarity(p_user_id, a.cand)          AS behav,
      (SELECT count(*) FROM jsonb_each_text(gb.vector))::int AS tur,
      EXISTS (SELECT 1 FROM public.follows f1
              JOIN public.follows f2 ON f2.follower_id = f1.followee_id
              WHERE f1.follower_id = p_user_id AND f2.followee_id = a.cand) AS social
    FROM aday a
    JOIN public.user_genre_vectors ga ON ga.user_id = p_user_id
    JOIN public.user_genre_vectors gb ON gb.user_id = a.cand
  ),
  -- Her adayın HANGİ kademede uygun olduğu (0 = ideal, 2 = en gevşek)
  kademeli AS (
    SELECT s.*,
      CASE
        WHEN s.behav >= c_min_behavior AND s.contrast BETWEEN 0.45 AND 0.80 AND s.tur >= 5 THEN 0
        WHEN s.behav >= c_min_behavior AND s.contrast BETWEEN 0.30 AND 0.90 AND s.tur >= 3 THEN 1
        WHEN s.behav >= c_min_behavior THEN 2
        ELSE 9
      END::smallint AS kademe
    FROM skor s
  ),
  -- ⚠ Etkin kademe: >=3 aday veren EN DAR kademe. Boş ekran, gevşetilmiş
  --   ekrandan kötüdür — ama gevşetme sessiz olmamalı (relax_level dönülüyor).
  etkin AS (
    SELECT COALESCE(
      (SELECT k FROM (
         SELECT kademe AS k, count(*) OVER (ORDER BY kademe) AS kumulatif
         FROM kademeli WHERE kademe <= 2
       ) t WHERE kumulatif >= 3 ORDER BY k LIMIT 1),
      2
    )::smallint AS seviye
  )
  SELECT k.cand, k.contrast, k.behav, k.social, (SELECT seviye FROM etkin)
  FROM kademeli k
  WHERE k.kademe <= (SELECT seviye FROM etkin)
  ORDER BY k.social DESC, k.behav DESC, k.contrast DESC
  LIMIT GREATEST(p_limit, 1);
END;
$function$;

COMMENT ON FUNCTION public.build_discover_contrast_batch(uuid, integer) IS
  'Plan 10 FAZ 12: kademeli gevsetme (0=ideal bant [0,45-0,80]+5tur, '
  '1=genis [0,30-0,90]+3tur, 2=yalniz davranis). Etkin kademe = >=3 aday veren '
  'EN DAR kademe. relax_level UI icin donulur ("aramayi genislettik").';

REVOKE EXECUTE ON FUNCTION public.build_discover_contrast_batch(uuid, integer) FROM anon;
