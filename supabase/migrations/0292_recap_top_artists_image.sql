-- 0292 — Server-Side Image Join for recap_top_artists
--
-- Optimize `getTopArtists` by joining `artists.image_url` at the database level.
-- Removes the secondary fetch from the application layer.

DROP FUNCTION IF EXISTS public.recap_top_artists(uuid, timestamptz, timestamptz, integer, text);
DROP FUNCTION IF EXISTS public.recap_top_artists(uuid, timestamptz, timestamptz, integer);

CREATE OR REPLACE FUNCTION public.recap_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 5,
  p_source  text        DEFAULT NULL
)
RETURNS TABLE(artist_name text, play_count bigint, total_ms bigint, image_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      COALESCE(t.artists[1], '(Unknown)') AS artist_name,
      COUNT(*)::bigint                    AS play_count,
      SUM(pe.ms_played)::bigint           AS total_ms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND (p_to     IS NULL OR pe.played_at <= p_to)
      AND (p_from   IS NULL OR pe.played_at >= p_from)
      AND (p_source IS NULL OR pe.source     = p_source)
    GROUP BY t.artists[1]
    ORDER BY play_count DESC
    LIMIT p_limit
  )
  SELECT
    agg.artist_name,
    agg.play_count,
    agg.total_ms,
    ar.image_url
  FROM agg
  LEFT JOIN public.artists ar ON ar.name_normalized = lower(trim(agg.artist_name));
END;
$function$;

GRANT EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
