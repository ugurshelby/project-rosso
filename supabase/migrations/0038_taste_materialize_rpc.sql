-- ============================================================
-- 0038_taste_materialize_rpc.sql
-- FAZ P6.7 — İki şerit materializasyon + orkestratör (Postgres RPC).
-- Tasarım: docs/vision/rosso-social-media.md §1.9 (top-20, hidden_set), §1.14-D
--   (iki şerit). Worker cron haftalık çağırır (pg_cron YOK — Railway cron mimarisi).
--
-- 1) materialize_user_top_strips(p_user_id, p_limit):
--    user_track_weights → iki şerit user_top_strips'e yazar:
--      'now'       = decayed_weight sıralı (evergreen HARİÇ) top p_limit
--      'evergreen' = final_weight sıralı (evergreen) top p_limit
--    hidden_set korunur (is_hidden=true satırlar yeniden hesapta gizli kalır).
--
-- 2) refresh_user_taste(p_user_id): ORKESTRATÖR — tüm P6 zincirini sırayla çağırır:
--    weights → behavioral → genre_vector → mainstream → identity → materialize.
--    Worker cron / ZIP-sonrası tek bu fonksiyonu çağırır.
--
-- Histerezis notu (§1.9 ~%10): v1'de tam yeniden hesap (histerezis UI/materialize
--   katmanında sıralama farkı eşiğiyle sonra eklenebilir; şimdilik deterministik
--   sıralama + hidden_set yeterli, günlük değil HAFTALIK çalıştığı için zıplama az).
-- IDOR guard: recap deseni.
-- ============================================================

CREATE OR REPLACE FUNCTION public.materialize_user_top_strips(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hidden text[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- hidden_set'i koru (yeniden hesaptan önce sakla)
  SELECT array_agg(merge_key) INTO v_hidden
  FROM user_top_strips WHERE user_id = p_user_id AND is_hidden = true;

  DELETE FROM user_top_strips WHERE user_id = p_user_id;

  -- ŞU AN şeridi (decayed, evergreen hariç)
  INSERT INTO user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight, is_hidden)
  SELECT p_user_id, 'now',
         row_number() OVER (ORDER BY w.decayed_weight DESC),
         w.merge_key, w.representative_track_id, w.title, w.artist, w.decayed_weight,
         (w.merge_key = ANY(COALESCE(v_hidden,'{}')))
  FROM user_track_weights w
  WHERE w.user_id = p_user_id AND NOT w.is_evergreen
  ORDER BY w.decayed_weight DESC
  LIMIT p_limit;

  -- DEĞİŞMEYENLER şeridi (evergreen, final_weight)
  INSERT INTO user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight, is_hidden)
  SELECT p_user_id, 'evergreen',
         row_number() OVER (ORDER BY w.final_weight DESC),
         w.merge_key, w.representative_track_id, w.title, w.artist, w.final_weight,
         (w.merge_key = ANY(COALESCE(v_hidden,'{}')))
  FROM user_track_weights w
  WHERE w.user_id = p_user_id AND w.is_evergreen
  ORDER BY w.final_weight DESC
  LIMIT p_limit;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.materialize_user_top_strips(uuid, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.materialize_user_top_strips(uuid, integer) TO authenticated, service_role;

-- ── ORKESTRATÖR: tüm taste zincirini tek çağrıda ──────────────────────────────
CREATE OR REPLACE FUNCTION public.refresh_user_taste(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  PERFORM compute_user_track_weights(p_user_id);
  PERFORM compute_user_behavioral_signals(p_user_id);
  PERFORM compute_user_genre_vector(p_user_id);
  PERFORM compute_user_mainstream(p_user_id);
  PERFORM compute_user_identity(p_user_id);
  PERFORM materialize_user_top_strips(p_user_id, 20);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.refresh_user_taste(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.refresh_user_taste(uuid) TO authenticated, service_role;
