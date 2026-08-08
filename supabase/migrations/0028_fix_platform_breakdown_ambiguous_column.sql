-- ============================================================
-- 0028_fix_platform_breakdown_ambiguous_column.sql
-- recap_platform_breakdown: "column reference play_count is ambiguous" düzeltmesi.
-- CTE içindeki SUM(play_count), fonksiyonun RETURNS TABLE çıktı parametresi
-- play_count ile karışıyordu (PL/pgSQL). Bu yüzden fonksiyon her çağrıda
-- hata veriyordu ve dashboard'da "Veri bekleniyor" hep gösteriliyordu.
-- ============================================================

CREATE OR REPLACE FUNCTION public.recap_platform_breakdown(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL
)
RETURNS TABLE (
  source      text,
  play_count  bigint,
  percentage  numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH counts AS (
    SELECT
      COALESCE(pe.source, 'unknown') AS source,
      COUNT(*)::bigint               AS play_count
    FROM play_events pe
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY 1
  ),
  total AS (SELECT SUM(counts.play_count) AS t FROM counts)
  SELECT
    c.source,
    c.play_count,
    ROUND(c.play_count * 10000.0 / NULLIF(total.t, 0)) / 100 AS percentage
  FROM counts c, total
  ORDER BY c.play_count DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.recap_platform_breakdown(uuid, timestamptz, timestamptz) TO authenticated, service_role;
