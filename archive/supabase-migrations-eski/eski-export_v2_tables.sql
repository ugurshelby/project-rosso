-- ============================================================
-- 0022_export_v2_tables.sql — FAZ EXPORT-V2
-- Account Data + Technical Log ZIP desteği için yeni tablolar.
-- Referans: docs/specs/spotify-data-spec.md §5
-- ============================================================

-- ─── export_jobs: ZIP tipi alanı ────────────────────────────────────────────
ALTER TABLE export_jobs ADD COLUMN IF NOT EXISTS export_type TEXT
  CHECK (export_type IN ('streaming_history', 'account_data', 'technical_log', 'unknown'));

-- ─── liked_songs_events ─────────────────────────────────────────────────────
-- AddedToCollection + RemovedFromCollection → kronolojik beğeni event geçmişi.
-- Net aktif liked songs = replay edildiğinde son durumu 'liked' olan kayıtlar.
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

CREATE INDEX IF NOT EXISTS idx_liked_songs_user_uri
  ON liked_songs_events (user_id, spotify_uri);

-- Aynı import'un tekrar işlenmesini önle: aynı (user_id, spotify_uri, occurred_at, event_type) çifti bir kez yazılır.
CREATE UNIQUE INDEX IF NOT EXISTS idx_liked_songs_dedup
  ON liked_songs_events (user_id, spotify_uri, occurred_at, event_type);

ALTER TABLE liked_songs_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcı kendi liked_songs_events'lerini görebilir" ON liked_songs_events;
CREATE POLICY "Kullanıcı kendi liked_songs_events'lerini görebilir"
  ON liked_songs_events FOR SELECT
  USING (auth.uid() = user_id);

-- ─── playlist_track_events ──────────────────────────────────────────────────
-- AddedToPlaylist / AddToPlaylist → şarkı ekleme event'leri (zaman + platform).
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

CREATE INDEX IF NOT EXISTS idx_playlist_track_events_playlist
  ON playlist_track_events (user_id, playlist_uri, added_at DESC);

-- Dedup: aynı (user_id, track_uri, playlist_uri, added_at) bir kez yazılır.
CREATE UNIQUE INDEX IF NOT EXISTS idx_playlist_track_events_dedup
  ON playlist_track_events (user_id, track_uri, playlist_uri, added_at);

ALTER TABLE playlist_track_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcı kendi playlist_track_events'lerini görebilir" ON playlist_track_events;
CREATE POLICY "Kullanıcı kendi playlist_track_events'lerini görebilir"
  ON playlist_track_events FOR SELECT
  USING (auth.uid() = user_id);

-- ─── car_sessions ────────────────────────────────────────────────────────────
-- CarDetectionEvent connect/disconnect çiftleri → araçta dinleme süresi.
-- Tek bir connected_at'in disconnect'i bir sonraki false event'tir.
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

-- Dedup: aynı connect event bir kez yazılır.
CREATE UNIQUE INDEX IF NOT EXISTS idx_car_sessions_dedup
  ON car_sessions (user_id, connected_at);

ALTER TABLE car_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcı kendi car_sessions'larını görebilir" ON car_sessions;
CREATE POLICY "Kullanıcı kendi car_sessions'larını görebilir"
  ON car_sessions FOR SELECT
  USING (auth.uid() = user_id);

-- ─── user_export_signals ─────────────────────────────────────────────────────
-- Wrapped2025, SoundCapsule, Inferences, DaylistGenerated, OnRepeat,
-- ShuffleSequence, HomeSectionResponse → esnek JSONB sinyal deposu.
-- Aynı signal_source için yeni import eskiyi override eder (upsert).
CREATE TABLE IF NOT EXISTS user_export_signals (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  signal_source  TEXT NOT NULL,
  -- 'wrapped_2025' | 'sound_capsule' | 'inferences' | 'daylist_aggregate'
  -- | 'on_repeat' | 'shuffle_behavior' | 'home_section_categories'
  signal_data    JSONB NOT NULL,
  imported_at    TIMESTAMPTZ DEFAULT NOW(),
  export_job_id  UUID REFERENCES export_jobs(id) ON DELETE SET NULL,
  UNIQUE (user_id, signal_source)
);

CREATE INDEX IF NOT EXISTS idx_user_export_signals_user
  ON user_export_signals (user_id, signal_source);

ALTER TABLE user_export_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcı kendi export_signals'larını görebilir" ON user_export_signals;
CREATE POLICY "Kullanıcı kendi export_signals'larını görebilir"
  ON user_export_signals FOR SELECT
  USING (auth.uid() = user_id);
