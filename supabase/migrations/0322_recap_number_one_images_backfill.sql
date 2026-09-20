-- ============================================================================
-- 0322_recap_number_one_images_backfill.sql
-- Recap Kart 8 (#1 Dinleme - extras.number_one) görsel URL'lerini (track & artist)
-- katalogdan tamamlama ve recap_number_one RPC'sine görsel desteği ekleme.
-- ============================================================================

-- 1. recap_number_one fonksiyonunu görsel URL'leri dönecek şekilde güncelle
DROP FUNCTION IF EXISTS public.recap_number_one(uuid, timestamptz, timestamptz);

CREATE OR REPLACE FUNCTION public.recap_number_one(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
RETURNS TABLE(
  artist_name text,
  artist_hours numeric,
  artist_plays bigint,
  track_title text,
  track_artist text,
  track_hours numeric,
  track_plays bigint,
  artist_image_url text,
  track_image_url text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH p AS (
    SELECT t.id, COALESCE(t.artists[1], '') AS artist, t.title, t.image_url, pe.ms_played
    FROM public.play_events pe
    JOIN public.tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= p_from AND pe.played_at < p_to
  ),
  top_artist AS (
    SELECT artist,
           round(sum(ms_played) / 3600000.0, 1) AS saat,
           count(*)::bigint AS calma
    FROM p WHERE artist <> ''
    GROUP BY artist
    ORDER BY sum(ms_played) DESC
    LIMIT 1
  ),
  top_artist_img AS (
    SELECT a.image_url
    FROM top_artist ta
    LEFT JOIN public.artists a ON a.name ILIKE ta.artist AND a.image_url IS NOT NULL
    LIMIT 1
  ),
  top_track AS (
    SELECT title, artist,
           max(image_url) AS img_url,
           round(sum(ms_played) / 3600000.0, 1) AS saat,
           count(*)::bigint AS calma
    FROM p
    GROUP BY title, artist
    ORDER BY sum(ms_played) DESC
    LIMIT 1
  )
  SELECT
    (SELECT artist FROM top_artist),
    (SELECT saat FROM top_artist),
    (SELECT calma FROM top_artist),
    (SELECT title FROM top_track),
    (SELECT artist FROM top_track),
    (SELECT saat FROM top_track),
    (SELECT calma FROM top_track),
    (SELECT COALESCE(
      (SELECT image_url FROM top_artist_img),
      (SELECT img_url FROM top_track WHERE artist = (SELECT artist FROM top_artist))
    )),
    (SELECT img_url FROM top_track);
END;
$$;

COMMENT ON FUNCTION public.recap_number_one(uuid, timestamptz, timestamptz) IS
  'A13.3 — #1 sanatçı ve şarkı, dinleme SAATİYLE ve görsel URL''leriyle.';

REVOKE EXECUTE ON FUNCTION public.recap_number_one(uuid, timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recap_number_one(uuid, timestamptz, timestamptz) TO service_role;

-- 2. Mevcut donmuş recaps payload''larındaki extras.number_one için backfill
DO $$
DECLARE
  r RECORD;
  v_payload jsonb;
  v_extras jsonb;
  v_no jsonb;
  v_track_title text;
  v_track_artist text;
  v_artist_name text;
  v_track_img text;
  v_artist_img text;
  v_changed boolean;
BEGIN
  FOR r IN 
    SELECT id, period_label, payload 
    FROM public.recaps 
    WHERE payload ? 'extras' AND (payload->'extras') ? 'number_one'
  LOOP
    v_payload := r.payload;
    v_extras := v_payload->'extras';
    v_no := v_extras->'number_one';
    v_changed := false;

    IF v_no IS NOT NULL THEN
      v_track_title := v_no->>'track_title';
      v_track_artist := v_no->>'track_artist';
      v_artist_name := v_no->>'artist_name';

      -- 1. track_image_url
      IF (v_no->>'track_image_url' IS NULL OR v_no->>'track_image_url' = '') AND v_track_title IS NOT NULL AND v_track_title <> '' THEN
        v_track_img := NULL;

        -- Tam eşleşme (başlık + sanatçı)
        SELECT image_url INTO v_track_img
        FROM public.tracks
        WHERE title ILIKE v_track_title
          AND (v_track_artist IS NULL OR artists[1] ILIKE v_track_artist)
          AND image_url IS NOT NULL
        LIMIT 1;

        -- Sadece başlık ile
        IF v_track_img IS NULL THEN
          SELECT image_url INTO v_track_img
          FROM public.tracks
          WHERE title ILIKE v_track_title
            AND image_url IS NOT NULL
          LIMIT 1;
        END IF;

        IF v_track_img IS NOT NULL THEN
          v_no := jsonb_set(v_no, '{track_image_url}', to_jsonb(v_track_img));
          v_changed := true;
        END IF;
      END IF;

      -- 2. artist_image_url
      IF (v_no->>'artist_image_url' IS NULL OR v_no->>'artist_image_url' = '') AND v_artist_name IS NOT NULL AND v_artist_name <> '' THEN
        v_artist_img := NULL;

        SELECT image_url INTO v_artist_img
        FROM public.artists
        WHERE name ILIKE v_artist_name
          AND image_url IS NOT NULL
        LIMIT 1;

        IF v_artist_img IS NULL THEN
          SELECT image_url INTO v_artist_img
          FROM public.tracks
          WHERE artists[1] ILIKE v_artist_name
            AND image_url IS NOT NULL
          LIMIT 1;
        END IF;

        IF v_artist_img IS NOT NULL THEN
          v_no := jsonb_set(v_no, '{artist_image_url}', to_jsonb(v_artist_img));
          v_changed := true;
        END IF;
      END IF;

      IF v_changed THEN
        v_extras := jsonb_set(v_extras, '{number_one}', v_no);
        v_payload := jsonb_set(v_payload, '{extras}', v_extras);
        UPDATE public.recaps
        SET payload = v_payload
        WHERE id = r.id;
      END IF;
    END IF;
  END LOOP;
END $$;
