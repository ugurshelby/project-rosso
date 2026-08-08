-- ============================================================
-- 0040_recap_hourly_pattern_istanbul_tz.sql
-- Saatlik dinleme deseni UTC yerine Europe/Istanbul (UTC+3) hesaplanır.
-- Kullanıcılar Türkiye'de; UTC saat "peak"i 3 saat geriye kaydırıyordu
-- (gerçek 20:00 → yanlış 17:00, "Öğle Dinleyicisi" gibi hatalı kronotip).
-- Ankara = İstanbul saat dilimi. IDOR guard + filtreler aynen korunur.
-- ============================================================

CREATE OR REPLACE FUNCTION public.recap_hourly_pattern(
  p_user_id uuid,
  p_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_to timestamp with time zone DEFAULT NULL::timestamp with time zone
)
RETURNS TABLE(hour integer, play_count bigint, total_ms bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH hours AS (
    SELECT generate_series(0, 23) AS hour
  ),
  counts AS (
    SELECT
      EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul')::integer AS hour,
      COUNT(*)::bigint       AS play_count,
      SUM(ms_played)::bigint AS total_ms
    FROM play_events
    WHERE user_id        = p_user_id
      AND incognito_mode = false
      AND skipped IS DISTINCT FROM true
      AND ms_played      >= 5000
      AND (p_to   IS NULL OR played_at <= p_to)
      AND (p_from IS NULL OR played_at >= p_from)
    GROUP BY 1
  )
  SELECT
    h.hour,
    COALESCE(c.play_count, 0) AS play_count,
    COALESCE(c.total_ms,   0) AS total_ms
  FROM hours h
  LEFT JOIN counts c USING (hour)
  ORDER BY h.hour;
END;
$function$;
