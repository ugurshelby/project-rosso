-- ============================================================
-- Project Rosso — İlk Migration
-- 0001_initial_schema.sql (idempotent)
-- ============================================================

-- ─────────────────────────────────────────
-- Uzantılar
-- ─────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- fuzzy matching için

-- ─────────────────────────────────────────
-- Platform bağlantıları
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_connections (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  platform        TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  access_token    TEXT,
  refresh_token   TEXT,
  token_expires   TIMESTAMPTZ,
  connected_at    TIMESTAMPTZ DEFAULT NOW(),
  last_synced_at  TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT TRUE,
  export_imported      BOOLEAN DEFAULT FALSE,
  export_imported_at   TIMESTAMPTZ,
  export_covers_from   TIMESTAMPTZ,
  export_covers_until  TIMESTAMPTZ,
  UNIQUE(user_id, platform)
);

-- ─────────────────────────────────────────
-- Normalize edilmiş şarkı kataloğu
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracks (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  isrc          TEXT UNIQUE,
  title         TEXT NOT NULL,
  artists       TEXT[] NOT NULL,
  album         TEXT,
  duration_ms   INTEGER,
  spotify_id    TEXT UNIQUE,
  apple_id      TEXT UNIQUE,
  yt_video_id   TEXT UNIQUE,
  genres        TEXT[],
  release_year  INTEGER,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracks_title_trgm   ON tracks USING gin(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tracks_artists_gin  ON tracks USING gin(artists);
CREATE INDEX IF NOT EXISTS idx_tracks_spotify_id   ON tracks (spotify_id) WHERE spotify_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_apple_id     ON tracks (apple_id) WHERE apple_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_isrc         ON tracks (isrc) WHERE isrc IS NOT NULL;

-- ─────────────────────────────────────────
-- Playlist'ler
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS playlists (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  platform      TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music', 'rosso')),
  platform_id   TEXT,
  name          TEXT NOT NULL,
  description   TEXT,
  track_count   INTEGER DEFAULT 0,
  is_public     BOOLEAN DEFAULT FALSE,
  snapshot_id   TEXT,
  cover_url     TEXT,
  synced_at     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, platform, platform_id)
);

-- ─────────────────────────────────────────
-- Playlist içeriği
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id   UUID REFERENCES playlists(id) ON DELETE CASCADE NOT NULL,
  track_id      UUID REFERENCES tracks(id) ON DELETE CASCADE NOT NULL,
  position      INTEGER NOT NULL,
  added_at      TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (playlist_id, track_id),
  UNIQUE (playlist_id, position)
);

