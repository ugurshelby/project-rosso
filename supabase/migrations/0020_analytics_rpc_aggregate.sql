-- ── Migration 0020: Analytics aggregate RPC'leri ──────────────────────────────
-- Sorun: Supabase anon key ile .range() max 1000 satır döndürür (PostgREST limiti).
-- engine.ts'deki pagination while(true) döngüsü data.length=1000 < PAGE_SIZE=10000
-- koşuluna girince ilk sayfada duruyordu → tüm zamanlar için ~36 saat görünüyordu (4579 yerine).
--
-- Çözüm: Hesaplama DB tarafına taşınır, tek satır sonuç döner → limit sorunu yok.
-- Tüm RPC'ler SECURITY DEFINER + anon EXECUTE revoke (authenticated + service_role çağırır).

-- ── 1. recap_listening_summary ────────────────────────────────────────────────
-- getTotalListeningTime yerine kullanılır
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
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(SUM(ms_played), 0)::bigint                           AS total_ms,
    COUNT(DISTINCT (raw_track_name || '|||' || COALESCE(raw_artist_name, '')))::bigint AS total_tracks,
    COUNT(DISTINCT raw_artist_name)::bigint                       AS total_artists
  FROM play_events
  WHERE user_id        = p_user_id
    AND incognito_mode = false
    AND content_type   = 'music'
    AND skipped IS DISTINCT FROM true
    AND ms_played      >= 5000
    AND (p_to   IS NULL OR played_at <= p_to)
    AND (p_from IS NULL OR played_at >= p_from);
$$;

REVOKE EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 2. recap_hourly_pattern ───────────────────────────────────────────────────
-- getHourlyPattern yerine kullanılır — 24 satır döner (her saat için 1)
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
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH hours AS (
    SELECT generate_series(0, 23) AS hour
  ),
  counts AS (
    SELECT
      EXTRACT(HOUR FROM played_at AT TIME ZONE 'UTC')::integer AS hour,
      COUNT(*)::bigint        AS play_count,
      SUM(ms_played)::bigint  AS total_ms
    FROM play_events
    WHERE user_id        = p_user_id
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
$$;

REVOKE EXECUTE ON FUNCTION public.recap_hourly_pattern(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_hourly_pattern(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 3. recap_platform_breakdown ───────────────────────────────────────────────
-- getPlatformBreakdown yerine kullanılır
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
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH counts AS (
    SELECT
      COALESCE(source, 'unknown') AS source,
      COUNT(*)::bigint            AS play_count
    FROM play_events
    WHERE user_id        = p_user_id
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
$$;

REVOKE EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) TO authenticated, service_role;

-- ── 4. recap_top_tracks ───────────────────────────────────────────────────────
-- getTopTracks yerine kullanılır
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
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    MAX(track_id)                             AS track_id,
    raw_track_name,
    raw_artist_name,
    COUNT(*)::bigint                          AS play_count,
    SUM(ms_played)::bigint                    AS total_ms,
    0::bigint                                 AS skip_count
  FROM play_events
  WHERE user_id        = p_user_id
    AND incognito_mode = false
    AND content_type   = 'music'
    AND skipped IS DISTINCT FROM true
    AND ms_played      >= 5000
    AND (p_to   IS NULL OR played_at <= p_to)
    AND (p_from IS NULL OR played_at >= p_from)
  GROUP BY raw_track_name, raw_artist_name
  ORDER BY play_count DESC
  LIMIT p_limit;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;

-- ── 5. recap_top_artists ──────────────────────────────────────────────────────
-- getTopArtists yerine kullanılır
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
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(raw_artist_name, '(Unknown)') AS artist_name,
    COUNT(*)::bigint                        AS play_count,
    SUM(ms_played)::bigint                  AS total_ms
  FROM play_events
  WHERE user_id        = p_user_id
    AND incognito_mode = false
    AND content_type   = 'music'
    AND (p_to   IS NULL OR played_at <= p_to)
    AND (p_from IS NULL OR played_at >= p_from)
  GROUP BY raw_artist_name
  ORDER BY play_count DESC
  LIMIT p_limit;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer) TO authenticated, service_role;
