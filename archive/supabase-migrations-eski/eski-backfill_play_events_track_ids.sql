-- ── Backfill play_events.track_id from spotify_track_uri (2026-06-22) ──────────
-- Spotify export event'lerinin %99.8'i spotify_track_uri taşır
-- (örn. spotify:track:6DXLO8...). Batch /tracks?ids= tracks tablosunu doldurduktan
-- sonra bu set-based UPDATE event'leri track'lere bağlar. /search'e gerek kalmaz.

CREATE OR REPLACE FUNCTION public.backfill_play_events_track_ids(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.play_events pe
  SET track_id = t.id
  FROM public.tracks t
  WHERE pe.user_id = p_user_id
    AND pe.track_id IS NULL
    AND pe.spotify_track_uri IS NOT NULL
    AND t.spotify_id = split_part(pe.spotify_track_uri, ':', 3);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Yalnızca worker (service_role) çağırır — anon/authenticated/PUBLIC erişemez.
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) TO service_role;
