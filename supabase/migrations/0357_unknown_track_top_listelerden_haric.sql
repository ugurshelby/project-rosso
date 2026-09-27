-- 0357 — "Unknown Track"/"Unknown Artist" en çok dinlenenler listelerinden hariç (2026-09-27)
--
-- Bulgu: migration 0356 (ad ile track eşleştirme) sayesinde daha önce sessizce
-- atlanan URI'siz olaylar artık play_events'e ulaşıyor — bu iyi. Ama bazı
-- gerçek ZIP kayıtlarının kendisi Spotify tarafından trackName="Unknown Track" /
-- artistName="Unknown Artist" olarak dışa aktarılıyor (silinmiş/kaldırılmış
-- parça, yerel dosya vb.). Bu placeholder, spotify_id=NULL yeni bir track
-- satırı olarak açılıyor ve "en çok dinlenen" listelerinde gerçek bir şarkıymış
-- gibi görünüyor (ör. dashboard "Most played" #1, 101 çalma).
--
-- Fix: `recap_top_tracks` ve `recap_top_artists` bu tek, tanınmış placeholder'ı
-- (spotify_id NULL + title tam olarak 'Unknown Track') hariç tutar. Diğer
-- URI'siz ama GERÇEK isimli track'lere (0356'nın asıl amacı) dokunulmaz.

CREATE OR REPLACE FUNCTION public.recap_top_tracks(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 5, p_source text DEFAULT NULL::text)
 RETURNS TABLE(track_id uuid, title text, artist_name text, play_count bigint, total_ms bigint, skip_count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    pe.track_id,
    t.title,
    t.artists[1]              AS artist_name,
    COUNT(*)::bigint          AS play_count,
    SUM(pe.ms_played)::bigint AS total_ms,
    0::bigint                 AS skip_count
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to     IS NULL OR pe.played_at <= p_to)
    AND (p_from   IS NULL OR pe.played_at >= p_from)
    AND (p_source IS NULL OR pe.source     = p_source)
    AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
  GROUP BY pe.track_id, t.title, t.artists[1]
  ORDER BY play_count DESC
  LIMIT p_limit;
END;
$function$;

CREATE OR REPLACE FUNCTION public.recap_top_artists(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 5, p_source text DEFAULT NULL::text)
 RETURNS TABLE(artist_name text, play_count bigint, total_ms bigint, image_url text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      COALESCE(t.artists[1], '(Unknown)') AS artist_name,
      COUNT(*)::bigint                    AS play_count,
      SUM(pe.ms_played)::bigint           AS total_ms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND (p_to     IS NULL OR pe.played_at <= p_to)
      AND (p_from   IS NULL OR pe.played_at >= p_from)
      AND (p_source IS NULL OR pe.source     = p_source)
      AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
    GROUP BY t.artists[1]
    ORDER BY play_count DESC
    LIMIT p_limit
  )
  SELECT
    agg.artist_name,
    agg.play_count,
    agg.total_ms,
    ar.image_url
  FROM agg
  LEFT JOIN public.artists ar ON ar.name_normalized = lower(trim(agg.artist_name));
END;
$function$;
