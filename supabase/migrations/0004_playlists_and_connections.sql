-- ============================================================
-- 0004_playlists_and_connections.sql
-- Platform bağlantıları, playlist'ler, playlist içeriği
-- ============================================================

-- ── platform_connections ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_connections (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id              UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  platform             TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music')),
  access_token         TEXT,
  refresh_token        TEXT,
  token_expires        TIMESTAMPTZ,
  connected_at         TIMESTAMPTZ DEFAULT NOW(),
  last_synced_at       TIMESTAMPTZ,
  is_active            BOOLEAN DEFAULT TRUE,
  export_imported      BOOLEAN DEFAULT FALSE,
  export_imported_at   TIMESTAMPTZ,
  export_covers_from   TIMESTAMPTZ,
  export_covers_until  TIMESTAMPTZ,
  UNIQUE(user_id, platform)
);

ALTER TABLE platform_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi baglantilarini gorebilir" ON platform_connections;
CREATE POLICY "Kullanici kendi baglantilarini gorebilir"
  ON platform_connections FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi baglantilarini ekleyebilir" ON platform_connections;
CREATE POLICY "Kullanici kendi baglantilarini ekleyebilir"
  ON platform_connections FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi baglantilarini guncelleyebilir" ON platform_connections;
CREATE POLICY "Kullanici kendi baglantilarini guncelleyebilir"
  ON platform_connections FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi baglantilarini silebilir" ON platform_connections;
CREATE POLICY "Kullanici kendi baglantilarini silebilir"
  ON platform_connections FOR DELETE USING (auth.uid() = user_id);

-- ── playlists ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS playlists (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  platform     TEXT NOT NULL CHECK (platform IN ('spotify', 'apple_music', 'yt_music', 'rosso')),
  platform_id  TEXT,
  name         TEXT NOT NULL,
  description  TEXT,
  track_count  INTEGER DEFAULT 0,
  is_public    BOOLEAN DEFAULT FALSE,
  snapshot_id  TEXT,
  cover_url    TEXT,
  synced_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, platform, platform_id)
);

DROP TRIGGER IF EXISTS playlists_updated_at ON playlists;
CREATE TRIGGER playlists_updated_at
  BEFORE UPDATE ON playlists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi playlistlerini gorebilir" ON playlists;
CREATE POLICY "Kullanici kendi playlistlerini gorebilir"
  ON playlists FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi playlistlerini ekleyebilir" ON playlists;
CREATE POLICY "Kullanici kendi playlistlerini ekleyebilir"
  ON playlists FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi playlistlerini guncelleyebilir" ON playlists;
CREATE POLICY "Kullanici kendi playlistlerini guncelleyebilir"
  ON playlists FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi playlistlerini silebilir" ON playlists;
CREATE POLICY "Kullanici kendi playlistlerini silebilir"
  ON playlists FOR DELETE USING (auth.uid() = user_id);

-- ── playlist_tracks ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id  UUID REFERENCES playlists(id) ON DELETE CASCADE NOT NULL,
  track_id     UUID REFERENCES tracks(id) ON DELETE CASCADE NOT NULL,
  position     INTEGER NOT NULL,
  added_at     TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (playlist_id, track_id),
  UNIQUE (playlist_id, position)
);

ALTER TABLE playlist_tracks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi playlist tracklerini gorebilir" ON playlist_tracks;
CREATE POLICY "Kullanici kendi playlist tracklerini gorebilir"
  ON playlist_tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kullanici kendi playlist tracklerini ekleyebilir" ON playlist_tracks;
CREATE POLICY "Kullanici kendi playlist tracklerini ekleyebilir"
  ON playlist_tracks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kullanici kendi playlist tracklerini silebilir" ON playlist_tracks;
CREATE POLICY "Kullanici kendi playlist tracklerini silebilir"
  ON playlist_tracks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_tracks.playlist_id
        AND playlists.user_id = auth.uid()
    )
  );
