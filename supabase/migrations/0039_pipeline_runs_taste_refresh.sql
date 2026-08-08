-- ============================================================
-- 0039_pipeline_runs_taste_refresh.sql
-- FAZ P6.7 — taste_refresh cron'u pipeline_runs.run_type CHECK'ine eklendi.
-- Aksi halde record_run('taste_refresh') CHECK'e takılıp sessizce başarısız olur
-- (0023'ün düzelttiği hatanın aynısı — admin panel "hiç çalışmadı" gösterir).
-- ============================================================

ALTER TABLE pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_run_type_check;

ALTER TABLE pipeline_runs ADD CONSTRAINT pipeline_runs_run_type_check
  CHECK (run_type IN (
    'export',
    'enrichment',
    'spotify_recently_played',
    'playlist_refresh',
    'nightly_sync',
    'ytmusic_liked',
    'ytmusic_history',
    'taste_refresh'
  ));
