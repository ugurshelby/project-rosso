-- ── Security advisor fixes — oturum 21 (2026-06-26) ──────────────────────────
-- get_advisors çıktısındaki tüm CRITICAL/WARN sorunları kapatılır:
--
--   1. job_pipeline_summary view  → SECURITY DEFINER kaldırılır (security_invoker=true)
--   2. pipeline_step_update       → anon/authenticated EXECUTE revoke (worker=service_role)
--   3. insert_tracks_from_play_events → anon/authenticated EXECUTE revoke
--   4. match_play_events_to_tracks    → anon/authenticated EXECUTE revoke
--   5. rls_auto_enable            → PUBLIC EXECUTE revoke
--   6. daily_listening_stats MV   → anon SELECT revoke
--
-- NOT: export_queue_send(authenticated) kasıtlıdır — kullanıcı kendi export'unu başlatır.
-- NOT: cleanup_old_export_jobs anon uyarısı → revoke eklendi (cron service_role ile çalışır).
-- NOT: get_top_tracks_for_rule authenticated uyarısı → RLS+user_id kontrolü mevcut, kasıtlı.
-- NOT: pg_trgm public schema → FAZ G.2 fuzzy search için bilinçli borç.

-- ── 1. job_pipeline_summary: SECURITY DEFINER → SECURITY INVOKER ──────────────
-- Postgres 15+ WITH (security_invoker=true) ile view RLS'yi view sahibi yerine
-- sorguyu çalıştıran kullanıcının rolleriyle değerlendirir.
-- export_jobs ve pipeline_events tablolarında RLS mevcut olduğundan
-- authenticated kullanıcılar yalnızca kendi satırlarını görebilir.

CREATE OR REPLACE VIEW public.job_pipeline_summary
  WITH (security_invoker = true)
AS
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

-- ── 2. pipeline_step_update: anon + authenticated + PUBLIC EXECUTE revoke ──────
-- Bu RPC yalnızca worker tarafından service_role ile çağrılır.
-- Postgres varsayılan PUBLIC grant'ini de kaldırıyoruz.
REVOKE EXECUTE ON FUNCTION public.pipeline_step_update(
  uuid, uuid, text, text, jsonb, text, timestamptz
) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.pipeline_step_update(
  uuid, uuid, text, text, jsonb, text, timestamptz
) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pipeline_step_update(
  uuid, uuid, text, text, jsonb, text, timestamptz
) FROM authenticated;

-- ── 3. insert_tracks_from_play_events: EXECUTE revoke ─────────────────────────
REVOKE EXECUTE ON FUNCTION public.insert_tracks_from_play_events(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.insert_tracks_from_play_events(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.insert_tracks_from_play_events(uuid) FROM authenticated;

-- ── 4. match_play_events_to_tracks: EXECUTE revoke ────────────────────────────
REVOKE EXECUTE ON FUNCTION public.match_play_events_to_tracks(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.match_play_events_to_tracks(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.match_play_events_to_tracks(uuid) FROM authenticated;

-- ── 5. cleanup_old_export_jobs: anon EXECUTE revoke ───────────────────────────
-- Cron job service_role ile çalışır; anon erişimi anlamsız ve tehlikeli.
REVOKE EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_export_jobs(integer) FROM authenticated;

-- ── 6. rls_auto_enable: PUBLIC EXECUTE revoke ─────────────────────────────────
-- Bu fonksiyon kullanıcı tarafından doğrudan çağrılmamalı.
-- Önceki migration'larda anon/authenticated revoke edildi ama PUBLIC kalmıştı.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;

-- ── 7. daily_listening_stats: anon SELECT revoke ─────────────────────────────
-- MV verisi user_id kolonu içeriyor; anon rolü erişmemeli.
-- authenticated kalır (RLS zaten user_id filtreliyor, bkz. 0003_analytics_views.sql).
REVOKE SELECT ON public.daily_listening_stats FROM anon;
