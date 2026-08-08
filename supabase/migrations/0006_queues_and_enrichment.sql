-- ============================================================
-- 0006_queues_and_enrichment.sql
-- pgmq kuyrukları + enrichment_checkpoints
-- ============================================================

-- pgmq extension
CREATE EXTENSION IF NOT EXISTS pgmq;

-- Export işleme kuyruğu
SELECT pgmq.create('export_processing');

-- ISRC/genre enrichment kuyruğu (delay_seconds destekli)
SELECT pgmq.create('metadata_enrichment_queue');

-- ── enrichment_checkpoints ───────────────────────────────────────────────────
-- ISRC/genre backfill'in global cursor'u
-- tracks tablosu user_id'siz global katalog → checkpoint da global
CREATE TABLE IF NOT EXISTS enrichment_checkpoints (
  checkpoint_type    TEXT PRIMARY KEY CHECK (checkpoint_type IN ('isrc', 'genre')),
  last_processed_id  UUID,
  last_processed_at  TIMESTAMPTZ,
  processed_count    INTEGER NOT NULL DEFAULT 0,
  total_count        INTEGER NOT NULL DEFAULT 0,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Yalnızca service_role (worker) erişir, son kullanıcıya kapalı
ALTER TABLE enrichment_checkpoints ENABLE ROW LEVEL SECURITY;

-- ── pipeline_events (monitoring) ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_events (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID REFERENCES export_jobs(id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL,
  payload     JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_events_job
  ON pipeline_events (job_id, created_at DESC);

ALTER TABLE pipeline_events ENABLE ROW LEVEL SECURITY;

-- Kullanıcı kendi job'ına ait pipeline event'leri görebilir
DROP POLICY IF EXISTS "Kullanici kendi pipeline_events gorebilir" ON pipeline_events;
CREATE POLICY "Kullanici kendi pipeline_events gorebilir"
  ON pipeline_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM export_jobs
      WHERE export_jobs.id = pipeline_events.job_id
        AND export_jobs.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Service role pipeline_events yazabilir" ON pipeline_events;
CREATE POLICY "Service role pipeline_events yazabilir"
  ON pipeline_events FOR INSERT TO service_role WITH CHECK (true);

-- ── system_logs ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS system_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  level       TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error')),
  message     TEXT NOT NULL,
  context     JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

-- Yalnızca worker (service_role) yazar; son kullanıcıya kapalı
DROP POLICY IF EXISTS "Service role system_logs yazabilir" ON system_logs;
CREATE POLICY "Service role system_logs yazabilir"
  ON system_logs FOR INSERT TO service_role WITH CHECK (true);
