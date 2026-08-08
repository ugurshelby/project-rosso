-- ============================================================
-- 0016_fix_insert_tracks_batch_ambiguous.sql
-- BUG (42702): insert_tracks_batch içinde "spotify_id" referansı (INSERT hedef
-- listesi + ON CONFLICT) fonksiyonun RETURNS TABLE(spotify_id text, ...)
-- OUT-değişkeniyle çakışıyordu ("column reference spotify_id is ambiguous").
-- PL/pgSQL'de RETURNS TABLE OUT-isimleri gövdedeki her aynı-adlı sütun
-- referansını gölgeler. RPC her çağrıda patlıyordu; export'taki Spotify-lookup
-- timeout'u (2026-06-30 öncesi) RPC'ye varmadan öldüğü için bu bug üretimde
-- maskelenmişti. Lookup enrichment'a taşınınca ilk kez RPC'ye ulaşıldı.
--
-- Çözüm: `#variable_conflict use_column` pragma'sı → isim çakışmasında PL/pgSQL
-- TABLO SÜTUNUNU tercih eder. OUT kolon adları (spotify_id, track_id) DEĞİŞMEZ
-- → PostgREST JSON anahtarları aynı kalır, worker row["spotify_id"]/["track_id"]
-- okumaya devam eder. 0007/0012 imzasıyla tam geri-uyumlu.
-- ============================================================

CREATE OR REPLACE FUNCTION public.insert_tracks_batch(
  p_tracks JSONB
)
RETURNS TABLE (spotify_id TEXT, track_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  RETURN QUERY
  INSERT INTO tracks (spotify_id, title, artists, album, duration_ms, release_year, spotify_artist_ids)
  SELECT
    (t->>'spotify_id')::TEXT,
    (t->>'title')::TEXT,
    ARRAY(SELECT jsonb_array_elements_text(t->'artists')),
    (t->>'album')::TEXT,
    (t->>'duration_ms')::INTEGER,
    (t->>'release_year')::INTEGER,
    CASE WHEN t->'spotify_artist_ids' IS NOT NULL AND jsonb_typeof(t->'spotify_artist_ids') = 'array'
         THEN ARRAY(SELECT jsonb_array_elements_text(t->'spotify_artist_ids'))
         ELSE NULL END
  FROM jsonb_array_elements(p_tracks) AS t
  WHERE (t->>'spotify_id') IS NOT NULL
  ON CONFLICT (spotify_id) DO UPDATE
    SET
      title              = EXCLUDED.title,
      artists            = EXCLUDED.artists,
      album              = COALESCE(EXCLUDED.album, tracks.album),
      duration_ms        = COALESCE(EXCLUDED.duration_ms, tracks.duration_ms),
      spotify_artist_ids = COALESCE(EXCLUDED.spotify_artist_ids, tracks.spotify_artist_ids),
      updated_at         = NOW()
  RETURNING tracks.spotify_id, tracks.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) TO service_role;
REVOKE EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) FROM PUBLIC, anon, authenticated;
