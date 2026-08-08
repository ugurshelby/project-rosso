-- ============================================================
-- 0019_artists_genre_profile.sql
-- Sanatçı bazlı genre DNA profili (5 slot, ağırlıklı).
-- Track enrichment'ta boş slot doldurma ve artist-level fallback için
-- 30 gün TTL'li cache olarak kullanılır.
-- ============================================================

CREATE TABLE IF NOT EXISTS artists (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                   TEXT NOT NULL,
  name_normalized        TEXT NOT NULL,   -- lowercase/trim; eşleştirme anahtarı
  -- genre DNA (genre_normalize.select_slots çıktısı):
  --   { slots:[...], weights:[...], raw_scores:{...}, sources:{...} }
  genre_data             JSONB,
  genres                 TEXT[],          -- geriye dönük uyumluluk: slots'un düz hali
  genre_source           TEXT,            -- örn. 'multi_source', 'lookup_failed'
  genre_lookup_failed_at TIMESTAMPTZ,     -- 4 kaynak da boş → kalıcı, retry yok
  refreshed_at           TIMESTAMPTZ,     -- profil en son ne zaman inşa edildi (TTL)
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Sanatçı adı üzerinden tekil eşleştirme (normalize edilmiş anahtar).
CREATE UNIQUE INDEX IF NOT EXISTS idx_artists_name_normalized
  ON artists (name_normalized);

-- Cache tazeliği / TTL sorgusunu hızlandırır (30 gün eskiyen profiller).
CREATE INDEX IF NOT EXISTS idx_artists_refreshed_at
  ON artists (refreshed_at)
  WHERE refreshed_at IS NOT NULL;

DROP TRIGGER IF EXISTS artists_updated_at ON artists;
CREATE TRIGGER artists_updated_at
  BEFORE UPDATE ON artists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE artists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Artists herkese acik" ON artists;
CREATE POLICY "Artists herkese acik"
  ON artists FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Service role artists yazabilir" ON artists;
CREATE POLICY "Service role artists yazabilir"
  ON artists FOR INSERT
  TO service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role artists guncelleyebilir" ON artists;
CREATE POLICY "Service role artists guncelleyebilir"
  ON artists FOR UPDATE
  TO service_role
  USING (true);
