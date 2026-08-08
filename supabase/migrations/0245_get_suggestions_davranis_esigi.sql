-- ============================================================
-- 0245_get_suggestions_davranis_esigi.sql
-- `get_suggestions` davranış eşiği FAZ 11 sonrası bayat kaldı.
--
-- ⚠ ÖLÇÜLEN KIRIK (2026-08-06, test senaryosu kurulurken):
--   Keşfet öneri havuzu Efendim'e **0 satır** dönüyordu.
--   Adım adım: sosyal çevre 0 → zıt kutup havuzuna düşer → filtreleri geçen
--   **1 aday** (`elif_sahin`) → davranış eşiği **0,85** → **0**.
--
--   Kök neden: FAZ 11'de (0235) `behavior_similarity` yeniden tanımlandı
--   (Manhattan/4 + Chebyshev). Popülasyon medyanı **0,945 → 0,693** düştü.
--   `get_suggestions` içindeki `v_min_behavior = 0.85` sabiti o eski dağılıma
--   göre seçilmişti ve GÜNCELLENMEDİ.
--
--   ⚠ DERS: bir metriği yeniden tanımlarken, o metriğe bağlı TÜM eşikler
--   yeniden kalibre edilmeli. Metrik tek yerde ama eşikleri dağınık.
--   (`build_discover_contrast_batch` 0240'ta 0,70'e çekilmişti — burası atlandı.)
--
-- ══ EŞİK KALİBRASYONU (ölçüldü, 561 çift) ═════════════════════════════════
--   medyan 0,693 · P75 **0,807**
--   eşik 0,85 -> 110 çift · 0,80 -> 150 · 0,75 -> 212 · 0,70 -> 270
--
--   SEÇİLEN: **0,80** — P75'e oturur ("üst çeyrek" anlamını korur),
--   `build_discover_contrast_batch`'in 0,70'iyle tutarlı hiyerarşi kurar
--   (öneri havuzu daha seçici, zıt kutup daha geniş).
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_suggestions(p_user_id uuid DEFAULT auth.uid(), p_limit integer DEFAULT 12)
RETURNS TABLE(candidate_id uuid, username citext, display_name text, age integer,
              bio text, main_photo_path text, affinity_pct integer, shared_rare jsonb,
              source text, shared_artist_count integer, shared_track_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  v_gender    TEXT;
  v_pref      TEXT[];
  v_my_city   TEXT;
  v_age_min   SMALLINT;
  v_age_max   SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
  -- ⚠ 0,85 -> 0,80 (FAZ 11 sonrası kalibrasyon; P75 = 0,807)
  v_min_behavior CONSTANT REAL := 0.80;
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
      pm.shared_rare          AS pm_shared_rare,
      pm.shared_artist_count  AS pm_artist_count,
      pm.shared_track_count   AS pm_track_count
    FROM contrast_pool c
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, c.cand) pm
  ),
  contrast_top AS (
    SELECT cs.cand, cs.contrast, cs.pm_shared_rare, cs.pm_artist_count, cs.pm_track_count,
           percent_rank() OVER (ORDER BY cs.contrast) AS pr
    FROM contrast_scored cs
    ORDER BY cs.contrast DESC
    LIMIT GREATEST(0, p_limit - (SELECT n FROM social_count))
  ),
  social_scored AS (
    SELECT s.cand, sc.raw_score,
           sc.shared_rare         AS pm_shared_rare,
           sc.shared_artist_count AS pm_artist_count,
           sc.shared_track_count  AS pm_track_count,
           percent_rank() OVER (ORDER BY sc.raw_score) AS pr
    FROM social s
    CROSS JOIN LATERAL public.pair_match_score(p_user_id, s.cand) sc
  ),
  social_pool_size AS (SELECT count(*)::int AS n FROM social_scored),
  combined AS (
    SELECT ss.cand,
           public._affinity_pct(ss.raw_score, ss.pr::real, (SELECT n FROM social_pool_size)) AS pct,
           ss.pm_shared_rare, ss.pm_artist_count, ss.pm_track_count,
           'social'::text AS src
    FROM social_scored ss
    UNION ALL
    SELECT ct.cand,
           public._affinity_pct(ct.contrast, ct.pr::real, (SELECT count(*)::int FROM contrast_top)) AS pct,
           ct.pm_shared_rare, ct.pm_artist_count, ct.pm_track_count,
           'contrast'::text AS src
    FROM contrast_top ct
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
    cb.pm_shared_rare,
    cb.src,
    cb.pm_artist_count,
    cb.pm_track_count
  FROM combined cb
  JOIN public.social_profiles sp ON sp.user_id = cb.cand
  ORDER BY (cb.src = 'social') DESC, cb.pct DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$function$;

COMMENT ON FUNCTION public.get_suggestions(uuid, integer) IS
  'Plan 10: davranis esigi 0,85 -> 0,80 (FAZ 11 sonrasi kalibrasyon, P75=0,807). '
  'Eski esik behavior_similarity in ESKI dagilimina (medyan 0,945) gore secilmisti; '
  'metrik yeniden tanimlaninca (medyan 0,693) oneri havuzu 0 satir donuyordu.';

REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, integer) FROM anon;
