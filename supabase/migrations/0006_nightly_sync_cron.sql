-- Faz 6: Gece sync pg_cron job'u
-- Her gece 02:00 UTC'de nightly sync kuyruğuna iş bırakır.
-- Python worker pgmq'yu dinler ve işi alır.

-- pgmq extension ve sync kuyruğu (daha önce 0002a'da oluşturulmuş olabilir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pgmq'
  ) THEN
    CREATE EXTENSION IF NOT EXISTS pgmq;
  END IF;
END$$;

-- Nightly sync için ayrı kuyruk
SELECT pgmq.create('nightly_sync_queue') WHERE NOT EXISTS (
  SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'nightly_sync_queue'
);

-- pg_cron kuruluysa gece 02:00 UTC'de kuyruğa mesaj gönder
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    -- Mevcut job varsa kaldır (idempotent)
    PERFORM cron.unschedule('rosso_nightly_sync')
    WHERE EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'rosso_nightly_sync'
    );

    PERFORM cron.schedule(
      'rosso_nightly_sync',
      '0 2 * * *',  -- her gece 02:00 UTC
      $$SELECT pgmq.send('nightly_sync_queue', '{"job": "nightly_sync", "triggered_by": "pg_cron"}'::jsonb)$$
    );
  END IF;
END$$;
