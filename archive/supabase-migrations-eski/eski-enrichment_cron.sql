-- Görev 3.8: Metadata enrichment altyapısı — UYGULANDIM (2026-06-17, SQL editor)
-- pg_cron kurulu değil; metadata kuyruğu (0002e) poll-based tetikleme kullanır.
-- tracks.genres TEXT[] zaten mevcut (0001_initial_schema).

-- Export tamamlandığında metadata enrichment işi kuyruğa bırakmak için RPC
CREATE OR REPLACE FUNCTION public.metadata_queue_send(payload JSONB DEFAULT '{}'::JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  PERFORM pgmq.send('metadata_enrichment_queue', payload);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.metadata_queue_send FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.metadata_queue_send TO service_role;
