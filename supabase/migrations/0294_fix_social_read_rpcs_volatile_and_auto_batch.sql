-- 0294_fix_social_read_rpcs_volatile_and_auto_batch.sql
-- 1. get_suggestions: STABLE kaldırıldı (DML içeren build_suggestion_batch çağrısı nedeniyle
--    "cannot execute UPDATE in a read-only transaction" hatası veriyordu).
--    ORDER BY pkg.score DESC olarak düzeltildi.
-- 2. get_match_slots: STABLE kaldırıldı ve henüz bugünkü eşleşme partisi oluşturulmamışsa
--    otomatik build_match_batch fallback'i eklendi (get_suggestions ile aynı desen).
--    Ambiguous state kolon referansı sl_check ile nitelendi.
-- 3. Yetkiler: service_role ve authenticated için EXECUTE grant'leri verildi.

CREATE OR REPLACE FUNCTION public.get_match_slots(p_user_id uuid DEFAULT auth.uid())
RETURNS TABLE (
  candidate_id uuid,
  username citext,
  display_name text,
  age integer,
  bio text,
  main_photo_path text,
  state text,
  match_type text,
  now_affinity_pct integer,
  evergreen_affinity_pct integer,
  rare_affinity_pct integer,
  now_overlap real,
  evergreen_overlap real,
  rare_score real,
  shared_rare jsonb,
  shared_artist_count integer,
  shared_track_count integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_var boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.match_daily_slots sl_check
    WHERE sl_check.user_id = p_user_id
      AND sl_check.batch_date = public.rosso_bugun()
      AND sl_check.state IN ('active','requested')
  ) INTO v_var;

  IF NOT v_var THEN
    PERFORM public.build_match_batch(p_user_id, public.rosso_bugun());
  END IF;

  RETURN QUERY
  SELECT
    sl.candidate_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = sl.candidate_id ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    sl.state,
    sl.match_type,
    public._affinity_pct_v2(sl.raw_score),
    public._affinity_pct_v2(sl.raw_score),
    public._affinity_pct_v2(sl.raw_score),
    sl.now_overlap,
    sl.evergreen_overlap,
    sl.rare_score,
    '[]'::jsonb,
    ov.shared_artists,
    ov.shared_tracks
  FROM public.match_daily_slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  CROSS JOIN LATERAL public.pair_overlap_raw(p_user_id, sl.candidate_id) ov
  WHERE sl.user_id = p_user_id
    AND sl.batch_date = public.rosso_bugun()
    AND sl.state IN ('active','requested')
    AND NOT public.are_blocked(p_user_id, sl.candidate_id)
  ORDER BY sl.raw_score DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_match_slots(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_suggestions(
  p_user_id uuid DEFAULT auth.uid(),
  p_limit integer DEFAULT 12
)
RETURNS TABLE (
  candidate_id uuid,
  username citext,
  display_name text,
  age integer,
  bio text,
  main_photo_path text,
  affinity_pct integer,
  shared_rare jsonb,
  source text,
  shared_artist_count integer,
  shared_track_count integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_var boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.suggestion_daily_pkg pkg_check
    WHERE pkg_check.user_id = p_user_id
      AND pkg_check.batch_date = public.rosso_bugun()
      AND pkg_check.state = 'active'
  ) INTO v_var;

  -- Yedek yol: paket yoksa anında üret (ilk giriş / cron kaçmış).
  IF NOT v_var THEN
    PERFORM public.build_suggestion_batch(p_user_id, public.rosso_bugun(), p_limit);
  END IF;

  RETURN QUERY
  SELECT
    pkg.candidate_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = pkg.candidate_id ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    NULL::integer AS affinity_pct,
    '[]'::jsonb,
    pkg.source,
    ov.shared_artists,
    ov.shared_tracks
  FROM public.suggestion_daily_pkg pkg
  JOIN public.social_profiles sp ON sp.user_id = pkg.candidate_id
  CROSS JOIN LATERAL public.pair_overlap_raw(p_user_id, pkg.candidate_id) ov
  WHERE pkg.user_id = p_user_id
    AND pkg.batch_date = public.rosso_bugun()
    AND pkg.state = 'active'
    AND NOT public.are_blocked(p_user_id, pkg.candidate_id)
  ORDER BY pkg.score DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_suggestions(uuid, integer) TO authenticated, service_role;
