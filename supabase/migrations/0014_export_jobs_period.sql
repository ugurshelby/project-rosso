-- ============================================================
-- 0014_export_jobs_period.sql
-- export_jobs'a dönem (period) metadata'sı geri eklendi.
-- Frontend export geçmişi UI'ı bu tarihleri rozet olarak gösterir.
-- Worker export_runner her job'da min/max played_at'ten doldurur.
-- ============================================================

ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS period_start TIMESTAMPTZ;

ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS period_end TIMESTAMPTZ;

-- pipeline_step: token-status route'u hâlâ okuyor (geriye dönük uyumluluk)
ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS pipeline_step TEXT;
