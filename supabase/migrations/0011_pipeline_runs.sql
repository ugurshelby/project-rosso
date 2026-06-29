-- ============================================================
-- 0011_pipeline_runs.sql
-- Her cron çalıştırması = 1 satır. Detaylı tespit DB'de, Railway stdout kısa.
-- ============================================================

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_type    TEXT NOT NULL CHECK (run_type IN ('export', 'enrichment')),
  job_id      UUID REFERENCES export_jobs(id) ON DELETE SET NULL,
  outcome     TEXT NOT NULL CHECK (outcome IN ('success', 'blocked', 'empty', 'error')),
  stats       JSONB,
  error       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_runs_type_time
  ON pipeline_runs (run_type, created_at DESC);

-- FK covering index (job_id JOIN'leri için)
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_job
  ON pipeline_runs (job_id) WHERE job_id IS NOT NULL;

ALTER TABLE pipeline_runs ENABLE ROW LEVEL SECURITY;
-- Politika yok → yalnızca service_role.

CREATE OR REPLACE FUNCTION public.record_run(
  p_run_type TEXT,
  p_job_id   UUID,
  p_outcome  TEXT,
  p_stats    JSONB,
  p_error    TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO pipeline_runs (run_type, job_id, outcome, stats, error)
  VALUES (p_run_type, p_job_id, p_outcome, p_stats, p_error)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_run(TEXT, UUID, TEXT, JSONB, TEXT) TO service_role;
REVOKE EXECUTE ON FUNCTION public.record_run(TEXT, UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
