-- ============================================================
-- 0105_fix_platform_breakdown_wrong_column.sql
-- recap_platform_breakdown yanlış kolonu gruplu yordu: play_events.source
-- ('spotify_export' / 'api_realtime' — verinin TEKNİK geliş yolu, ZIP mi
-- canlı senkron mu) kullanıyordu, kullanıcıya hiçbir anlamlı bilgi vermiyordu
-- ("Spotify %99, api_realtime %1" gibi). Gerçek platform bilgisi ayrıca
-- play_events.platform kolonunda var ('spotify' / 'apple_music' / 'yt_music').
-- Efendim'in ana sayfa donut grafiğinde bunu fark etmesiyle bulundu (2026-07-17).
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
      COALESCE(pe.platform, 'unknown') AS source,
      COUNT(*)::bigint                 AS play_count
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
