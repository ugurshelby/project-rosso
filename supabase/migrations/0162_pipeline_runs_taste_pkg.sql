-- ============================================================================
-- 0162 — `pipeline_runs.run_type` CHECK'ine `taste_pkg` eklenir
-- ============================================================================
-- Migration 0161 `user_taste_pkg` paketini ekledi; onu üreten cron
-- (`worker/app/cron/taste_pkg.py`) koşumunu `record_run` ile loglayacak.
--
-- ⚠ NEDEN MEVCUT `taste_refresh` KULLANILMIYOR: İkisi farklı iş, farklı tazelik.
--   `taste_refresh` → HAFTALIK · `user_taste_profile` (kimlik rozetleri, şeritler)
--   `taste_pkg`     → GÜNLÜK  · `user_taste_pkg` (tür dağılımı, saat kutuları)
-- Aynı cron'a koymak `taste_refresh`'i gereksiz yere 7 kat sık koştururdu
-- (505 ms/kullanıcı boşa). Ayrı `run_type` ayrıca hangisinin kırıldığını
-- log'da ayırt edilebilir kılar.
--
-- 0160'ın dersi geçerli: `run_type` listede olmadan cron ÇALIŞIR ama log
-- yazarken patlar — ve bu koşumun kendisini başarısız GÖSTERMEZ. Sessiz kör
-- nokta. §4.4 gereği test kaydıyla denendi, sonra silindi.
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
    'taste_pkg'::text            -- YENİ (0162)
  ]));
