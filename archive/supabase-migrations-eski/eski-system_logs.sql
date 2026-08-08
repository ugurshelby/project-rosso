-- Merkezi sistem log tablosu
-- ip_addr ASLA yazılmaz (CLAUDE.md kuralı)
-- RLS: kullanıcı kendi kayıtlarını görür; service_role her şeyi yazar

CREATE TABLE IF NOT EXISTS system_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  operation     TEXT NOT NULL,
  platform      TEXT,
  error_code    TEXT,
  error_message TEXT,
  severity      TEXT NOT NULL DEFAULT 'info'
                  CHECK (severity IN ('info', 'warn', 'error', 'critical')),
  related_id    TEXT,
  metadata      JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_can_read_own_logs"
  ON system_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS system_logs_user_created
  ON system_logs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS system_logs_operation
  ON system_logs (operation, created_at DESC);
