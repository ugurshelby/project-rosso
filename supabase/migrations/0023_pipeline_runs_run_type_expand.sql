-- ============================================================
-- 0023_pipeline_runs_run_type_expand.sql
-- pipeline_runs.run_type CHECK kısıtı yalnızca 'export'/'enrichment'
-- kabul ediyordu. Platform senkron cron'ları (2026-07-02/03) bu kısıta
-- takılıp record_run RPC'sini sessizce başarısız yapıyordu (hata yutulur,
-- ana iş etkilenmez ama admin panel "Hiç çalışmadı" gösteriyordu).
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
    'ytmusic_history'
  ));
