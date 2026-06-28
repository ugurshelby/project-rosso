-- ============================================================
-- 0024_metadata_queue_delayed_send.sql
-- metadata_queue_send fonksiyonuna isteğe bağlı delay_seconds
-- parametresi eklendi. Spotify kota tükenince ISRC backfill
-- mesajı hemen değil, belirtilen süre sonra işlenecek şekilde
-- kuyruğa alınır (pgmq.send 3. arg = delay_seconds).
--
-- Eski tek-parametreli imza DROP edilir; yeni imza DEFAULT 0 ile
-- geriye dönük uyumlu — mevcut çağrılar bozulmaz.
-- ============================================================

-- Eski tek-parametreli overload'u kaldır
DROP FUNCTION IF EXISTS public.metadata_queue_send(JSONB);

CREATE OR REPLACE FUNCTION public.metadata_queue_send(
    payload       JSONB DEFAULT '{}'::JSONB,
    delay_seconds INT  DEFAULT 0
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  PERFORM pgmq.send('metadata_enrichment_queue', payload, delay_seconds);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.metadata_queue_send(JSONB, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.metadata_queue_send(JSONB, INT) TO service_role;
