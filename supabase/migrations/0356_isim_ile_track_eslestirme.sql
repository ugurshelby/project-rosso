-- 0356 — URI'siz (Spotify Account Data paketinin StreamingHistory_*.json'u)
-- şarkıları ad+sanatçı ile eşleştirme/oluşturma (worker export_runner denetimi, 2026-09-27).
--
-- Bulgu: bu format hiç `spotify_track_uri` içermiyor (yalnız trackName/artistName).
-- `insert_tracks_batch` yalnız spotify_id ile çalışıyor — URI'siz olaylar hiçbir zaman
-- bir track_id'ye bağlanamıyor, play_events'e YAZILAMIYOR (0355'ten önceki turda
-- ZIP tipi tespiti düzeltildi ama bu ikinci engel görünmedi; gerçek ZIP'te ölçüldü:
-- 20.610 müzik olayı doğru ayrıştı ama sıfırı play_events'e ulaştı).
--
-- Strateji: (title, artists[1]) büyük/küçük harf duyarsız eşleşirse VAR OLAN track
-- (tercihen gerçek spotify_id'si olan) kullanılır; yoksa spotify_id=NULL yeni bir
-- track satırı açılır. Bu heuristik kesin değildir (aynı isimli farklı sanatçı/parça
-- teorik olarak çakışabilir) ama alternatifi olan "hiç yazma"dan kesinlikle iyidir.

CREATE INDEX IF NOT EXISTS idx_tracks_lower_title ON public.tracks (lower(title));

CREATE OR REPLACE FUNCTION public.resolve_or_create_track_by_name(p_tracks jsonb)
 RETURNS TABLE(idx integer, track_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH girdi AS (
    SELECT
      (t->>'idx')::int AS idx,
      trim((t->>'title')::text) AS title,
      NULLIF(trim((t->>'artist')::text), '') AS artist
    FROM jsonb_array_elements(p_tracks) AS t
    WHERE (t->>'title') IS NOT NULL AND trim((t->>'title')::text) <> ''
  ),
  eslesen AS (
    SELECT g.idx, tr.id AS track_id
    FROM girdi g
    CROSS JOIN LATERAL (
      SELECT x.id
      FROM public.tracks x
      WHERE lower(x.title) = lower(g.title)
        AND (g.artist IS NULL OR lower(x.artists[1]) = lower(g.artist))
      ORDER BY (x.spotify_id IS NOT NULL) DESC, x.created_at ASC
      LIMIT 1
    ) tr
  ),
  eslesmeyen AS (
    SELECT g.idx, g.title, g.artist
    FROM girdi g
    WHERE NOT EXISTS (SELECT 1 FROM eslesen e WHERE e.idx = g.idx)
  ),
  benzersiz_yeni AS (
    SELECT DISTINCT title, artist FROM eslesmeyen
  ),
  eklenen AS (
    INSERT INTO public.tracks (spotify_id, title, artists)
    SELECT NULL, b.title, ARRAY[COALESCE(b.artist, 'Unknown')]
    FROM benzersiz_yeni b
    RETURNING id, title, artists[1] AS artist
  )
  SELECT em.idx, ek.id
  FROM eslesmeyen em
  JOIN eklenen ek
    ON ek.title = em.title
   AND (ek.artist = em.artist OR (ek.artist = 'Unknown' AND em.artist IS NULL))
  UNION ALL
  SELECT e.idx, e.track_id FROM eslesen e;
END;
$function$;
