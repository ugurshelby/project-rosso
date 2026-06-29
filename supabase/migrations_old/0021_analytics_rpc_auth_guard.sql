-- ── Migration 0021: Analytics RPC IDOR fix ──────────────────────────────────
-- Güvenlik: SECURITY DEFINER + client-supplied p_user_id = IDOR riski.
-- Her fonksiyon auth.uid() ile karşılaştırır; eşleşmezse 42501 fırlatır.
-- WHERE içinde de auth.uid() kullanılır (p_user_id değil).

-- ── 1. recap_listening_summary ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_listening_summary(
  p_user_id uuid,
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
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT
      COALESCE(SUM(ms_played), 0)::bigint                           AS total_ms,
      COUNT(DISTINCT (raw_track_name || '|||' || COALESCE(raw_artist_name, '')))::bigint AS total_tracks,
      COUNT(DISTINCT raw_artist_name)::bigint                       AS total_artists
    FROM play_events
    WHERE user_id        = auth.uid()
      AND incognito_mode = false
      AND content_type   = 'music'
      AND skipped IS DISTINCT FROM true
      AND ms_played      >= 5000
      AND (p_to   IS NULL OR played_at <= p_to)
      AND (p_from IS NULL OR played_at >= p_from);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 2. recap_hourly_pattern ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_hourly_pattern(
  p_user_id uuid,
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
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    WITH hours AS (
      SELECT generate_series(0, 23) AS hour
    ),
    counts AS (
      SELECT
        EXTRACT(HOUR FROM played_at AT TIME ZONE 'UTC')::integer AS hour,
        COUNT(*)::bigint        AS play_count,
        SUM(ms_played)::bigint  AS total_ms
      FROM play_events
      WHERE user_id        = auth.uid()
        AND incognito_mode = false
        AND content_type   = 'music'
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
  p_user_id uuid,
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
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    WITH counts AS (
      SELECT
        COALESCE(source, 'unknown') AS source,
        COUNT(*)::bigint            AS play_count
      FROM play_events
      WHERE user_id        = auth.uid()
        AND incognito_mode = false
        AND content_type   = 'music'
        AND skipped IS DISTINCT FROM true
        AND ms_played      >= 5000
        AND (p_to   IS NULL OR played_at <= p_to)
        AND (p_from IS NULL OR played_at >= p_from)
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
  p_user_id uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL,
  p_limit    integer     DEFAULT 5
)
RETURNS TABLE (
  track_id        uuid,
  raw_track_name  text,
  raw_artist_name text,
  play_count      bigint,
  total_ms        bigint,
  skip_count      bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT
      (array_agg(track_id ORDER BY played_at DESC))[1] AS track_id,
      raw_track_name,
      raw_artist_name,
      COUNT(*)::bigint                                  AS play_count,
      SUM(ms_played)::bigint                            AS total_ms,
      0::bigint                                         AS skip_count
    FROM play_events
    WHERE user_id        = auth.uid()
      AND incognito_mode = false
      AND content_type   = 'music'
      AND skipped IS DISTINCT FROM true
      AND ms_played      >= 5000
      AND (p_to   IS NULL OR played_at <= p_to)
      AND (p_from IS NULL OR played_at >= p_from)
    GROUP BY raw_track_name, raw_artist_name
    ORDER BY play_count DESC
    LIMIT p_limit;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;

-- ── 5. recap_top_artists ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_top_artists(
  p_user_id uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL,
  p_limit    integer     DEFAULT 5
)
RETURNS TABLE (
  artist_name text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT
      COALESCE(raw_artist_name, '(Unknown)') AS artist_name,
      COUNT(*)::bigint                        AS play_count,
      SUM(ms_played)::bigint                  AS total_ms
    FROM play_events
    WHERE user_id        = auth.uid()
      AND incognito_mode = false
      AND content_type   = 'music'
      AND (p_to   IS NULL OR played_at <= p_to)
      AND (p_from IS NULL OR played_at >= p_from)
    GROUP BY raw_artist_name
    ORDER BY play_count DESC
    LIMIT p_limit;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;
