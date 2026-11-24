-- Review and apply once to an existing installation before enabling this release.
-- Fresh installations already receive this function through schema.sql.
BEGIN;

CREATE OR REPLACE FUNCTION public.get_top_tracks_for_rule(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone, p_limit integer DEFAULT 50, p_skipped boolean DEFAULT false, p_min_plays integer DEFAULT NULL::integer, p_hour_from integer DEFAULT NULL::integer, p_hour_to integer DEFAULT NULL::integer, p_sort_by text DEFAULT 'plays'::text)
 RETURNS TABLE(track_id uuid, raw_track_name text, raw_artist_name text, play_count bigint, total_ms bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    pe.track_id,
    tr.title AS raw_track_name,
    (CASE WHEN array_length(tr.artists, 1) > 0 THEN tr.artists[1] ELSE NULL END) AS raw_artist_name,
    COUNT(*) AS play_count,
    COALESCE(sum(pe.ms_played), 0) AS total_ms
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.played_at >= p_from
    AND pe.played_at < p_to
    AND pe.incognito_mode = false
    AND (NOT p_skipped OR pe.skipped = true)
    AND (
      p_hour_from IS NULL OR p_hour_to IS NULL
      OR extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int
         BETWEEN p_hour_from AND p_hour_to
    )
  GROUP BY pe.track_id, tr.title, tr.artists
  HAVING (p_min_plays IS NULL OR COUNT(*) >= p_min_plays)
  ORDER BY
    CASE WHEN p_sort_by = 'duration' THEN COALESCE(sum(pe.ms_played), 0) END DESC NULLS LAST,
    CASE WHEN p_sort_by = 'duration' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort_by <> 'duration' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort_by <> 'duration' THEN COALESCE(sum(pe.ms_played), 0) END DESC NULLS LAST,
    pe.track_id ASC
  LIMIT GREATEST(p_limit, 0);
$function$
;

REVOKE EXECUTE ON FUNCTION public.get_top_tracks_for_rule(uuid, timestamptz, timestamptz, integer, boolean, integer, integer, integer, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_top_tracks_for_rule(uuid, timestamptz, timestamptz, integer, boolean, integer, integer, integer, text) TO authenticated, service_role;

COMMIT;
