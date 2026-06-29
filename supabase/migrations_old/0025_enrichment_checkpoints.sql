-- ============================================================
-- 0025_enrichment_checkpoints.sql — FAZ ENRICHMENT-REFACTOR
-- Enrichment pipeline refaktörü için DB temeli (3 değişiklik):
--   1. enrichment_checkpoints — cursor/checkpoint tablosu (ISRC + genre)
--   2. export_jobs.recovery_queued_at — recovery idempotency guard
--   3. tracks.isrc_lookup_failed_at — kalıcı ISRC başarısızlarını işaretle
--
-- Referans: docs/specs/2026-06-28-enrichment-pipeline-refactor-design.md §7
-- Tüm ifadeler IF NOT EXISTS ile idempotent (mevcut migration konvansiyonu).
-- ============================================================

-- ─── 1. enrichment_checkpoints ──────────────────────────────────────────────
-- ISRC/genre backfill'in nereye kadar ilerlediğini GLOBAL olarak saklar.
-- ÖNEMLİ: tracks tablosu paylaşımlı/global bir katalogdur (user_id YOK) — bir
-- track tüm kullanıcılar için ortaktır. Bu yüzden enrichment ilerlemesi de
-- kullanıcı bazlı değil global tutulur; anahtar yalnızca checkpoint_type.
--
-- Cursor anahtarı (last_processed_at, last_processed_id) = (tracks.created_at, tracks.id):
-- UUID sıralaması anlamsız olduğu için created_at ile stabil ilerleme sağlanır.
-- Worker restart olsa bile bu cursor'dan devam eder — hep baştan çekmez.
CREATE TABLE IF NOT EXISTS enrichment_checkpoints (
  checkpoint_type   TEXT PRIMARY KEY CHECK (checkpoint_type IN ('isrc', 'genre')),
  last_processed_id    UUID,           -- en son işlenen tracks.id (tie-break)
  last_processed_at    TIMESTAMPTZ,    -- en son işlenen tracks.created_at (stabil cursor)
  processed_count   INTEGER NOT NULL DEFAULT 0,
  total_count       INTEGER NOT NULL DEFAULT 0,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS: bu tablo yalnızca worker (service_role) tarafından yazılır/okunur.
-- Son kullanıcıya açılmaz — hiçbir SELECT/INSERT policy tanımlanmaz, RLS açık kalır.
ALTER TABLE enrichment_checkpoints ENABLE ROW LEVEL SECURITY;

-- ─── 2. export_jobs.recovery_queued_at ──────────────────────────────────────
-- Recovery mekanizması aynı job için 30 dk içinde mükerrer enrichment mesajı
-- atmasın diye idempotency damgası. NULL = hiç recovery yapılmadı.
ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS recovery_queued_at TIMESTAMPTZ;

-- ─── 3. tracks.isrc_lookup_failed_at ────────────────────────────────────────
-- Spotify'da gerçekten bulunamayan (404 / ISRC'siz) track'ler bir kez işaretlenir,
-- backfill bir daha denemez. Cursor + bu kolon birlikte "hiç baştan başlama" garantisi.
ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS isrc_lookup_failed_at TIMESTAMPTZ;

-- Backfill sorgusunu hızlandıran partial index:
-- "isrc IS NULL AND spotify_id IS NOT NULL AND isrc_lookup_failed_at IS NULL"
-- WHERE'i cursor (created_at, id) sıralı taramayla birleştirilir.
CREATE INDEX IF NOT EXISTS idx_tracks_isrc_backfill_pending
  ON tracks (created_at, id)
  WHERE isrc IS NULL AND spotify_id IS NOT NULL AND isrc_lookup_failed_at IS NULL;
