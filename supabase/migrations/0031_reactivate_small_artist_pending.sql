-- ============================================================
-- 0031_reactivate_small_artist_pending.sql
-- Olay-tabanlı yeniden tetikleme (2026-07-05, Efendim kararı):
-- Az-track'li sanatçıların 'pending' (genre_pending_reason='artist_too_small')
-- track'leri, sanatçının track sayısı 5'e ulaşınca yeniden işlenebilir olmalı.
-- Bu RPC tek bir SQL ile: artık ≥5 track'i olan sanatçıların pending işaretini
-- temizler → sonraki genre cron turunda o track'ler normal işlenir.
--
-- Enrichment cron başında çağrılır (ucuz, idempotent, sonsuz retry yaratmaz —
-- yalnızca eşiği YENİ geçen sanatçıların pending'ini bir kez temizler).
-- ============================================================

CREATE OR REPLACE FUNCTION public.reactivate_small_artist_pending()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cleared integer;
BEGIN
  WITH artist_counts AS (
    -- Pending track'i olan sanatçıların GÜNCEL toplam track sayısı
    SELECT artists[1] AS artist, COUNT(*) AS total_tracks
    FROM tracks
    WHERE artists IS NOT NULL AND array_length(artists, 1) > 0
    GROUP BY artists[1]
  ),
  eligible AS (
    SELECT artist FROM artist_counts WHERE total_tracks >= 5
  )
  UPDATE tracks
  SET genre_pending_reason = NULL
  WHERE genre_pending_reason = 'artist_too_small'
    AND artists[1] IN (SELECT artist FROM eligible);

  GET DIAGNOSTICS cleared = ROW_COUNT;
  RETURN cleared;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reactivate_small_artist_pending() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.reactivate_small_artist_pending() TO service_role;
