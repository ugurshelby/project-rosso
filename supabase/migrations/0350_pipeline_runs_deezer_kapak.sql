-- 0350 — pipeline_runs.run_type: 'deezer_kapak_backfill' (2026-09-24)
--
-- Yeni `deezer_cover_backfill` işi (worker, 0349) karnesini `record_run`'a yazınca
-- CHECK (run_type) reddetti; `record_run` hatayı yuttuğu için iş çalıştı ama admin
-- panelinde görünmedi (canlı çalıştırmada yakalandı). Eklemeli: mevcut değerler aynen.
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

ALTER TABLE public.pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_run_type_check;
ALTER TABLE public.pipeline_runs ADD CONSTRAINT pipeline_runs_run_type_check CHECK (run_type = ANY (ARRAY[
  'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh', 'nightly_sync',
  'ytmusic_liked', 'ytmusic_history', 'taste_refresh', 'recap_refresh', 'auto_playlist',
  'catalog_backfill', 'migration_queue', 'match_batch', 'isrc_backfill', 'cover_backfill',
  'account_purge', 'artist_image_backfill', 'journey_pkg', 'taste_pkg', 'pattern_pkg',
  'stats_pkg', 'period_pkg', 'mood_pkg', 'playlist_reco_pkg', 'log_cleanup',
  'deezer_cover_backfill'
]::text[]));
