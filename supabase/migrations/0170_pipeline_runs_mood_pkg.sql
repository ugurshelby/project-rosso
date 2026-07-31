-- ============================================================================
-- 0170 — `pipeline_runs.run_type` CHECK'ine `mood_pkg` eklenir
-- ============================================================================
-- Migration 0169 `mood_pkg` paketini ekledi; onu üreten cron
-- (`worker/app/cron/mood_pkg.py`) koşumunu `record_run` ile loglayacak.
--
-- 0160/0162/0164/0166/0168'in dersi geçerli: `run_type` listede olmadan cron
-- ÇALIŞIR ama log yazarken patlar — ve bu koşumun kendisini başarısız
-- GÖSTERMEZ (log ayrı çağrı). Sessiz kör nokta. §4.4 gereği test kaydıyla
-- denendi, sonra silindi.
--
-- GERİ ALINABİLİR: CHECK genişletmesi — daraltma değil.
-- ============================================================================

alter table public.pipeline_runs
  drop constraint if exists pipeline_runs_run_type_check;

alter table public.pipeline_runs
  add constraint pipeline_runs_run_type_check
  check (run_type = any (array[
    'export'::text,
    'enrichment'::text,
    'spotify_recently_played'::text,
    'playlist_refresh'::text,
    'nightly_sync'::text,
    'ytmusic_liked'::text,
    'ytmusic_history'::text,
    'taste_refresh'::text,
    'recap_refresh'::text,
    'auto_playlist'::text,
    'catalog_backfill'::text,
    'migration_queue'::text,
    'match_batch'::text,
    'isrc_backfill'::text,
    'cover_backfill'::text,
    'account_purge'::text,
    'artist_image_backfill'::text,
    'journey_pkg'::text,         -- 0160
    'taste_pkg'::text,           -- 0162
    'pattern_pkg'::text,         -- 0164
    'stats_pkg'::text,           -- 0166
    'period_pkg'::text,          -- 0168
    'mood_pkg'::text             -- YENİ (0170)
  ]));
