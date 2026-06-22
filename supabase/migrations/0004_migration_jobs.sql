-- Faz 6: Migration jobs tablosu
-- Playlist'leri platformlar arası taşıma işlerini takip eder.

CREATE TABLE IF NOT EXISTS migration_jobs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source       TEXT NOT NULL CHECK (source IN ('spotify', 'apple_music', 'yt_music')),
  target       TEXT NOT NULL CHECK (target IN ('spotify', 'apple_music', 'yt_music')),
  playlist_id  UUID REFERENCES playlists(id) ON DELETE SET NULL,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'running', 'completed', 'failed', 'partial')),
  matched      INTEGER NOT NULL DEFAULT 0,
  total        INTEGER NOT NULL DEFAULT 0,
  unmatched    JSONB DEFAULT '[]'::JSONB,
  error_message TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at   TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- İndeksler
CREATE INDEX IF NOT EXISTS migration_jobs_user_id_idx ON migration_jobs(user_id);
CREATE INDEX IF NOT EXISTS migration_jobs_status_idx ON migration_jobs(status);

-- RLS
ALTER TABLE migration_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own migration jobs" ON migration_jobs;
CREATE POLICY "Users see own migration jobs"
  ON migration_jobs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own migration jobs" ON migration_jobs;
CREATE POLICY "Users insert own migration jobs"
  ON migration_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own migration jobs" ON migration_jobs;
CREATE POLICY "Users update own migration jobs"
  ON migration_jobs FOR UPDATE
  USING (auth.uid() = user_id);
