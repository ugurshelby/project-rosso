-- ============================================================
-- 0056 — pipeline_runs CHECK: recap_refresh + auto_playlist + 'partial'
--
-- KRİTİK BUG (2026-07-09): recap_refresh (FAZ RECAP-R2) ve auto_playlist (FAZ PLAYLIST)
-- cron'ları run_log.record_run çağırıyor, ama pipeline_runs.run_type CHECK'inde bu iki
-- değer YOKTU → cron ilk çalıştığında INSERT constraint ihlaliyle patlardı (sessiz kayıp).
-- Ayrıca recap_runner + auto_playlist 'partial' outcome dönebiliyor ama outcome CHECK'inde
-- yalnız success/blocked/empty/error vardı → 'partial' da eklendi.
--
-- Referans: docs/vision/rosso-technical.md — taste_refresh eklenirken aynı ders (0039).
-- ============================================================

ALTER TABLE public.pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_run_type_check;
ALTER TABLE public.pipeline_runs ADD CONSTRAINT pipeline_runs_run_type_check
  CHECK (run_type = ANY (ARRAY[
    'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh',
    'nightly_sync', 'ytmusic_liked', 'ytmusic_history', 'taste_refresh',
    'recap_refresh', 'auto_playlist'
  ]));

ALTER TABLE public.pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_outcome_check;
ALTER TABLE public.pipeline_runs ADD CONSTRAINT pipeline_runs_outcome_check
  CHECK (outcome = ANY (ARRAY['success', 'blocked', 'empty', 'error', 'partial']));
