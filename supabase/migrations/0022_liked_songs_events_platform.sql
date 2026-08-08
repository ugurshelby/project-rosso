-- ============================================================
-- 0022_liked_songs_events_platform.sql
-- liked_songs_events'i platform-agnostik hale getir (play_events deseniyle
-- tutarlı) — YT Music "Beğenilen Videolar" bu tabloya yazılabilsin.
--
-- Kök neden: liked_songs_events tamamen Spotify export parser'larına özel
-- tasarlanmıştı (spotify_uri NOT NULL). YT Music video ID'leri Spotify URI
-- formatında değil (spotify:track:xxx), bu yüzden yeni bir platform-agnostik
-- external_id alanı eklenip spotify_uri nullable yapılıyor. Mevcut Spotify
-- parser'ları (account_data_parser.py, technical_log_parser.py) etkilenmez
-- — onlar hâlâ spotify_uri'yi doldurmaya devam eder, platform default
-- 'spotify' olduğu için davranışları değişmez.
-- ============================================================

ALTER TABLE liked_songs_events
  ALTER COLUMN spotify_uri DROP NOT NULL;

ALTER TABLE liked_songs_events
  ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'spotify'
    CHECK (platform IN ('spotify', 'apple_music', 'yt_music'));

ALTER TABLE liked_songs_events
  ADD COLUMN IF NOT EXISTS external_id TEXT;

-- Var olan satırlar için external_id = spotify_uri (geriye dönük tutarlılık)
UPDATE liked_songs_events SET external_id = spotify_uri WHERE external_id IS NULL;

-- En az bir kimlik alanı dolu olmalı (ikisi birden NULL olamaz)
ALTER TABLE liked_songs_events
  ADD CONSTRAINT liked_songs_events_has_identifier
    CHECK (spotify_uri IS NOT NULL OR external_id IS NOT NULL);

COMMENT ON COLUMN liked_songs_events.platform IS
  'Beğeninin geldiği platform — spotify (export/ZIP), yt_music (resmi API)';
COMMENT ON COLUMN liked_songs_events.external_id IS
  'Platform-agnostik dış kimlik (YT Music video_id, Spotify için spotify_uri ile aynı değer)';

-- YT Music/Apple Music beğenileri için ayrı dedup index — mevcut
-- idx_liked_songs_dedup (spotify_uri bazlı) sadece platform='spotify'
-- satırlarını kapsar, upsert on_conflict bu yeni index'i hedefler.
CREATE UNIQUE INDEX IF NOT EXISTS idx_liked_songs_dedup_platform
  ON liked_songs_events (user_id, platform, external_id, event_type)
  WHERE platform != 'spotify';

COMMENT ON INDEX idx_liked_songs_dedup_platform IS
  'YT Music/Apple Music beğenileri için dedup index — Spotify satırları
   mevcut idx_liked_songs_dedup (spotify_uri bazlı) tarafından kapsanır.';
