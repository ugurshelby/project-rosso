-- ============================================================
-- 0134_history_top_artists_dedup.sql
-- 🔴 BUG (Efendim gözlemi 2026-07-26): /gecmis Sanatçılar sekmesinde "Tame Impala"
-- İKİ KEZ görünüyordu (aynı süre, aynı görsel).
--
-- Kök neden (canlı ölçüldü): history_top_artists'teki
--   LEFT JOIN artists a ON a.name = agg.artist_name
-- fan-out yapıyor — `artists` tablosunda AYNI name'e sahip 2 satır var
-- (name_normalized "tame ımpala" TR-İ vs "tame impala" düz-i; 3 sanatçıda mevcut).
-- Bir agg satırı iki artists satırıyla eşleşince ÇOĞALIYOR.
--
-- Çözüm: JOIN yerine KORELASYONLU ALT-SORGU — her isim için EN FAZLA bir görsel
-- (görseli dolu olanı tercih et). Fan-out matematiksel olarak imkansız.
-- (Kök veri temizliği — mükerrer artists satırlarını birleştirmek — ayrı iş.)
-- ============================================================

CREATE OR REPLACE FUNCTION public.history_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time'
)
RETURNS TABLE (
  artist_name text,
  image_url   text,
  play_count  bigint,
  total_ms    bigint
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
  WITH agg AS (
    SELECT
      t.artists[1]              AS artist_name,
      COUNT(*)::bigint          AS play_count,
      SUM(pe.ms_played)::bigint AS total_ms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.artists[1] IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY t.artists[1]
  )
  SELECT
    agg.artist_name,
    -- Korelasyonlu alt-sorgu: her isim için TEK görsel. Mükerrer artists
    -- satırlarında görseli dolu olanı seç (image_url NULLS LAST), fan-out yok.
    (
      SELECT a.image_url
      FROM artists a
      WHERE a.name = agg.artist_name
      ORDER BY a.image_url NULLS LAST
      LIMIT 1
    ) AS image_url,
    agg.play_count,
    agg.total_ms
  FROM agg
  ORDER BY
    CASE WHEN p_sort = 'count' THEN agg.play_count END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN agg.total_ms  END DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.history_top_artists(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
