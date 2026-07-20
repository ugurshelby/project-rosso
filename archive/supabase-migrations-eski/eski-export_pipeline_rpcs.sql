-- Migration 0016: Export pipeline RPC'leri
--
-- İki fonksiyon:
-- 1. insert_tracks_from_play_events: ZIP parse sonrası URI'lerden tracks kataloğu oluştur
-- 2. match_play_events_to_tracks: play_events.track_id'yi spotify_id üzerinden doldur
--
-- Her ikisi de kullanıcıya özel, idempotent (ON CONFLICT DO NOTHING / zaten dolu atla),
-- ve Spotify API gerektirmez — tamamen DB içi çalışır.

-- ── 1. insert_tracks_from_play_events ────────────────────────────────────────
-- play_events'teki benzersiz spotify_track_uri'lerden tracks satırı oluştur.
-- title + artists raw veriden gelir; isrc NULL (isrc_backfill ile doldurulur).
-- Dönüş: eklenen track sayısı (integer).

CREATE OR REPLACE FUNCTION public.insert_tracks_from_play_events(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted integer;
BEGIN
  WITH new_tracks AS (
    SELECT DISTINCT ON (SPLIT_PART(spotify_track_uri, ':', 3))
      SPLIT_PART(spotify_track_uri, ':', 3)  AS spotify_id,
      raw_track_name                          AS title,
      ARRAY[raw_artist_name]                  AS artists
    FROM play_events
    WHERE user_id = p_user_id
      AND content_type = 'music'
      AND spotify_track_uri IS NOT NULL
      AND raw_track_name    IS NOT NULL
      AND raw_artist_name   IS NOT NULL
      -- tracks'te zaten var olanları atla
      AND SPLIT_PART(spotify_track_uri, ':', 3) NOT IN (
        SELECT spotify_id FROM tracks WHERE spotify_id IS NOT NULL
      )
    ORDER BY SPLIT_PART(spotify_track_uri, ':', 3), played_at DESC
  ),
  inserted AS (
    INSERT INTO tracks (spotify_id, title, artists)
    SELECT spotify_id, title, artists FROM new_tracks
    ON CONFLICT (spotify_id) DO NOTHING
    RETURNING id
  )
  SELECT COUNT(*) INTO v_inserted FROM inserted;

  RETURN v_inserted;
END;
$$;

GRANT EXECUTE ON FUNCTION public.insert_tracks_from_play_events(uuid)
  TO service_role;


-- ── 2. match_play_events_to_tracks ───────────────────────────────────────────
-- play_events.track_id NULL olan eventleri tracks tablosuyla eşleştir.
-- spotify_track_uri → SPLIT_PART(..., ':', 3) = tracks.spotify_id.
-- Dönüş: güncellenen event sayısı (integer).

CREATE OR REPLACE FUNCTION public.match_play_events_to_tracks(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated integer;
BEGIN
  WITH matched AS (
    UPDATE play_events pe
    SET track_id = t.id
    FROM tracks t
    WHERE pe.user_id = p_user_id
      AND pe.track_id IS NULL
      AND pe.spotify_track_uri IS NOT NULL
      AND SPLIT_PART(pe.spotify_track_uri, ':', 3) = t.spotify_id
    RETURNING pe.id
  )
  SELECT COUNT(*) INTO v_updated FROM matched;

  RETURN v_updated;
END;
$$;

GRANT EXECUTE ON FUNCTION public.match_play_events_to_tracks(uuid)
  TO service_role;
