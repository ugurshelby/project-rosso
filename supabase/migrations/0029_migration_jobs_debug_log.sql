-- ============================================================
-- 0029_migration_jobs_debug_log.sql
-- migration/engine.ts artık her taşımada adım adım debug_log yazıyor
-- (token/resolve/playlist/track ekleme aşamaları) ama sütun eksikti —
-- her taşıma denemesinde sessiz bir DB hatası oluşuyordu.
-- ============================================================

ALTER TABLE migration_jobs
  ADD COLUMN IF NOT EXISTS debug_log JSONB DEFAULT '[]'::JSONB;
