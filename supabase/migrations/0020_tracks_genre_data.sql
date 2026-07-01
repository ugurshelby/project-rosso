-- ============================================================
-- 0020_tracks_genre_data.sql
-- Track bazlı genre DNA: ağırlıklı slot verisi (3 slot) + kaynak etiketi.
-- genres[] geriye dönük uyumluluk için korunur (genre_data.slots ile senkron).
-- ============================================================

ALTER TABLE tracks
  -- genre_normalize.select_slots çıktısı:
  --   { slots:[...], weights:[...], raw_scores:{...}, sources:{...} }
  ADD COLUMN IF NOT EXISTS genre_data   JSONB,
  -- örn. 'multi_source', 'artist_profile', 'db_tracks', 'lookup_failed'
  ADD COLUMN IF NOT EXISTS genre_source TEXT;
