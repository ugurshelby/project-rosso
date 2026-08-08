-- 0138: pipeline_runs.run_type CHECK'ine 'cover_backfill' eklenir.
--
-- FAZ DİNLEME-GEÇMİŞİ Katman 0 (2026-07-27): kapak dolgu cron'u
-- (worker/app/cron/cover_backfill.py) Railway'e kuruldu ve çalıştı — canlı
-- deploy log'u {"status":"success","updated":100} verdi VE tracks.image_url'e
-- 100 kapak yazdı. AMA `record_run` sessizce patlıyordu: run_type CHECK'i
-- 'cover_backfill'i içermiyordu → INSERT constraint ihlaliyle düşüyor, hata
-- yutuluyor ("record_run başarısız — ana işi etkilemez"). Cron işini yapıyor
-- ama pipeline_runs'a izleme kaydı hiç düşmüyordu (§1.5: "success log gördüm
-- ama kayıt yok" tuzağının kaynağı buydu).
--
-- Cron kayıt kuralı (teknik-mimari-referansi §4, 0121'in de öğrettiği): yeni
-- cron eklerken run_type CHECK güncellenmezse record_run ilk çalışmada patlar.
-- outcome CHECK'i zaten 'blocked' dahil tam.

alter table public.pipeline_runs
  drop constraint pipeline_runs_run_type_check;

alter table public.pipeline_runs
  add constraint pipeline_runs_run_type_check
  check (run_type = any (array[
    'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh',
    'nightly_sync', 'ytmusic_liked', 'ytmusic_history', 'taste_refresh',
    'recap_refresh', 'auto_playlist', 'catalog_backfill', 'migration_queue',
    'match_batch', 'isrc_backfill', 'cover_backfill'
  ]));
