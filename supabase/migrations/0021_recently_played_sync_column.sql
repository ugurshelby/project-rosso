-- ============================================================
-- 0021_recently_played_sync_column.sql
-- Spotify recently-played sync cursor
-- ============================================================

ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS last_recently_played_sync_at TIMESTAMPTZ;

COMMENT ON COLUMN platform_connections.last_recently_played_sync_at IS
  'Spotify /me/player/recently-played sync cursor — after parametresi için son işlenen played_at';
