-- ============================================================
-- 0143_artist_image_backfill_candidates.sql
-- Sanatçı görseli ÖN-DOLDURMA aday RPC'si (Efendim 2026-07-28: "sanatçı görselleri
-- neden yok? görüntülemeye gerek olmadan yapamıyor muyuz?").
--
-- MEVCUT DAVRANIŞ: /api/images/artist görseli YALNIZ kullanıcı ekranda görünce
-- çekip artists.image_url'e kaydediyor ("lazy cache on view"). Sonuç: yalnız
-- görüntülenen sanatçılar dolu (canlı ölçüm 2026-07-28: %2,5). Bu RPC, aynı köprü
-- mantığını (track→spotify_id→artist) bir worker cron'un ÖNDEN çalıştırabilmesi
-- için boş sanatçıları ÖNCELİK sırasıyla + kullanılabilir bir köprü-track ile döndürür.
--
-- Köprü track seçimi API ile AYNI kural (route.ts): aranan sanatçının adını taşıyan
-- TEK-SANATÇILI bir track tercih edilir — çok-sanatçılı (feat./remix) track yanlış
-- eşleşmeye yol açar. Tek-sanatçılı yoksa aday yok (yanlış görsel yazmaktansa boş
-- kalmak doğru — FAZ İ1 dersi).
--
-- ÖNCELİK: en çok dinlenen sanatçı önce (Recap/Taste/Geçmiş'te en görünür olan).
-- Yalnız image_url NULL. service_role çağırır (worker). §1.66: search_path pinli,
-- yalnız service_role GRANT (anon'a kapalı).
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
  -- Yalnız worker (service_role) — kullanıcıya açık değil.
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH bos AS (
    SELECT a.id, a.name
    FROM artists a
    WHERE a.image_url IS NULL OR a.image_url = ''
  ),
  -- Her boş sanatçı için: adını taşıyan TEK-SANATÇILI, spotify_id'li bir track.
  -- (array_length = 1 → köprü kesin doğru; çok-sanatçılı track atlanır.)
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
  ),
  -- Dinlenme skoru: sanatçının track'lerine düşen toplam play_events.
  skor AS (
    SELECT
      k.id,
      k.name,
      k.bridge_track_spotify_id,
      COALESCE((
        SELECT COUNT(*)
        FROM play_events pe
        JOIN tracks t2 ON t2.id = pe.track_id
        WHERE t2.artists @> ARRAY[k.name]
      ), 0) AS dinlenme
    FROM kopru k
  )
  SELECT skor.id, skor.name, skor.bridge_track_spotify_id
  FROM skor
  ORDER BY skor.dinlenme DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.artist_image_backfill_candidates(integer) TO service_role;
