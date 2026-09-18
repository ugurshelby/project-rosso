-- ============================================================================
-- 0293_recap_discovery_images_backfill.sql
-- Recap Kart 5 (Discovery) görsel URL'lerini katalogdan (tracks & artists) onarma
-- ============================================================================

DO $$
DECLARE
  r RECORD;
  v_payload jsonb;
  v_disc jsonb;
  v_top_track jsonb;
  v_top_artist jsonb;
  v_track_title text;
  v_artist_name text;
  v_track_img text;
  v_artist_img text;
  v_changed boolean;
BEGIN
  FOR r IN 
    SELECT id, period_label, payload 
    FROM public.recaps 
    WHERE payload ? 'discovery'
  LOOP
    v_payload := r.payload;
    v_disc := v_payload->'discovery';
    v_changed := false;

    IF v_disc IS NOT NULL THEN
      v_top_track := v_disc->'top_track';
      v_top_artist := v_disc->'top_artist';

      -- 1. top_track image_url tamamlama
      IF v_top_track IS NOT NULL AND (v_top_track->>'image_url' IS NULL OR v_top_track->>'image_url' = '') THEN
        v_track_title := v_top_track->>'title';
        v_artist_name := v_top_track->>'artist';
        v_track_img := NULL;

        IF v_track_title IS NOT NULL AND v_track_title <> '' THEN
          -- Önce tam eşleşme (başlık + ilk sanatçı)
          SELECT image_url INTO v_track_img
          FROM public.tracks
          WHERE title ILIKE v_track_title
            AND (v_artist_name IS NULL OR artists[1] ILIKE v_artist_name)
            AND image_url IS NOT NULL
          LIMIT 1;

          -- Bulunamazsa sadece başlık ile
          IF v_track_img IS NULL THEN
            SELECT image_url INTO v_track_img
            FROM public.tracks
            WHERE title ILIKE v_track_title
              AND image_url IS NOT NULL
            LIMIT 1;
          END IF;

          IF v_track_img IS NOT NULL THEN
            v_top_track := jsonb_set(v_top_track, '{image_url}', to_jsonb(v_track_img));
            v_disc := jsonb_set(v_disc, '{top_track}', v_top_track);
            v_changed := true;
          END IF;
        END IF;
      END IF;

      -- 2. top_artist image_url veya top_artist nesnesi tamamlama
      v_artist_name := COALESCE(v_top_artist->>'name', v_top_track->>'artist');
      v_artist_img := NULL;

      IF v_artist_name IS NOT NULL AND v_artist_name <> '' THEN
        -- artists tablosundan görsel
        SELECT image_url INTO v_artist_img
        FROM public.artists
        WHERE name ILIKE v_artist_name
          AND image_url IS NOT NULL
        LIMIT 1;

        -- artists tablosunda yoksa tracks tablosundaki sanatçı eşleşmesinden
        IF v_artist_img IS NULL THEN
          SELECT image_url INTO v_artist_img
          FROM public.tracks
          WHERE artists[1] ILIKE v_artist_name
            AND image_url IS NOT NULL
          LIMIT 1;
        END IF;

        IF v_top_artist IS NULL THEN
          -- top_artist nesnesi hiç yoksa oluştur
          v_top_artist := jsonb_build_object(
            'name', v_artist_name,
            'image_url', v_artist_img
          );
          v_disc := jsonb_set(v_disc, '{top_artist}', v_top_artist);
          v_changed := true;
        ELSIF (v_top_artist->>'image_url' IS NULL OR v_top_artist->>'image_url' = '') AND v_artist_img IS NOT NULL THEN
          v_top_artist := jsonb_set(v_top_artist, '{image_url}', to_jsonb(v_artist_img));
          v_disc := jsonb_set(v_disc, '{top_artist}', v_top_artist);
          v_changed := true;
        END IF;
      END IF;

      IF v_changed THEN
        v_payload := jsonb_set(v_payload, '{discovery}', v_disc);
        UPDATE public.recaps
        SET payload = v_payload
        WHERE id = r.id;
      END IF;
    END IF;
  END LOOP;
END $$;
