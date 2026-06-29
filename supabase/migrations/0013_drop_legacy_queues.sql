-- ============================================================
-- 0013_drop_legacy_queues.sql
-- pgmq kuyrukları kaldırıldı (cron + DB-state'e geçildi).
-- pipeline_events + enrichment_checkpoints → artık kullanılmıyor.
-- system_logs KORUNUR (frontend lib/observability/logger.ts hâlâ yazıyor).
-- ============================================================

-- Queue RPC wrapper'ları (yeni DB'de yoktu; ihtiyaten idempotent DROP)
DROP FUNCTION IF EXISTS public.export_queue_read(INTEGER);
DROP FUNCTION IF EXISTS public.export_queue_delete(BIGINT);
DROP FUNCTION IF EXISTS public.export_queue_send(JSONB);
DROP FUNCTION IF EXISTS public.metadata_queue_read(INTEGER);
DROP FUNCTION IF EXISTS public.metadata_queue_delete(BIGINT);
DROP FUNCTION IF EXISTS public.metadata_queue_send(JSONB, INTEGER);

-- pgmq kuyrukları
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'drop_queue' AND pronamespace = 'pgmq'::regnamespace) THEN
    PERFORM pgmq.drop_queue('export_processing');
    PERFORM pgmq.drop_queue('metadata_enrichment_queue');
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgmq kuyruk drop atlandı: %', SQLERRM;
END $$;

-- enrichment_checkpoints: cursor yerine genres IS NULL filtresi kullanılıyor
DROP TABLE IF EXISTS enrichment_checkpoints;

-- pipeline_events: pipeline_runs ile birleşti
DROP TABLE IF EXISTS pipeline_events;
