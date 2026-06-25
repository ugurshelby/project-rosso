-- Migration 0017: Pipeline monitoring
--
-- export_jobs.pipeline_step: anlık adım durumu (UI için)
-- pipeline_events: her adımın başlangıç/bitiş/süre/sayı zaman çizelgesi (debug + monitoring)

-- ── 1. export_jobs.pipeline_step kolonu ──────────────────────────────────────
ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS pipeline_step text DEFAULT 'queued';

-- Geçerli değerler:
--   queued              → ZIP yüklendi, worker bekliyor
--   parsing             → ZIP parse ediliyor, play_events yazılıyor
--   inserting_tracks    → tracks kataloğu oluşturuluyor (DB içi)
--   matching_events     → play_events.track_id bağlanıyor (DB içi)
--   completed           → temel pipeline bitti, kullanıcı istatistikleri görebilir
--   isrc_backfill       → [arka plan] Spotify API ISRC çekiliyor
--   genre_enrichment    → [arka plan] Deezer/Last.fm genre dolduruluyor
--   enrichment_done     → tüm arka plan işlemleri tamamlandı
--   failed              → hata

COMMENT ON COLUMN export_jobs.pipeline_step IS
  'Anlık pipeline adımı: queued → parsing → inserting_tracks → matching_events → completed | isrc_backfill → genre_enrichment → enrichment_done';

-- ── 2. pipeline_events tablosu ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id       uuid NOT NULL REFERENCES export_jobs(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL,
  step         text NOT NULL,         -- hangi adım (yukarıdaki değer seti)
  status       text NOT NULL,         -- 'started' | 'completed' | 'failed' | 'skipped'
  started_at   timestamptz,
  completed_at timestamptz,
  duration_ms  integer,               -- completed_at - started_at (ms)
  counts       jsonb,                 -- {"inserted": 42, "matched": 1500, ...}
  error        text,                  -- hata mesajı (status=failed ise)
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Index: job bazlı sorgulama (UI + debug)
CREATE INDEX IF NOT EXISTS idx_pipeline_events_job_id
  ON pipeline_events(job_id);

-- Index: kullanıcı bazlı sorgulama
CREATE INDEX IF NOT EXISTS idx_pipeline_events_user_id
  ON pipeline_events(user_id);

-- RLS: kullanıcı sadece kendi job'larının event'lerini görebilir
ALTER TABLE pipeline_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pipeline_events_own_jobs" ON pipeline_events
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- service_role tüm işlemleri yapabilir (worker için)
GRANT ALL ON pipeline_events TO service_role;
GRANT SELECT ON pipeline_events TO authenticated;

-- ── 3. RPC: pipeline_step_update ─────────────────────────────────────────────
-- Worker'ın hem export_jobs.pipeline_step'i güncellemesi hem pipeline_events'e
-- satır yazması için tek RPC — iki ayrı round-trip yerine bir çağrı.

CREATE OR REPLACE FUNCTION public.pipeline_step_update(
  p_job_id     uuid,
  p_user_id    uuid,
  p_step       text,
  p_status     text,           -- 'started' | 'completed' | 'failed' | 'skipped'
  p_counts     jsonb DEFAULT NULL,
  p_error      text DEFAULT NULL,
  p_started_at timestamptz DEFAULT NULL
)
RETURNS uuid   -- yeni pipeline_events satırının id'si
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id   uuid;
  v_now        timestamptz := now();
  v_duration   integer;
BEGIN
  -- Süre hesapla (completed/failed ise)
  IF p_status IN ('completed', 'failed') AND p_started_at IS NOT NULL THEN
    v_duration := EXTRACT(EPOCH FROM (v_now - p_started_at)) * 1000;
  END IF;

  -- pipeline_events'e yaz
  INSERT INTO pipeline_events (
    job_id, user_id, step, status,
    started_at, completed_at, duration_ms, counts, error
  ) VALUES (
    p_job_id, p_user_id, p_step, p_status,
    COALESCE(p_started_at, CASE WHEN p_status = 'started' THEN v_now ELSE NULL END),
    CASE WHEN p_status IN ('completed', 'failed') THEN v_now ELSE NULL END,
    v_duration,
    p_counts,
    p_error
  )
  RETURNING id INTO v_event_id;

  -- export_jobs.pipeline_step güncelle
  UPDATE export_jobs
  SET
    pipeline_step = p_step,
    updated_at    = v_now
  WHERE id = p_job_id;

  RETURN v_event_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.pipeline_step_update(uuid, uuid, text, text, jsonb, text, timestamptz)
  TO service_role;

-- ── 4. View: job_pipeline_summary ────────────────────────────────────────────
-- Her job için pipeline adımlarını tek sorguda özet olarak göster.
-- UI ve debug için kullanışlı.

CREATE OR REPLACE VIEW public.job_pipeline_summary AS
SELECT
  ej.id                               AS job_id,
  ej.user_id,
  ej.status                           AS job_status,
  ej.pipeline_step                    AS current_step,
  ej.total_events,
  ej.processed_events,
  ej.matched_events,
  ej.created_at                       AS job_created_at,
  ej.completed_at                     AS job_completed_at,
  -- Adım bazlı özet
  jsonb_agg(
    jsonb_build_object(
      'step',         pe.step,
      'status',       pe.status,
      'duration_ms',  pe.duration_ms,
      'counts',       pe.counts,
      'error',        pe.error,
      'started_at',   pe.started_at,
      'completed_at', pe.completed_at
    ) ORDER BY pe.created_at
  ) FILTER (WHERE pe.id IS NOT NULL) AS steps
FROM export_jobs ej
LEFT JOIN pipeline_events pe ON pe.job_id = ej.id
GROUP BY ej.id, ej.user_id, ej.status, ej.pipeline_step,
         ej.total_events, ej.processed_events, ej.matched_events,
         ej.created_at, ej.completed_at;

GRANT SELECT ON public.job_pipeline_summary TO authenticated, service_role;
