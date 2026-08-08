-- ============================================================
-- 0008_analytics_rpcs.sql
-- Analytics RPC'leri — track_id JOIN ile, raw TEXT alanlar yok
-- ============================================================

-- ── 1. recap_listening_summary ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_listening_summary(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL
)
RETURNS TABLE (
  total_ms      bigint,
  total_tracks  bigint,
  total_artists bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    COALESCE(SUM(pe.ms_played), 0)::bigint        AS total_ms,
    COUNT(DISTINCT pe.track_id)::bigint            AS total_tracks,
    COUNT(DISTINCT t.artists[1])::bigint           AS total_artists
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 2. recap_hourly_pattern ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_hourly_pattern(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL
)
RETURNS TABLE (
  hour        integer,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH hours AS (
    SELECT generate_series(0, 23) AS hour
  ),
  counts AS (
    SELECT
      EXTRACT(HOUR FROM played_at AT TIME ZONE 'UTC')::integer AS hour,
      COUNT(*)::bigint       AS play_count,
      SUM(ms_played)::bigint AS total_ms
    FROM play_events
    WHERE user_id        = p_user_id
      AND incognito_mode = false
      AND skipped IS DISTINCT FROM true
      AND ms_played      >= 5000
      AND (p_to   IS NULL OR played_at <= p_to)
      AND (p_from IS NULL OR played_at >= p_from)
    GROUP BY 1
  )
  SELECT
    h.hour,
    COALESCE(c.play_count, 0) AS play_count,
    COALESCE(c.total_ms,   0) AS total_ms
  FROM hours h
  LEFT JOIN counts c USING (hour)
  ORDER BY h.hour;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_hourly_pattern(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_hourly_pattern(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 3. recap_platform_breakdown ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_platform_breakdown(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL
)
RETURNS TABLE (
  source      text,
  play_count  bigint,
  percentage  numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH counts AS (
    SELECT
      COALESCE(pe.source, 'unknown') AS source,
      COUNT(*)::bigint               AS play_count
    FROM play_events pe
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY 1
  ),
  total AS (SELECT SUM(play_count) AS t FROM counts)
  SELECT
    c.source,
    c.play_count,
    ROUND(c.play_count * 10000.0 / NULLIF(total.t, 0)) / 100 AS percentage
  FROM counts c, total
  ORDER BY c.play_count DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 4. recap_top_tracks ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_top_tracks(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL,
  p_limit    integer     DEFAULT 5
)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  play_count  bigint,
  total_ms    bigint,
  skip_count  bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    pe.track_id,
    t.title,
    t.artists[1]              AS artist_name,
    COUNT(*)::bigint          AS play_count,
    SUM(pe.ms_played)::bigint AS total_ms,
    0::bigint                 AS skip_count
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY pe.track_id, t.title, t.artists[1]
  ORDER BY play_count DESC
  LIMIT p_limit;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;

-- ── 5. recap_top_artists ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_top_artists(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL,
  p_limit    integer     DEFAULT 5
)
RETURNS TABLE (
  artist_name  text,
  play_count   bigint,
  total_ms     bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    COALESCE(t.artists[1], '(Unknown)') AS artist_name,
    COUNT(*)::bigint                    AS play_count,
    SUM(pe.ms_played)::bigint           AS total_ms
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY t.artists[1]
  ORDER BY play_count DESC
  LIMIT p_limit;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;

-- ── 6. Kullanıcı profili — sadece kendi profilini döner ──────────────────────
-- View yerine SECURITY DEFINER fonksiyon: auth.uid() kontrolü ile yalnızca
-- oturum açmış kullanıcının kendi kaydını döndürür, e-posta dahil edilmez.
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id           uuid,
  display_name text,
  avatar_url   text,
  created_at   timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    id,
    raw_user_meta_data->>'display_name' AS display_name,
    raw_user_meta_data->>'avatar_url'   AS avatar_url,
    created_at
  FROM auth.users
  WHERE id = auth.uid();
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_profile() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_my_profile() TO authenticated, service_role;
