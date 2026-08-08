-- ============================================================
-- 0076_pipeline_runs_migration_queue_type.sql
--
-- Kuyruk cron'u `pipeline_runs`'a yazacak → `run_type` CHECK'ine eklenmeli.
--
-- ⚠ 0056 DERSİ: yeni cron eklerken bu kısıtı güncellemeyi UNUTMA. Yoksa
--   `record_run` sessizce patlar ve cron "hiç çalışmamış" gibi görünür —
--   ama aslında çalışıp kaydını yazamamıştır. En kötü hata türü: iş yapılır,
--   kayıt tutulmaz, kimse fark etmez.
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
      'migration_queue'   -- ← FAZ YT-2
    ])
  );
