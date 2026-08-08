-- ============================================================
-- 0055 — get_top_tracks_for_rule RPC (FAZ PLAYLIST)
--
-- Envanter (2026-07-09): worker/app/playlist_rules/rules.py bu RPC'yi çağırıyor
-- ama RPC HİÇ YAZILMAMIŞ → otomatik playlist sistemi baştan beri çalışmamış.
-- Bu RPC hem otomatik cron (top_month/top_year) hem manuel playlist üretiminin
-- temel taşı: bir tarih aralığında kullanıcının en çok dinlediği N şarkı.
--
-- Sıralama: play_count DESC (kaç kez çalındı = "en çok dinlenen"), sonra total_ms DESC.
-- incognito event'ler HARİÇ. IDOR guard: p_user_id = auth.uid() veya service_role.
--
-- rules.py sözleşmesi: {track_id, raw_track_name, raw_artist_name, play_count} döner
-- (yeni şema tracks.title/artists'ten map edilir; rules.py alan adları korunur).
--
-- Ayrıca: auto_playlist_rules.name_format default'u "Mayıs - 2026" formatına çekildi.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_top_tracks_for_rule(
  p_user_id   uuid,
  p_from      timestamptz,
  p_to        timestamptz,
  p_limit     int  DEFAULT 50,
  p_skipped   boolean DEFAULT false,
  p_min_plays int  DEFAULT NULL,
  p_hour_from int  DEFAULT NULL,
  p_hour_to   int  DEFAULT NULL
)
RETURNS TABLE (
  track_id        uuid,
  raw_track_name  text,
  raw_artist_name text,
  play_count      bigint,
  total_ms        bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    pe.track_id,
    tr.title AS raw_track_name,
    (CASE WHEN array_length(tr.artists, 1) > 0 THEN tr.artists[1] ELSE NULL END) AS raw_artist_name,
    COUNT(*) AS play_count,
    COALESCE(sum(pe.ms_played), 0) AS total_ms
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.played_at >= p_from
    AND pe.played_at <= p_to
    AND pe.incognito_mode = false
    AND (NOT p_skipped OR pe.skipped = true)
    AND (
      p_hour_from IS NULL OR p_hour_to IS NULL
      OR extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int
         BETWEEN p_hour_from AND p_hour_to
    )
  GROUP BY pe.track_id, tr.title, tr.artists
  HAVING (p_min_plays IS NULL OR COUNT(*) >= p_min_plays)
  ORDER BY COUNT(*) DESC, COALESCE(sum(pe.ms_played), 0) DESC
  LIMIT GREATEST(p_limit, 0);
$$;

GRANT EXECUTE ON FUNCTION public.get_top_tracks_for_rule(uuid, timestamptz, timestamptz, int, boolean, int, int, int)
  TO authenticated, service_role;

-- name_format default: "Mayıs - 2026" (aylık). Yıllık kurallar cron'da "2025" üretir.
ALTER TABLE public.auto_playlist_rules
  ALTER COLUMN name_format SET DEFAULT '{month} - {year}';
