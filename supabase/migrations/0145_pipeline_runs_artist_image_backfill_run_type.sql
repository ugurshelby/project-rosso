-- ============================================================
-- 0145_pipeline_runs_artist_image_backfill_run_type.sql
-- pipeline_runs.run_type CHECK'ine 'artist_image_backfill' eklenir.
--
-- NEDEN (§1.8 / 0138 dersi): yeni artist_image_backfill cron'u record_run ile
-- pipeline_runs'a yazar. CHECK bu run_type'ı içermezse INSERT reddedilir ve
-- run_log hatayı YUTAR (logger.warning + devam) → cron "çalışıyor" görünür ama
-- hiçbir çalışma kaydı düşmez. Canlı ölçümle (pg_constraint) doğrulandı: mevcut
-- CHECK'te cover_backfill VAR, artist_image_backfill YOK.
--
-- Bu bir CHECK GENİŞLETME (izin verilen değer kümesini büyütür) — mevcut satırları
-- etkilemez, veri kaybı yok, idempotent (DROP IF EXISTS + yeniden ekle).
-- ============================================================

ALTER TABLE public.pipeline_runs
  DROP CONSTRAINT IF EXISTS pipeline_runs_run_type_check;

ALTER TABLE public.pipeline_runs
  ADD CONSTRAINT pipeline_runs_run_type_check CHECK (
    run_type = ANY (ARRAY[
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
      'artist_image_backfill'::text
    ])
  );
