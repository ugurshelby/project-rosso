-- ============================================================
-- 0002e_metadata_queue.sql  (Faz 5 — Metadata Enrichment Queue)
-- Metadata zenginleştirme için ayrı pgmq kuyruğu + public RPC wrapper'ları.
--
-- Export kuyruğundan izole — metadata job'ları kullanıcı export'larını
-- asla bloke etmez. Worker 30s aralıkta poll eder (export: 5s).
--
-- 0002a_export_queue.sql pattern'ına uygun: plpgsql + RETURNS TABLE,
-- REVOKE PUBLIC + GRANT service_role.
-- ============================================================

-- Kuyruğu idempotent oluştur
SELECT pgmq.create('metadata_enrichment_queue')
WHERE NOT EXISTS (
  SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'metadata_enrichment_queue'
);

-- ─── public RPC wrapper'ları (search_path sabit — güvenlik) ───

-- Kuyruktan bir iş oku (vt saniye görünmez kal) → (msg_id, message)
CREATE OR REPLACE FUNCTION public.metadata_queue_read(vt INTEGER DEFAULT 120)
RETURNS TABLE (msg_id BIGINT, message JSONB)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  RETURN QUERY
  SELECT m.msg_id, m.message
  FROM pgmq.read('metadata_enrichment_queue', vt, 1) AS m;
END;
$$;

-- İşi kalıcı sil (başarıyla bitince)
CREATE OR REPLACE FUNCTION public.metadata_queue_delete(message_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  RETURN pgmq.delete('metadata_enrichment_queue', message_id);
END;
$$;

-- Wrapper'lar yalnızca service_role tarafından çağrılır (anon/authenticated DEĞİL)
REVOKE EXECUTE ON FUNCTION public.metadata_queue_read(INTEGER)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.metadata_queue_delete(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.metadata_queue_read(INTEGER)   TO service_role;
GRANT EXECUTE ON FUNCTION public.metadata_queue_delete(BIGINT)  TO service_role;
