-- ============================================================
-- 0012_tracks_artist_ids.sql
-- Genre artık Spotify /artists/{id} ile çekilir → artist ID gerekli.
-- export_jobs.genre_pending: export bitti ama genre eksik bayrağı.
-- ============================================================

ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS spotify_artist_ids TEXT[];

ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS genre_pending BOOLEAN NOT NULL DEFAULT FALSE;

-- Genre cron sorgusu: artist ID var ama genre yok
CREATE INDEX IF NOT EXISTS idx_tracks_genre_pending
  ON tracks (created_at, id)
  WHERE genres IS NULL AND spotify_artist_ids IS NOT NULL;

-- Artist ID toplama sorgusu: spotify_id var ama artist ID yok
CREATE INDEX IF NOT EXISTS idx_tracks_artist_ids_pending
  ON tracks (created_at, id)
  WHERE spotify_artist_ids IS NULL AND spotify_id IS NOT NULL;

-- insert_tracks_batch'i spotify_artist_ids yazacak şekilde güncelle (0007'nin üzerine)
CREATE OR REPLACE FUNCTION public.insert_tracks_batch(
  p_tracks JSONB
)
RETURNS TABLE (spotify_id TEXT, track_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  INSERT INTO tracks (spotify_id, title, artists, album, duration_ms, release_year, spotify_artist_ids)
  SELECT
    (t->>'spotify_id')::TEXT,
    (t->>'title')::TEXT,
    ARRAY(SELECT jsonb_array_elements_text(t->'artists')),
    (t->>'album')::TEXT,
    (t->>'duration_ms')::INTEGER,
    (t->>'release_year')::INTEGER,
    CASE WHEN t->'spotify_artist_ids' IS NOT NULL AND jsonb_typeof(t->'spotify_artist_ids') = 'array'
         THEN ARRAY(SELECT jsonb_array_elements_text(t->'spotify_artist_ids'))
         ELSE NULL END
  FROM jsonb_array_elements(p_tracks) AS t
  WHERE (t->>'spotify_id') IS NOT NULL
  ON CONFLICT (spotify_id) DO UPDATE
    SET
      title              = EXCLUDED.title,
      artists            = EXCLUDED.artists,
      album              = COALESCE(EXCLUDED.album, tracks.album),
      duration_ms        = COALESCE(EXCLUDED.duration_ms, tracks.duration_ms),
      spotify_artist_ids = COALESCE(EXCLUDED.spotify_artist_ids, tracks.spotify_artist_ids),
      updated_at         = NOW()
  RETURNING tracks.spotify_id, tracks.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) TO service_role;
REVOKE EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) FROM PUBLIC, anon, authenticated;