-- ─────────────────────────────────────────
-- Play Events
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS play_events (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  played_at     TIMESTAMPTZ NOT NULL,
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  track_id      UUID REFERENCES tracks(id),
  content_type  TEXT NOT NULL DEFAULT 'music'
                CHECK (content_type IN ('music', 'podcast', 'audiobook', 'unknown')),
  raw_track_name    TEXT,
  raw_artist_name   TEXT,
  spotify_track_uri TEXT,
  episode_name        TEXT,
  episode_show_name   TEXT,
  spotify_episode_uri TEXT,
  audiobook_title TEXT,
  audiobook_uri   TEXT,
  platform  TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  source    TEXT NOT NULL CHECK (source IN ('spotify_export', 'api_realtime')),
  ms_played INTEGER NOT NULL CHECK (ms_played >= 0),
  conn_country    TEXT,
  reason_start    TEXT,
  reason_end      TEXT,
  shuffle         BOOLEAN,
  skipped         BOOLEAN DEFAULT FALSE,
  offline         BOOLEAN DEFAULT FALSE,
  incognito_mode  BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_play_events_user_time
  ON play_events (user_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_play_events_user_platform_time
  ON play_events (user_id, platform, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_play_events_track_time
  ON play_events (track_id, played_at DESC)
  WHERE track_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_play_events_music
  ON play_events (user_id, played_at DESC)
  WHERE content_type = 'music';
CREATE INDEX IF NOT EXISTS idx_play_events_unmatched
  ON play_events (user_id, played_at DESC)
  WHERE track_id IS NULL AND content_type = 'music';

-- ─────────────────────────────────────────
-- Export işleme durumu
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS export_jobs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status      TEXT NOT NULL DEFAULT 'queued'
              CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  file_name   TEXT,
  file_path   TEXT,
  file_size   BIGINT,
  total_events      INTEGER DEFAULT 0,
  processed_events  INTEGER DEFAULT 0,
  matched_events    INTEGER DEFAULT 0,
  skipped_events    INTEGER DEFAULT 0,
  error_count       INTEGER DEFAULT 0,
  error_message TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_export_jobs_user ON export_jobs (user_id, created_at DESC);

-- ─────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS)
-- ─────────────────────────────────────────
ALTER TABLE platform_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlists            ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_tracks      ENABLE ROW LEVEL SECURITY;
ALTER TABLE play_events          ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_jobs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracks               ENABLE ROW LEVEL SECURITY;

-- platform_connections politikaları
DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını görebilir" ON platform_connections;
CREATE POLICY "Kullanıcı kendi bağlantılarını görebilir"
  ON platform_connections FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını ekleyebilir" ON platform_connections;
CREATE POLICY "Kullanıcı kendi bağlantılarını ekleyebilir"
  ON platform_connections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını güncelleyebilir" ON platform_connections;
CREATE POLICY "Kullanıcı kendi bağlantılarını güncelleyebilir"
  ON platform_connections FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını silebilir" ON platform_connections;
CREATE POLICY "Kullanıcı kendi bağlantılarını silebilir"
  ON platform_connections FOR DELETE
  USING (auth.uid() = user_id);

-- playlists politikaları
DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini görebilir" ON playlists;
CREATE POLICY "Kullanıcı kendi playlist'lerini görebilir"
  ON playlists FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini ekleyebilir" ON playlists;
CREATE POLICY "Kullanıcı kendi playlist'lerini ekleyebilir"
  ON playlists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini güncelleyebilir" ON playlists;
CREATE POLICY "Kullanıcı kendi playlist'lerini güncelleyebilir"
  ON playlists FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini silebilir" ON playlists;
CREATE POLICY "Kullanıcı kendi playlist'lerini silebilir"
  ON playlists FOR DELETE
  USING (auth.uid() = user_id);

-- playlist_tracks politikaları (playlist sahipliği üzerinden)
DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini görebilir" ON playlist_tracks;
CREATE POLICY "Kullanıcı kendi playlist track'lerini görebilir"
  ON playlist_tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini ekleyebilir" ON playlist_tracks;
CREATE POLICY "Kullanıcı kendi playlist track'lerini ekleyebilir"
  ON playlist_tracks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini güncelleyebilir" ON playlist_tracks;
CREATE POLICY "Kullanıcı kendi playlist track'lerini güncelleyebilir"
  ON playlist_tracks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini silebilir" ON playlist_tracks;
CREATE POLICY "Kullanıcı kendi playlist track'lerini silebilir"
  ON playlist_tracks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

-- play_events politikaları
DROP POLICY IF EXISTS "Kullanıcı kendi eventlerini görebilir" ON play_events;
CREATE POLICY "Kullanıcı kendi eventlerini görebilir"
  ON play_events FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi eventlerini ekleyebilir" ON play_events;
CREATE POLICY "Kullanıcı kendi eventlerini ekleyebilir"
  ON play_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- export_jobs politikaları
DROP POLICY IF EXISTS "Kullanıcı kendi job'larını görebilir" ON export_jobs;
CREATE POLICY "Kullanıcı kendi job'larını görebilir"
  ON export_jobs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcı kendi job'larını ekleyebilir" ON export_jobs;
CREATE POLICY "Kullanıcı kendi job'larını ekleyebilir"
  ON export_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- tracks: herkes okuyabilir
DROP POLICY IF EXISTS "Tracks herkese açık" ON tracks;
CREATE POLICY "Tracks herkese açık"
  ON tracks FOR SELECT
  TO authenticated
  USING (true);

-- ─────────────────────────────────────────
-- Kullanıcı profili view
-- ─────────────────────────────────────────
CREATE OR REPLACE VIEW user_profiles
WITH (security_invoker = true) AS
SELECT
  id,
  email,
  raw_user_meta_data->>'display_name' AS display_name,
  raw_user_meta_data->>'avatar_url'   AS avatar_url,
  created_at
FROM auth.users;

-- ─────────────────────────────────────────
-- Updated_at otomatik güncelleme
-- ─────────────────────────────────────────
-- search_path sabitlenir — güvenlik (function_search_path_mutable advisor)
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tracks_updated_at ON tracks;
CREATE TRIGGER tracks_updated_at
  BEFORE UPDATE ON tracks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS playlists_updated_at ON playlists;
CREATE TRIGGER playlists_updated_at
  BEFORE UPDATE ON playlists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────
-- Storage bucket — Spotify ZIP dosyaları
-- ─────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'spotify-exports',
  'spotify-exports',
  FALSE,
  524288000,
  ARRAY['application/zip', 'application/x-zip-compressed']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Kullanıcı kendi export'unu yükleyebilir" ON storage.objects;
CREATE POLICY "Kullanıcı kendi export'unu yükleyebilir"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Kullanıcı kendi export'unu görebilir" ON storage.objects;
CREATE POLICY "Kullanıcı kendi export'unu görebilir"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Kullanıcı kendi export'unu silebilir" ON storage.objects;
CREATE POLICY "Kullanıcı kendi export'unu silebilir"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'spotify-exports'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
