-- Faz 6: Sync kuralları ve sync geçmişi

CREATE TABLE IF NOT EXISTS sync_rules (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  playlist_id       UUID NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  target_platforms  TEXT[] NOT NULL DEFAULT '{}',
  -- source_wins: source değişince hedef güncellenir (Apple'da desteklenmez)
  -- union: her iki taraftaki değişiklikler birleştirilir
  -- manual: değişiklikler bildirilir, otomatik uygulanmaz
  conflict_policy   TEXT NOT NULL DEFAULT 'source_wins'
                    CHECK (conflict_policy IN ('source_wins', 'union', 'manual')),
  enabled           BOOLEAN NOT NULL DEFAULT true,
  last_synced_at    TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, playlist_id)
);

CREATE INDEX IF NOT EXISTS sync_rules_user_id_idx ON sync_rules(user_id);
CREATE INDEX IF NOT EXISTS sync_rules_enabled_idx ON sync_rules(enabled) WHERE enabled = true;

ALTER TABLE sync_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own sync rules" ON sync_rules;
CREATE POLICY "Users see own sync rules"
  ON sync_rules FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own sync rules" ON sync_rules;
CREATE POLICY "Users insert own sync rules"
  ON sync_rules FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own sync rules" ON sync_rules;
CREATE POLICY "Users update own sync rules"
  ON sync_rules FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own sync rules" ON sync_rules;
CREATE POLICY "Users delete own sync rules"
  ON sync_rules FOR DELETE
  USING (auth.uid() = user_id);

-- Sync geçmişi — her gece sync çalışmasının logu
CREATE TABLE IF NOT EXISTS sync_runs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id           UUID NOT NULL REFERENCES sync_rules(id) ON DELETE CASCADE,
  status            TEXT NOT NULL DEFAULT 'running'
                    CHECK (status IN ('running', 'completed', 'partial', 'failed')),
  added             INTEGER NOT NULL DEFAULT 0,
  removed           INTEGER NOT NULL DEFAULT 0,
  -- Apple'da silme yapılamaz; kaldırılması gereken track'ler buraya yazılır.
  skipped_removals  INTEGER NOT NULL DEFAULT 0,
  errors            INTEGER NOT NULL DEFAULT 0,
  ran_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sync_runs_rule_id_idx ON sync_runs(rule_id);
CREATE INDEX IF NOT EXISTS sync_runs_ran_at_idx ON sync_runs(ran_at DESC);

ALTER TABLE sync_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own sync runs" ON sync_runs;
CREATE POLICY "Users see own sync runs"
  ON sync_runs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sync_rules sr
      WHERE sr.id = sync_runs.rule_id
        AND sr.user_id = auth.uid()
    )
  );
