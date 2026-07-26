-- ============================================================
-- 0135_cover_backfill_priority.sql
-- Kapak dolgusu ÖNCELİK HİYERARŞİSİ (Efendim 2026-07-26): "Rosso'da göremeyeceği
-- görselleri çekmeye gerek yok — playlist'teki + en çok dinlenen şarkılar öncelikli."
--
-- Kota değerli (§1.6). Bu RPC kapak çekilecek track'leri ÖNCELİK sırasıyla döndürür:
--   1. Kullanıcı playlist'lerinde olanlar (Rosso'da doğrudan görünür) — en yüksek
--   2. Çok dinlenenler (play_events sayısı yüksek — Geçmiş/Recap/Taste'te görünür)
--   3. Az dinlenenler (belki hiç görünmez) — en son
-- Yalnız image_url NULL + spotify_id dolu track'ler. service_role çağırır (worker).
-- ============================================================

CREATE OR REPLACE FUNCTION public.cover_backfill_candidates(p_limit integer DEFAULT 100)
RETURNS TABLE (
  id         uuid,
  spotify_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Yalnız worker (service_role) — kullanıcıya açık değil.
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH aday AS (
    SELECT t.id, t.spotify_id
    FROM tracks t
    WHERE t.image_url IS NULL
      AND t.spotify_id IS NOT NULL
  ),
  -- Playlist'te mi? (herhangi bir kullanıcının playlist'inde geçen track = görünür)
  pl AS (
    SELECT DISTINCT playlist_id, track_id FROM playlist_tracks
  ),
  skor AS (
    SELECT
      a.id,
      a.spotify_id,
      -- Öncelik 0 = playlist'te (en yüksek), 1 = değil.
      CASE WHEN EXISTS (SELECT 1 FROM pl WHERE pl.track_id = a.id) THEN 0 ELSE 1 END AS pl_oncelik,
      -- Dinlenme sayısı (çok dinlenen önce). play_events yoksa 0.
      COALESCE((SELECT COUNT(*) FROM play_events pe WHERE pe.track_id = a.id), 0) AS dinlenme
    FROM aday a
  )
  SELECT skor.id, skor.spotify_id
  FROM skor
  ORDER BY skor.pl_oncelik ASC, skor.dinlenme DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.cover_backfill_candidates(integer) TO service_role;
