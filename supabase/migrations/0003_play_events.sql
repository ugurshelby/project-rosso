-- ============================================================
-- 0003_play_events.sql
-- Yalın play_events — raw TEXT alanlar YOK, track_id NOT NULL
-- Podcast/audiobook ayrı tabloya taşındı (0005)
-- ============================================================

-- export_jobs önceden gerekli (FK için), burada sadece play_events
CREATE TABLE IF NOT EXISTS export_jobs (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status              TEXT NOT NULL DEFAULT 'queued'
                      CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  export_type         TEXT CHECK (export_type IN ('streaming_history', 'account_data', 'technical_log', 'unknown')),
  file_name           TEXT,
  file_path           TEXT,
  file_size           BIGINT,
  total_events        INTEGER DEFAULT 0,
  processed_events    INTEGER DEFAULT 0,
  matched_events      INTEGER DEFAULT 0,
  skipped_events      INTEGER DEFAULT 0,
  error_count         INTEGER DEFAULT 0,
  error_message       TEXT,
  recovery_queued_at  TIMESTAMPTZ,   -- recovery idempotency guard
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  started_at          TIMESTAMPTZ,
  completed_at        TIMESTAMPTZ,
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_export_jobs_user
  ON export_jobs (user_id, created_at DESC);

ALTER TABLE export_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi joblarini gorebilir" ON export_jobs;
CREATE POLICY "Kullanici kendi joblarini gorebilir"
  ON export_jobs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi joblarini ekleyebilir" ON export_jobs;
CREATE POLICY "Kullanici kendi joblarini ekleyebilir"
  ON export_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Worker (service_role) job'ı günceller; service_role RLS bypass eder.
-- Authenticated kullanıcı kendi job'ını güncelleyemez — sadece worker günceller.
-- DELETE: kullanıcı kendi tamamlanmış/başarısız job kaydını temizleyebilir.
DROP POLICY IF EXISTS "Kullanici kendi joblarini silebilir" ON export_jobs;
CREATE POLICY "Kullanici kendi joblarini silebilir"
  ON export_jobs FOR DELETE
  USING (auth.uid() = user_id AND status IN ('completed', 'failed'));

-- ── play_events (yalın — sadece müzik) ──────────────────────────────────────
-- track_id NOT NULL: worker önce tracks'e yazar, sonra buraya FK ile yazar
-- raw_track_name / raw_artist_name / spotify_track_uri KALDIRILDI
-- Podcast/audiobook ayrı tabloda (0005)
CREATE TABLE IF NOT EXISTS play_events (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  played_at      TIMESTAMPTZ NOT NULL,
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  track_id       UUID REFERENCES tracks(id) NOT NULL,
  platform       TEXT NOT NULL DEFAULT 'spotify'
                 CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  source         TEXT NOT NULL DEFAULT 'spotify_export'
                 CHECK (source IN ('spotify_export', 'api_realtime')),
  ms_played      INTEGER NOT NULL CHECK (ms_played >= 0),
  conn_country   TEXT,
  reason_start   TEXT,
  reason_end     TEXT,
  shuffle        BOOLEAN,
  skipped        BOOLEAN DEFAULT FALSE,
  offline        BOOLEAN DEFAULT FALSE,
  incognito_mode BOOLEAN DEFAULT FALSE
);

-- Dedup: UUID bazlı → eski TEXT URI'ye göre ~10× küçük index
CREATE UNIQUE INDEX IF NOT EXISTS play_events_dedup_idx
  ON play_events (user_id, played_at, track_id);

CREATE INDEX IF NOT EXISTS idx_play_events_user_time
  ON play_events (user_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_play_events_track_time
  ON play_events (track_id, played_at DESC);

ALTER TABLE play_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi eventlerini gorebilir" ON play_events;
CREATE POLICY "Kullanici kendi eventlerini gorebilir"
  ON play_events FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role play_events yazabilir" ON play_events;
CREATE POLICY "Service role play_events yazabilir"
  ON play_events FOR INSERT
  TO service_role
  WITH CHECK (true);
