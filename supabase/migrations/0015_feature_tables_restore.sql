-- ============================================================
-- 0015_feature_tables_restore.sql
-- DB sıfırlamasında (0001-0009) yeniden oluşturulmayan özellik tabloları geri
-- eklendi. Frontend + worker bu tablolara bağımlı:
--   user_preferences  → settings gizlilik tercihleri
--   sync_rules/runs   → playlist senkronizasyon kuralları
--   auto_playlist_*   → otomatik playlist üretimi (automations sayfası)
--   migration_jobs    → platformlar arası playlist taşıma
--   platform_connections apple kolonları → Apple Music (ertelenmiş ama tip uyumu)
-- Kaynak: supabase/migrations_old/ (faithful kopya, pgmq/pg_cron kısımları hariç —
-- artık cron-tabanlı worker kullanılıyor).
-- ============================================================

-- ── user_preferences ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  include_incognito  BOOLEAN NOT NULL DEFAULT false,
  collaborative_sync BOOLEAN NOT NULL DEFAULT false,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_preferences_owner ON user_preferences;
CREATE POLICY user_preferences_owner ON user_preferences
  FOR ALL USING (user_id = auth.uid());

DROP TRIGGER IF EXISTS user_preferences_updated_at ON user_preferences;
CREATE TRIGGER user_preferences_updated_at
  BEFORE UPDATE ON user_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── sync_rules + sync_runs ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sync_rules (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  playlist_id      UUID NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  target_platforms TEXT[] NOT NULL DEFAULT '{}',
  conflict_policy  TEXT NOT NULL DEFAULT 'source_wins'
                   CHECK (conflict_policy IN ('source_wins', 'union', 'manual')),
  enabled          BOOLEAN NOT NULL DEFAULT true,
  last_synced_at   TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, playlist_id)
);

CREATE INDEX IF NOT EXISTS sync_rules_user_id_idx ON sync_rules(user_id);
CREATE INDEX IF NOT EXISTS sync_rules_enabled_idx ON sync_rules(enabled) WHERE enabled = true;

ALTER TABLE sync_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users see own sync rules" ON sync_rules;
CREATE POLICY "Users see own sync rules" ON sync_rules FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own sync rules" ON sync_rules;
CREATE POLICY "Users insert own sync rules" ON sync_rules FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users update own sync rules" ON sync_rules;
CREATE POLICY "Users update own sync rules" ON sync_rules FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users delete own sync rules" ON sync_rules;
CREATE POLICY "Users delete own sync rules" ON sync_rules FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS sync_runs (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rule_id          UUID NOT NULL REFERENCES sync_rules(id) ON DELETE CASCADE,
  status           TEXT NOT NULL DEFAULT 'running'
                   CHECK (status IN ('running', 'completed', 'partial', 'failed')),
  added            INTEGER NOT NULL DEFAULT 0,
  removed          INTEGER NOT NULL DEFAULT 0,
  skipped_removals INTEGER NOT NULL DEFAULT 0,
  errors           INTEGER NOT NULL DEFAULT 0,
  ran_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sync_runs_rule_id_idx ON sync_runs(rule_id);
CREATE INDEX IF NOT EXISTS sync_runs_ran_at_idx ON sync_runs(ran_at DESC);

ALTER TABLE sync_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users see own sync runs" ON sync_runs;
CREATE POLICY "Users see own sync runs" ON sync_runs FOR SELECT USING (
  EXISTS (SELECT 1 FROM sync_rules sr WHERE sr.id = sync_runs.rule_id AND sr.user_id = auth.uid())
);

-- ── auto_playlist_rules + auto_playlist_runs ─────────────────────────────────
CREATE TABLE IF NOT EXISTS auto_playlist_rules (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_type        TEXT NOT NULL CHECK (rule_type IN (
                     'top_month', 'top_year', 'morning_routine',
                     'nostalgia', 'most_skipped', 'obsession'
                   )),
  track_count      INTEGER NOT NULL DEFAULT 50 CHECK (track_count IN (20, 50, 100)),
  target_platforms TEXT[] NOT NULL DEFAULT '{}',
  name_format      TEXT NOT NULL DEFAULT '{month} {year} — Top {n}',
  enabled          BOOLEAN NOT NULL DEFAULT true,
  last_run_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE auto_playlist_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auto_playlist_rules_owner ON auto_playlist_rules;
CREATE POLICY auto_playlist_rules_owner ON auto_playlist_rules
  FOR ALL USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS auto_playlist_runs (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rule_id               UUID NOT NULL REFERENCES auto_playlist_rules(id) ON DELETE CASCADE,
  generated_playlist_id TEXT,
  platform              TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'completed', 'partial', 'failed')),
  track_count           INTEGER NOT NULL DEFAULT 0,
  error_message         TEXT,
  ran_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE auto_playlist_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auto_playlist_runs_owner ON auto_playlist_runs;
CREATE POLICY auto_playlist_runs_owner ON auto_playlist_runs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auto_playlist_rules r
            WHERE r.id = auto_playlist_runs.rule_id AND r.user_id = auth.uid())
  );

-- ── migration_jobs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS migration_jobs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source        TEXT NOT NULL CHECK (source IN ('spotify', 'apple_music', 'yt_music')),
  target        TEXT NOT NULL CHECK (target IN ('spotify', 'apple_music', 'yt_music')),
  playlist_id   UUID REFERENCES playlists(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'running', 'completed', 'failed', 'partial')),
  matched       INTEGER NOT NULL DEFAULT 0,
  total         INTEGER NOT NULL DEFAULT 0,
  unmatched     JSONB DEFAULT '[]'::JSONB,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS migration_jobs_user_id_idx ON migration_jobs(user_id);
CREATE INDEX IF NOT EXISTS migration_jobs_status_idx ON migration_jobs(status);

ALTER TABLE migration_jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users see own migration jobs" ON migration_jobs;
CREATE POLICY "Users see own migration jobs" ON migration_jobs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own migration jobs" ON migration_jobs;
CREATE POLICY "Users insert own migration jobs" ON migration_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users update own migration jobs" ON migration_jobs;
CREATE POLICY "Users update own migration jobs" ON migration_jobs FOR UPDATE USING (auth.uid() = user_id);

-- ── platform_connections: Apple Music kolonları (ertelenmiş ama tip uyumu) ────
ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS music_user_token      TEXT,
  ADD COLUMN IF NOT EXISTS apple_reauth_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS storefront            TEXT,
  ADD COLUMN IF NOT EXISTS subscription_active   BOOLEAN;
