-- ============================================================
-- 0002_tracks.sql
-- Normalize edilmiş global şarkı kataloğu
-- Yeni tasarım: isrc_lookup_failed_at dahil, artist_genres ayrı tablo
-- ============================================================

CREATE TABLE IF NOT EXISTS tracks (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  isrc                   TEXT UNIQUE,
  title                  TEXT NOT NULL,
  artists                TEXT[] NOT NULL,
  album                  TEXT,
  duration_ms            INTEGER,
  spotify_id             TEXT UNIQUE,
  apple_id               TEXT UNIQUE,
  yt_video_id            TEXT UNIQUE,
  genres                 TEXT[],
  release_year           INTEGER,
  isrc_lookup_failed_at  TIMESTAMPTZ,   -- backfill bir daha denemesin
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracks_title_trgm
  ON tracks USING gin(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tracks_artists_gin
  ON tracks USING gin(artists);
CREATE INDEX IF NOT EXISTS idx_tracks_spotify_id
  ON tracks (spotify_id) WHERE spotify_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_apple_id
  ON tracks (apple_id) WHERE apple_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_isrc
  ON tracks (isrc) WHERE isrc IS NOT NULL;
-- Backfill sorgusunu hızlandıran partial index
CREATE INDEX IF NOT EXISTS idx_tracks_isrc_backfill_pending
  ON tracks (created_at, id)
  WHERE isrc IS NULL AND spotify_id IS NOT NULL AND isrc_lookup_failed_at IS NULL;

DROP TRIGGER IF EXISTS tracks_updated_at ON tracks;
CREATE TRIGGER tracks_updated_at
  BEFORE UPDATE ON tracks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE tracks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Tracks herkese acik" ON tracks;
CREATE POLICY "Tracks herkese acik"
  ON tracks FOR SELECT
  TO authenticated
  USING (true);

-- Service role yazabilir (worker)
DROP POLICY IF EXISTS "Service role tracks yazabilir" ON tracks;
CREATE POLICY "Service role tracks yazabilir"
  ON tracks FOR INSERT
  TO service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role tracks guncelleyebilir" ON tracks;
CREATE POLICY "Service role tracks guncelleyebilir"
  ON tracks FOR UPDATE
  TO service_role
  USING (true);
