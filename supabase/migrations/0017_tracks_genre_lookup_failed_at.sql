-- Migration 0017: tracks.genre_lookup_failed_at
-- Genre enrichment Deezer+Last.fm'den boş dönen track'leri işaretler;
-- bir sonraki cron turunda bu track'ler tekrar denenmez (boşa döngü önlenir).

ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS genre_lookup_failed_at TIMESTAMPTZ;

-- Partial index: enrichment sorgusunu hızlandırır
-- (genres IS NULL AND genre_lookup_failed_at IS NULL olan track'ler)
CREATE INDEX IF NOT EXISTS tracks_genre_pending_idx
  ON tracks (created_at)
  WHERE genres IS NULL AND genre_lookup_failed_at IS NULL;
