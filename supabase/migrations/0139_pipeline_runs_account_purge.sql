-- 0139: pipeline_runs.run_type CHECK'ine 'account_purge' eklenir.
--
-- Otomatik purge cron (worker/app/cron/account_purge.py) soft-delete süresi
-- (30 gün) dolan hesapları kalıcı siler ve her turda record_run çağırır.
-- 0138'in öğrettiği ders: yeni cron eklerken run_type CHECK güncellenmezse
-- record_run ilk çalışmada CHECK ihlaliyle SESSİZCE patlar — cron işini yapar
-- ama pipeline_runs'a izleme kaydı hiç düşmez (§1.5 "success log ama kayıt yok"
-- tuzağı). Bu migration onu baştan kapatır.
--
-- outcome CHECK'i 'empty'/'success'/'partial'/'error' zaten mevcut kümede.

alter table public.pipeline_runs
  drop constraint pipeline_runs_run_type_check;

alter table public.pipeline_runs
  add constraint pipeline_runs_run_type_check
  check (run_type = any (array[
    'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh',
    'nightly_sync', 'ytmusic_liked', 'ytmusic_history', 'taste_refresh',
    'recap_refresh', 'auto_playlist', 'catalog_backfill', 'migration_queue',
    'match_batch', 'isrc_backfill', 'cover_backfill', 'account_purge'
  ]));
