-- ═══════════════════════════════════════════════════════════
-- Görev 4.1 — Analytics Views: Daily Stats MV + Artist Genres Cache
-- ═══════════════════════════════════════════════════════════

-- 1. daily_listening_stats materialized view
-- Aggregates per user/day/content_type; excludes incognito events.
-- Used by analytics engine for fast recap queries.
CREATE MATERIALIZED VIEW IF NOT EXISTS daily_listening_stats AS
SELECT
  pe.user_id,
  DATE(pe.played_at) AS play_date,
  pe.content_type,
  COUNT(*)            AS play_count,
  SUM(pe.ms_played)   AS total_ms,
  COUNT(CASE WHEN pe.skipped = true THEN 1 END) AS skip_count
FROM play_events pe
WHERE pe.incognito_mode = false
GROUP BY pe.user_id, DATE(pe.played_at), pe.content_type;

-- Index for fast per-user date-range queries
CREATE UNIQUE INDEX IF NOT EXISTS daily_listening_stats_user_date_type
  ON daily_listening_stats (user_id, play_date, content_type);

CREATE INDEX IF NOT EXISTS daily_listening_stats_user_date
  ON daily_listening_stats (user_id, play_date DESC);

-- 2. artist_genres cache table
-- Genre data is attached to artists, not tracks (Spotify doesn't return track-level genres).
-- Worker writes here; analytics engine reads. No RLS needed (global read, service_role write).
CREATE TABLE IF NOT EXISTS artist_genres (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_name     TEXT NOT NULL,
  spotify_artist_id TEXT,
  genres          TEXT[] NOT NULL DEFAULT '{}',
  fetched_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT artist_genres_name_unique UNIQUE (artist_name)
);

CREATE INDEX IF NOT EXISTS artist_genres_spotify_id
  ON artist_genres (spotify_artist_id)
  WHERE spotify_artist_id IS NOT NULL;

-- No RLS: this is a global read cache written only by service_role worker.
-- Anon/authenticated users can read; only service_role can write (enforced at app layer).
ALTER TABLE artist_genres ENABLE ROW LEVEL SECURITY;

CREATE POLICY "artist_genres_read_all"
  ON artist_genres FOR SELECT
  USING (true);

-- 3. pg_cron: daily refresh of materialized view at 03:00 UTC
-- Runs CONCURRENTLY so live queries are not blocked during refresh.
-- pg_cron must be enabled; if not, this is a no-op warning (migration still succeeds).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    PERFORM cron.schedule(
      'daily-stats-mv-refresh',
      '0 3 * * *',
      'REFRESH MATERIALIZED VIEW CONCURRENTLY daily_listening_stats'
    );
  END IF;
END;
$$;
