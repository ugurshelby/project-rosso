-- ============================================================
-- 0032_taste_model_tables.sql
-- FAZ P6 — Taste Modeli DB şeması (2026-07-05).
-- Tasarım otoritesi: docs/vision/rosso-social-media.md MODÜL 1 (§1.1–1.14).
-- Tüm kararlar kod öncesi kuru testle kesinleşti (Efendim'in 8.67 yıl verisi).
--
-- 4 tablo:
--   user_track_weights   → şarkı ağırlığı (decay + evergreen), iki şerit girdisi
--   user_genre_vectors   → tür vektörü (jsonb; pgvector'e geçiş P8/eşleşmede)
--   user_taste_profile   → entropi, mainstream, exploration, davranışsal skalerler,
--                          identity kelimeleri, olgunluk yüzdesi
--   user_top_strips       → materialize iki şerit (top_now decay + top_evergreen)
--
-- RLS deseni: user_id = auth.uid() (mevcut user_preferences deseniyle birebir).
-- Not: pgvector extension ŞU AN KURULMUYOR — vektör jsonb olarak saklanır; HNSW
-- index'i eşleşme motoru (FAZ P8) devreye alınırken eklenir (o zaman ayrı migration).
-- ============================================================

-- ── user_track_weights ───────────────────────────────────────────────────────
-- Her (kullanıcı, birleşik-şarkı) için hesaplanan ağırlık. Birleşik-şarkı =
-- mükerrer track'ler (aynı title+artist, farklı spotify_id, ISRC boş) tek satırda
-- toplanır → decay/evergreen doğru hesaplanır (bkz. 1110 mükerrer grup bulgusu).
CREATE TABLE IF NOT EXISTS user_track_weights (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Birleştirme anahtarı: normalize edilmiş title + birincil sanatçı (ISRC yoksa).
  merge_key        TEXT NOT NULL,
  -- Temsili track (gösterim için — kapak/başlık); birleşik grubun bir üyesi.
  representative_track_id UUID REFERENCES tracks(id) ON DELETE SET NULL,
  title            TEXT,
  artist           TEXT,
  play_count       INTEGER NOT NULL DEFAULT 0,
  -- Ham completion toplamı (decay'siz) — evergreen 2× için taban.
  raw_weight       NUMERIC NOT NULL DEFAULT 0,
  -- Decay'li ağırlık (0.5^(ay/3)) — "Şu An" şeridi sıralaması.
  decayed_weight   NUMERIC NOT NULL DEFAULT 0,
  is_evergreen     BOOLEAN NOT NULL DEFAULT false,
  -- Nihai ağırlık: evergreen ise raw_weight*2, değilse decayed_weight.
  final_weight     NUMERIC NOT NULL DEFAULT 0,
  first_played_at  TIMESTAMPTZ,
  last_played_at   TIMESTAMPTZ,
  computed_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, merge_key)
);

CREATE INDEX IF NOT EXISTS user_track_weights_user_idx ON user_track_weights(user_id);
CREATE INDEX IF NOT EXISTS user_track_weights_now_idx
  ON user_track_weights(user_id, decayed_weight DESC);
CREATE INDEX IF NOT EXISTS user_track_weights_evergreen_idx
  ON user_track_weights(user_id, final_weight DESC) WHERE is_evergreen = true;

ALTER TABLE user_track_weights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_track_weights_owner ON user_track_weights;
CREATE POLICY user_track_weights_owner ON user_track_weights
  FOR ALL USING (user_id = auth.uid());

-- ── user_genre_vectors ───────────────────────────────────────────────────────
-- Alt-tür → ağırlık haritası (L2-normalize, dinleme-oranlı). jsonb: {"trap":0.4,...}.
-- pgvector'e geçiş eşleşme motorunda (P8). entropy burada tekrarlanmaz (profilde).
CREATE TABLE IF NOT EXISTS user_genre_vectors (
  user_id      UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- {alt_tür: ağırlık} — L2-normalize edilmiş.
  vector       JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Baskın alt-tür (gösterim kolaylığı).
  dominant_genre TEXT,
  -- Kaç birleşik-şarkı türe katkı verdi (olgunluk teşhisi).
  contributing_tracks INTEGER NOT NULL DEFAULT 0,
  computed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_genre_vectors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_genre_vectors_owner ON user_genre_vectors;
CREATE POLICY user_genre_vectors_owner ON user_genre_vectors
  FOR ALL USING (user_id = auth.uid());

DROP TRIGGER IF EXISTS user_genre_vectors_updated_at ON user_genre_vectors;
CREATE TRIGGER user_genre_vectors_updated_at
  BEFORE UPDATE ON user_genre_vectors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── user_taste_profile ───────────────────────────────────────────────────────
-- Skalerler + identity + katman/olgunluk durumu. Kullanıcı başına tek satır.
CREATE TABLE IF NOT EXISTS user_taste_profile (
  user_id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Davranışsal skalerler (§1.13, play_events'ten aggregate — ham log yok).
  intentionality    NUMERIC,   -- clickrow ÷ toplam
  impatience        NUMERIC,   -- fwdbtn ÷ toplam
  shuffle_reliance  NUMERIC,   -- shuffle ÷ toplam
  completion_loyalty NUMERIC,  -- trackdone ÷ toplam
  peak_hour         INTEGER,   -- gün ritmi zirvesi (yerel saat)
  is_night_owl      BOOLEAN,   -- gece kuşu mu (deterministik eşik)
  country_diversity INTEGER,   -- distinct conn_country
  exploration_rate  NUMERIC,   -- benzersiz ÷ toplam
  entropy           NUMERIC,   -- H = -Σ P·log₂P (tür vektöründen)
  -- Mainstream-ness (L3 varsa Wrapped gerçek, yoksa Spotify API fallback).
  mainstream_ness   NUMERIC,
  mainstream_source TEXT CHECK (mainstream_source IN ('l3_wrapped','api_fallback')),
  -- Identity (deterministik sınıflandırma + opsiyonel LLM cila).
  identity_words    TEXT[] NOT NULL DEFAULT '{}',
  identity_blurb    TEXT,
  -- Katman/olgunluk (§1.13-14): L1/L2/L3 hangileri var + L2 ağırlıklı kapsama %.
  has_l2            BOOLEAN NOT NULL DEFAULT false,
  has_l3            BOOLEAN NOT NULL DEFAULT false,
  genre_coverage_pct NUMERIC NOT NULL DEFAULT 0,  -- ağırlıklı kapsama (%90 = hazır)
  is_mature         BOOLEAN NOT NULL DEFAULT false, -- coverage >= %90
  computed_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_taste_profile ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_taste_profile_owner ON user_taste_profile;
CREATE POLICY user_taste_profile_owner ON user_taste_profile
  FOR ALL USING (user_id = auth.uid());

DROP TRIGGER IF EXISTS user_taste_profile_updated_at ON user_taste_profile;
CREATE TRIGGER user_taste_profile_updated_at
  BEFORE UPDATE ON user_taste_profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── user_top_strips ──────────────────────────────────────────────────────────
-- Materialize iki şerit (§1.9, §1.14-D): haftalık cron + histerezis. Her satır
-- bir şeridin bir sırasını temsil eder (strip='now' | 'evergreen').
CREATE TABLE IF NOT EXISTS user_top_strips (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  strip         TEXT NOT NULL CHECK (strip IN ('now','evergreen')),
  rank          INTEGER NOT NULL,
  merge_key     TEXT NOT NULL,
  track_id      UUID REFERENCES tracks(id) ON DELETE SET NULL,
  title         TEXT,
  artist        TEXT,
  weight        NUMERIC NOT NULL DEFAULT 0,
  is_hidden     BOOLEAN NOT NULL DEFAULT false,  -- hidden_set (§1.9)
  computed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, strip, rank)
);

CREATE INDEX IF NOT EXISTS user_top_strips_user_strip_idx
  ON user_top_strips(user_id, strip, rank);

ALTER TABLE user_top_strips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_top_strips_owner ON user_top_strips;
CREATE POLICY user_top_strips_owner ON user_top_strips
  FOR ALL USING (user_id = auth.uid());
