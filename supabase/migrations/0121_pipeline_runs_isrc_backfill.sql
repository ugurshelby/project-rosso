-- 0121: pipeline_runs.run_type CHECK'ine 'isrc_backfill' eklenir.
--
-- FAZ ISRC-D (2026-07-20): Deezer-öncelikli ISRC dolgu cron'u
-- (worker/app/cron/isrc_backfill.py). Cron kayıt kuralı
-- (teknik-mimari-referansi §4): yeni cron eklerken run_type CHECK
-- güncellenmezse record_run ilk çalışmada constraint ihlaliyle patlar.
-- outcome CHECK'i zaten tam (success/blocked/empty/error/partial).

alter table public.pipeline_runs
  drop constraint pipeline_runs_run_type_check;

alter table public.pipeline_runs
  add constraint pipeline_runs_run_type_check
  check (run_type = any (array[
    'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh',
    'nightly_sync', 'ytmusic_liked', 'ytmusic_history', 'taste_refresh',
    'recap_refresh', 'auto_playlist', 'catalog_backfill', 'migration_queue',
    'match_batch', 'isrc_backfill'
  ]));
