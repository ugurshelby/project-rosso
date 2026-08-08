-- ============================================================
-- 0023_export_type_mixed.sql
-- export_jobs.export_type CHECK constraint'e 'mixed' eklendi.
-- Spotify Account Data export'u streaming history'yi de içerdiğinden
-- detect_zip_type() 'mixed' döner; bu değer artık geçerli.
-- ============================================================

ALTER TABLE export_jobs
  DROP CONSTRAINT IF EXISTS export_jobs_export_type_check;

ALTER TABLE export_jobs
  ADD CONSTRAINT export_jobs_export_type_check
  CHECK (export_type IN ('streaming_history', 'account_data', 'technical_log', 'mixed', 'unknown'));
