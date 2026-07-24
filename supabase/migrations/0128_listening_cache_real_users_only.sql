-- ============================================================
-- 0128_listening_cache_real_users_only.sql
-- Efendim (2026-07-24): Test profilleri (is_test) birer "eşleşme girdisi",
-- gerçek kullanıcı değil. Onlara performans cache'i / recap üretmek gereksiz.
-- Cache YALNIZ gerçek kullanıcılar için tutulur.
--
-- Not: is_test ayrımı auth.users.raw_user_meta_data->>'is_test' (bkz. admin D2).
-- ============================================================

-- ── 1. Yardımcı: kullanıcı gerçek mi? (test değil) ──────────────────────────
CREATE OR REPLACE FUNCTION public.is_real_user(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT COALESCE((raw_user_meta_data->>'is_test')::boolean, false) = false
  FROM auth.users
  WHERE id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.is_real_user(uuid) TO authenticated, service_role;

-- ── 2. Mevcut test profillerinin cache satırlarını temizle ──────────────────
DELETE FROM public.user_listening_summary_cache c
WHERE NOT public.is_real_user(c.user_id);

-- ── 3. Tazeleme RPC'sine guard ekle: test profili için cache YAZMA ──────────
CREATE OR REPLACE FUNCTION public.refresh_listening_summary_cache(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Test profilleri gerçek kullanıcı değil → cache tutulmaz (Efendim 2026-07-24).
  IF NOT public.is_real_user(p_user_id) THEN
    RETURN;
  END IF;

  INSERT INTO public.user_listening_summary_cache
    (user_id, total_ms, total_tracks, total_artists, refreshed_at)
  SELECT
    p_user_id,
    COALESCE(SUM(pe.ms_played), 0)::bigint,
    COUNT(DISTINCT pe.track_id)::bigint,
    COUNT(DISTINCT t.artists[1])::bigint,
    now()
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
  ON CONFLICT (user_id) DO UPDATE SET
    total_ms      = EXCLUDED.total_ms,
    total_tracks  = EXCLUDED.total_tracks,
    total_artists = EXCLUDED.total_artists,
    refreshed_at  = EXCLUDED.refreshed_at;
END;
$$;

GRANT EXECUTE ON FUNCTION public.refresh_listening_summary_cache(uuid)
  TO authenticated, service_role;

-- Not: recap_listening_summary cache-miss'te refresh çağırıyor; artık test
-- profili için refresh no-op olacağı için cache boş kalır ve canlı yola düşer
-- (test profili zaten ~219 play_event, canlı sorgu ucuz). Doğru davranış.
