-- ============================================================
-- 0005_export_v2_tables.sql
-- Account Data + Technical Log ZIP tabloları
-- podcast_events (play_events'ten ayrıldı)
-- ============================================================

-- ── podcast_events ───────────────────────────────────────────────────────────
-- Müzik dışı dinleme: podcast, audiobook
-- play_events'ten tamamen ayrı — analytics'i kirletmez
CREATE TABLE IF NOT EXISTS podcast_events (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  played_at           TIMESTAMPTZ NOT NULL,
  user_id             UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content_type        TEXT NOT NULL DEFAULT 'podcast'
                      CHECK (content_type IN ('podcast', 'audiobook', 'unknown')),
  episode_name        TEXT,
  episode_show_name   TEXT,
  spotify_episode_uri TEXT,
  audiobook_title     TEXT,
  audiobook_uri       TEXT,
  platform            TEXT NOT NULL DEFAULT 'spotify',
  source              TEXT NOT NULL DEFAULT 'spotify_export',
  ms_played           INTEGER NOT NULL CHECK (ms_played >= 0),
  skipped             BOOLEAN DEFAULT FALSE,
  offline             BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_podcast_events_user_time
  ON podcast_events (user_id, played_at DESC);

ALTER TABLE podcast_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi podcast_events gorebilir" ON podcast_events;
CREATE POLICY "Kullanici kendi podcast_events gorebilir"
  ON podcast_events FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role podcast_events yazabilir" ON podcast_events;
CREATE POLICY "Service role podcast_events yazabilir"
  ON podcast_events FOR INSERT TO service_role WITH CHECK (true);

-- ── liked_songs_events ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS liked_songs_events (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  spotify_uri    TEXT NOT NULL,
  event_type     TEXT NOT NULL CHECK (event_type IN ('liked', 'unliked')),
  occurred_at    TIMESTAMPTZ NOT NULL,
  import_job_id  UUID REFERENCES export_jobs(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_liked_songs_user_time
  ON liked_songs_events (user_id, occurred_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_liked_songs_dedup
  ON liked_songs_events (user_id, spotify_uri, occurred_at, event_type);

ALTER TABLE liked_songs_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi liked_songs_events gorebilir" ON liked_songs_events;
CREATE POLICY "Kullanici kendi liked_songs_events gorebilir"
  ON liked_songs_events FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role liked_songs_events yazabilir" ON liked_songs_events;
CREATE POLICY "Service role liked_songs_events yazabilir"
  ON liked_songs_events FOR INSERT TO service_role WITH CHECK (true);

-- ── playlist_track_events ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS playlist_track_events (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  track_uri      TEXT NOT NULL,
  playlist_uri   TEXT NOT NULL,
  added_at       TIMESTAMPTZ NOT NULL,
  platform       TEXT,
  import_job_id  UUID REFERENCES export_jobs(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_playlist_track_events_user
  ON playlist_track_events (user_id, added_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_playlist_track_events_dedup
  ON playlist_track_events (user_id, track_uri, playlist_uri, added_at);

ALTER TABLE playlist_track_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi playlist_track_events gorebilir" ON playlist_track_events;
CREATE POLICY "Kullanici kendi playlist_track_events gorebilir"
  ON playlist_track_events FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role playlist_track_events yazabilir" ON playlist_track_events;
CREATE POLICY "Service role playlist_track_events yazabilir"
  ON playlist_track_events FOR INSERT TO service_role WITH CHECK (true);

-- ── car_sessions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS car_sessions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  connected_at     TIMESTAMPTZ NOT NULL,
  disconnected_at  TIMESTAMPTZ,
  duration_seconds INTEGER,
  import_job_id    UUID REFERENCES export_jobs(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_car_sessions_user_time
  ON car_sessions (user_id, connected_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_car_sessions_dedup
  ON car_sessions (user_id, connected_at);

ALTER TABLE car_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi car_sessions gorebilir" ON car_sessions;
CREATE POLICY "Kullanici kendi car_sessions gorebilir"
  ON car_sessions FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role car_sessions yazabilir" ON car_sessions;
CREATE POLICY "Service role car_sessions yazabilir"
  ON car_sessions FOR INSERT TO service_role WITH CHECK (true);

-- ── user_export_signals ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_export_signals (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  signal_source  TEXT NOT NULL,
  signal_data    JSONB NOT NULL,
  imported_at    TIMESTAMPTZ DEFAULT NOW(),
  export_job_id  UUID REFERENCES export_jobs(id) ON DELETE SET NULL,
  UNIQUE (user_id, signal_source)
);

CREATE INDEX IF NOT EXISTS idx_user_export_signals_user
  ON user_export_signals (user_id, signal_source);

ALTER TABLE user_export_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi export_signals gorebilir" ON user_export_signals;
CREATE POLICY "Kullanici kendi export_signals gorebilir"
  ON user_export_signals FOR SELECT USING (auth.uid() = user_id);
