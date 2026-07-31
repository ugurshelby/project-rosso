-- ============================================================================
-- 0160 — `pipeline_runs.run_type` CHECK'ine `journey_pkg` eklenir
-- ============================================================================
-- Migration 0159 `journey_year_pkg` paketini ekledi; onu üreten cron
-- (`worker/app/cron/journey_pkg.py`) koşumunu `record_run` ile loglayacak.
--
-- ⚠ `run_type` CHECK kısıtlı bir liste. `journey_pkg` listede olmadan cron
-- ÇALIŞIR ama log yazarken patlar — ve bu, koşumun kendisini başarısız
-- göstermez (log ayrı bir çağrı). Yani sessiz bir kör nokta doğardı:
-- "cron çalıştı mı" sorusu cevapsız kalırdı.
--
-- CLAUDE.md §4.4: "Yeni run_type/CHECK eklediysem record_run'ı test kaydıyla
-- dene, sonra test kaydını sil." Bu migration uygulandıktan sonra öyle yapıldı.
--
-- GERİ ALINABİLİR: CHECK genişletmesi — daraltma değil. Mevcut hiçbir satırı
-- geçersiz kılmaz, veri okumaz/yazmaz/silmez.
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
    'journey_pkg'::text          -- YENİ (0160)
  ]));
