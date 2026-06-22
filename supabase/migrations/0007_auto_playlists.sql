-- Migration: auto_playlist_rules + auto_playlist_runs tables (plan §7.2)
-- RLS: users only see/modify their own rules and runs.
-- CASCADE DELETE: GDPR compliance — all data removed with user.

-- ── auto_playlist_rules ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS auto_playlist_rules (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rule_type         TEXT NOT NULL CHECK (rule_type IN (
                          'top_month', 'top_year', 'morning_routine',
                          'nostalgia', 'most_skipped', 'obsession'
                      )),
    track_count       INTEGER NOT NULL DEFAULT 50 CHECK (track_count IN (20, 50, 100)),
    target_platforms  TEXT[] NOT NULL DEFAULT '{}',
    name_format       TEXT NOT NULL DEFAULT '{month} {year} — Top {n}',
    enabled           BOOLEAN NOT NULL DEFAULT true,
    last_run_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE auto_playlist_rules ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'auto_playlist_rules' AND policyname = 'auto_playlist_rules_owner'
  ) THEN
    CREATE POLICY auto_playlist_rules_owner ON auto_playlist_rules
        FOR ALL USING (user_id = auth.uid());
  END IF;
END $$;

-- ── auto_playlist_runs ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS auto_playlist_runs (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id               UUID NOT NULL REFERENCES auto_playlist_rules(id) ON DELETE CASCADE,
    generated_playlist_id TEXT,          -- platform-specific playlist ID (may be null on failure)
    platform              TEXT NOT NULL, -- 'spotify' | 'apple_music' | 'yt_music'
    status                TEXT NOT NULL DEFAULT 'pending'
                              CHECK (status IN ('pending', 'completed', 'partial', 'failed')),
    track_count           INTEGER NOT NULL DEFAULT 0,
    error_message         TEXT,
    ran_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE auto_playlist_runs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'auto_playlist_runs' AND policyname = 'auto_playlist_runs_owner'
  ) THEN
    -- Join through rule to verify ownership
    CREATE POLICY auto_playlist_runs_owner ON auto_playlist_runs
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM auto_playlist_rules r
                WHERE r.id = auto_playlist_runs.rule_id
                  AND r.user_id = auth.uid()
            )
        );
  END IF;
END $$;

-- ── pg_cron: every 1st of month at 01:00 UTC ─────────────────────────────────
-- Requires pg_cron extension (available on Supabase).
-- Sends a pgmq message to 'auto_playlist_queue'; Python worker processes it.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    -- Create the pgmq queue if not exists
    PERFORM pgmq.create('auto_playlist_queue');

    -- Schedule monthly auto-playlist generation
    PERFORM cron.schedule(
      'rosso-monthly-auto-playlist',
      '0 1 1 * *',  -- 01:00 UTC on the 1st of every month
      $$SELECT pgmq.send('auto_playlist_queue', '{"trigger": "monthly_auto_playlist"}'::jsonb)$$
    );
  END IF;
END
$$;

-- ── Helper RPC for rule engine queries ───────────────────────────────────────
-- Used by worker/app/playlist_rules/rules.py::_fetch_top()

CREATE OR REPLACE FUNCTION get_top_tracks_for_rule(
    p_user_id   UUID,
    p_from      TIMESTAMPTZ,
    p_to        TIMESTAMPTZ,
    p_skipped   BOOLEAN DEFAULT false,
    p_min_plays INTEGER DEFAULT NULL,
    p_hour_from INTEGER DEFAULT NULL,
    p_hour_to   INTEGER DEFAULT NULL,
    p_limit     INTEGER DEFAULT 50
)
RETURNS TABLE (
    track_id         TEXT,
    raw_track_name   TEXT,
    raw_artist_name  TEXT,
    play_count       BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        pe.track_id::TEXT,
        pe.raw_track_name,
        pe.raw_artist_name,
        COUNT(*) AS play_count
    FROM public.play_events pe
    WHERE pe.user_id = p_user_id
      AND pe.incognito_mode = false
      AND pe.content_type = 'music'
      AND pe.played_at >= p_from
      AND pe.played_at <= p_to
      AND (p_skipped IS false OR pe.skipped = true)
      AND (p_min_plays IS NULL)   -- min_plays handled by HAVING below
      AND (p_hour_from IS NULL OR EXTRACT(HOUR FROM pe.played_at AT TIME ZONE 'UTC') >= p_hour_from)
      AND (p_hour_to   IS NULL OR EXTRACT(HOUR FROM pe.played_at AT TIME ZONE 'UTC') <= p_hour_to)
    GROUP BY pe.track_id, pe.raw_track_name, pe.raw_artist_name
    HAVING (p_min_plays IS NULL OR COUNT(*) >= p_min_plays)
    ORDER BY play_count DESC
    LIMIT p_limit;
$$;
