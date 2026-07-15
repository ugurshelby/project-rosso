-- ============================================================
-- 0093_pipeline_runs_match_batch_type.sql
--
-- build_match_batch (migration 0044/0079) hiçbir cron'a bağlı değildi —
-- son eşleşme partisi 2 gün önce elle üretilmişti, otomatik günlük
-- tetikleyici yoktu (2026-07-15'te bulundu, Efendim onayıyla kuruluyor).
-- Yeni cron `pipeline_runs`'a yazacak → run_type CHECK'ine eklenmeli
-- (0076'nın dersi: yoksa record_run sessizce patlar, cron "hiç çalışmamış"
-- gibi görünür ama aslında çalışıp kaydını yazamamıştır).
-- ============================================================

alter table public.pipeline_runs
  drop constraint if exists pipeline_runs_run_type_check;

alter table public.pipeline_runs
  add constraint pipeline_runs_run_type_check check (
    run_type = any (array[
      'export',
      'enrichment',
      'spotify_recently_played',
      'playlist_refresh',
      'nightly_sync',
      'ytmusic_liked',
      'ytmusic_history',
      'taste_refresh',
      'recap_refresh',
      'auto_playlist',
      'catalog_backfill',
      'migration_queue',
      'match_batch'   -- ← eşleşme partisi günlük cron'u
    ])
  );
