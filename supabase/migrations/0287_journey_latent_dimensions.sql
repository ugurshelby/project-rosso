-- ============================================================================
-- 0287 — `journey_latent_dimensions`: Latent Data Mining Index & RPCs
-- ============================================================================
-- Supporting the 5 analytical dimensions for Journey:
--   1. Intentionality Quotient (Agency Score)
--   2. Temporal Displacement Index (Delta t)
--   3. Obsession Topology (Comets vs Pillars)
--   4. Auditory Rejection Signature (Skip Velocity)
--   5. Circadian Drift (Europe/Istanbul Daylight Arc)
-- ============================================================================

-- Chronological user play events index for rapid session clustering & sequential windowing
CREATE INDEX IF NOT EXISTS idx_play_events_user_chronological
  ON public.play_events (user_id, played_at ASC);

-- ── 1. Year Mining Events RPC ────────────────────────────────────────────────
-- Fetches lean telemetry needed to compute the 5 latent dimensions in Python
DROP FUNCTION IF EXISTS public.get_journey_mining_events(uuid, int);

CREATE OR REPLACE FUNCTION public.get_journey_mining_events(
  p_user_id uuid,
  p_year    int
)
RETURNS TABLE (
  track_id     uuid,
  played_at    timestamptz,
  ms_played    int,
  reason_start text,
  reason_end   text,
  shuffle      boolean,
  skipped      boolean,
  release_year int,
  duration_ms  int,
  title        text,
  artist       text,
  image_url    text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH guard AS (
    SELECT 1 WHERE p_user_id = auth.uid() OR auth.role() = 'service_role'
  )
  SELECT
    pe.track_id,
    pe.played_at,
    pe.ms_played,
    pe.reason_start,
    pe.reason_end,
    pe.shuffle,
    pe.skipped,
    t.release_year,
    t.duration_ms,
    t.title,
    coalesce(t.artists[1], 'Bilinmeyen sanatçı') AS artist,
    t.image_url
  FROM public.play_events pe
  JOIN public.tracks t ON t.id = pe.track_id
  JOIN guard ON true
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= make_date(p_year, 1, 1)
    AND pe.played_at <  make_date(p_year + 1, 1, 1)
  ORDER BY pe.played_at ASC;
$$;

COMMENT ON FUNCTION public.get_journey_mining_events(uuid, int) IS
  'Pulls chronological year play telemetry with track metadata for offline Python latent dimension extraction (migration 0287).';

GRANT EXECUTE ON FUNCTION public.get_journey_mining_events(uuid, int) TO authenticated, service_role;


-- ── 2. Multi-Year Track Longevity RPC (For Pillar Detection) ─────────────────
-- Computes consecutive active months and skip rate for tracks played by the user
DROP FUNCTION IF EXISTS public.get_journey_pillar_candidates(uuid);

CREATE OR REPLACE FUNCTION public.get_journey_pillar_candidates(
  p_user_id uuid
)
RETURNS TABLE (
  track_id        uuid,
  title           text,
  artist          text,
  image_url       text,
  total_plays     bigint,
  active_months   bigint,
  skip_rate       numeric,
  first_played_at timestamptz,
  last_played_at  timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH guard AS (
    SELECT 1 WHERE p_user_id = auth.uid() OR auth.role() = 'service_role'
  ),
  track_months AS (
    SELECT
      pe.track_id,
      date_trunc('month', pe.played_at) AS m,
      count(*) AS month_plays,
      count(*) FILTER (WHERE pe.skipped = true OR pe.reason_end = 'fwdbtn') AS month_skips,
      min(pe.played_at) AS min_p,
      max(pe.played_at) AS max_p
    FROM public.play_events pe
    JOIN guard ON true
    WHERE pe.user_id = p_user_id
    GROUP BY pe.track_id, date_trunc('month', pe.played_at)
  )
  SELECT
    tm.track_id,
    t.title,
    coalesce(t.artists[1], 'Bilinmeyen sanatçı') AS artist,
    t.image_url,
    sum(tm.month_plays)::bigint AS total_plays,
    count(DISTINCT tm.m)::bigint AS active_months,
    round((sum(tm.month_skips)::numeric / nullif(sum(tm.month_plays), 0)), 4) AS skip_rate,
    min(tm.min_p) AS first_played_at,
    max(tm.max_p) AS last_played_at
  FROM track_months tm
  JOIN public.tracks t ON t.id = tm.track_id
  GROUP BY tm.track_id, t.title, t.artists, t.image_url
  HAVING count(DISTINCT tm.m) >= 12 AND sum(tm.month_plays) >= 30
  ORDER BY active_months DESC, total_plays DESC
  LIMIT 50;
$$;

COMMENT ON FUNCTION public.get_journey_pillar_candidates(uuid) IS
  'Identifies long-term recurring tracks across multiple years to detect Pillars (migration 0287).';

GRANT EXECUTE ON FUNCTION public.get_journey_pillar_candidates(uuid) TO authenticated, service_role;
