-- ============================================================
-- 0286_refresh_user_taste_timeout.sql
-- refresh_user_taste orkestratörüne 60 saniyelik statement_timeout tanımlar.
-- 125K+ dinlemesi olan kullanıcılarda 7 adımlı tam zincirin 8 sn sınırına
-- takılmadan güvenle tamamlanmasını garanti eder.
-- ============================================================

CREATE OR REPLACE FUNCTION public.refresh_user_taste(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET statement_timeout = 60000
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  PERFORM compute_user_track_weights(p_user_id);
  PERFORM apply_liked_songs_weight(p_user_id);
  PERFORM compute_user_behavioral_signals(p_user_id);
  PERFORM compute_user_genre_vector(p_user_id);
  PERFORM compute_user_mainstream(p_user_id);
  PERFORM compute_user_identity(p_user_id);
  PERFORM materialize_user_top_strips(p_user_id, 20);
END;
$$;

COMMENT ON FUNCTION public.refresh_user_taste(uuid) IS
  'Taste yenileme orkestratörü (60s timeout güvenliği). 7 adımlı zinciri sırayla koşturur.';
