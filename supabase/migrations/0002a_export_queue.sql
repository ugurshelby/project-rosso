-- ============================================================
-- 0002a_export_queue.sql  (Faz 3 — Export Pipeline)
-- pgmq tabanlı export işleme kuyruğu + public RPC wrapper'ları.
--
-- Numara notu: Faz 5 paralel olarak 0002_platform_connections_apple_fields
-- kullandığı için bu migration 0002a olarak ayrıldı (dosya-adı çakışması yok,
-- alfasayısal sıralanır, iki migration bağımsızdır).
--
-- pgmq fonksiyonları `pgmq` şemasındadır; PostgREST varsayılan olarak yalnızca
-- `public`'i expose eder. Bu yüzden worker'ın (service role) ve TS upload route'un
-- çağıracağı işlemleri `public` şemada SECURITY DEFINER wrapper'larla sarıyoruz.
--
-- Tetikleme: Python worker pgmq'yı sürekli poll eder; cron'a gerek yok.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgmq;

-- Kuyruğu idempotent oluştur
SELECT pgmq.create('export_processing')
WHERE NOT EXISTS (
  SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'export_processing'
);

-- ─── public RPC wrapper'ları (search_path sabit — güvenlik) ───

-- Kuyruğa iş bırak → msg_id döner
CREATE OR REPLACE FUNCTION public.export_queue_send(payload JSONB)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  RETURN pgmq.send('export_processing', payload);
END;
$$;

-- Kuyruktan bir iş oku (vt saniye görünmez kal) → (msg_id, message)
CREATE OR REPLACE FUNCTION public.export_queue_read(vt INTEGER DEFAULT 300)
RETURNS TABLE (msg_id BIGINT, message JSONB)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  RETURN QUERY
  SELECT m.msg_id, m.message
  FROM pgmq.read('export_processing', vt, 1) AS m;
END;
$$;

-- İşi kalıcı sil (başarıyla bitince)
CREATE OR REPLACE FUNCTION public.export_queue_delete(message_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pgmq, public
AS $$
BEGIN
  RETURN pgmq.delete('export_processing', message_id);
END;
$$;

-- Wrapper'lar yalnızca service_role tarafından çağrılır (anon/authenticated DEĞİL)
REVOKE EXECUTE ON FUNCTION public.export_queue_send(JSONB)   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.export_queue_read(INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.export_queue_delete(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.export_queue_send(JSONB)    TO service_role;
GRANT EXECUTE ON FUNCTION public.export_queue_read(INTEGER)  TO service_role;
GRANT EXECUTE ON FUNCTION public.export_queue_delete(BIGINT) TO service_role;

-- ─── export_jobs Realtime publication (progress UI için) ───
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'export_jobs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.export_jobs;
  END IF;
END $$;
