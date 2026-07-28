-- ============================================================
-- 0144_artist_image_backfill_candidates_fix.sql
-- FORWARD-FIX (0143'e dokunulmadı — §1.8 append-only): 0143'teki dinlenme-skoru
-- alt-sorgusu 5.673 köprü sanatçının HEPSİ için play_events'i (253k satır) tarıyordu,
-- LIMIT'ten ÖNCE → RPC TIMEOUT (canlı ölçüldü 2026-07-28, EXPLAIN ANALYZE). Cron
-- her turda timeout alırdı. Track-sayısı proxy skoru da aynı tuzağa düştü (tüm
-- kümede ORDER BY → LIMIT'ten önce tam hesap).
--
-- ÇÖZÜM (§1.7 basit çalışan hâl): skor KALDIRILDI. `ORDER BY id` deterministik +
-- erken-duran plan (Index Scan artists_pkey, ilk N boş sanatçıyı bulunca durur).
-- Canlı ölçüm: 273ms. Cron artık güvenle turlar. "En çok dinlenen önce" önceliği
-- gerçek v2 işi (materialized skor kolonu gerektirir — timeout'suz sıralama için).
-- Öncelik olmadan da 5.673 sanatçının hepsi zamanla dolar; sıra ikincil.
-- ============================================================

CREATE OR REPLACE FUNCTION public.artist_image_backfill_candidates(p_limit integer DEFAULT 100)
RETURNS TABLE (
  id            uuid,
  name          text,
  bridge_track_spotify_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH bos AS (
    SELECT a.id, a.name
    FROM artists a
    WHERE a.image_url IS NULL OR a.image_url = ''
    ORDER BY a.id
  ),
  -- Her boş sanatçı için: adını taşıyan TEK-SANATÇILI, spotify_id'li bir track
  -- (çok-sanatçılı track yanlış eşleşir — API route.ts ile aynı kural, FAZ İ1).
  kopru AS (
    SELECT DISTINCT ON (b.id)
      b.id,
      b.name,
      t.spotify_id AS bridge_track_spotify_id
    FROM bos b
    JOIN tracks t
      ON t.artists @> ARRAY[b.name]
     AND t.spotify_id IS NOT NULL
     AND array_length(t.artists, 1) = 1
    ORDER BY b.id
  )
  SELECT kopru.id, kopru.name, kopru.bridge_track_spotify_id
  FROM kopru
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.artist_image_backfill_candidates(integer) TO service_role;
