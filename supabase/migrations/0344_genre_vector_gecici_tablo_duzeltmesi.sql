-- 0344 — compute_user_genre_vector: aynı işlemde ikinci kullanıcı çökmesin (2026-09-24)
--
-- BULGU (0343 canlı doğrulamasında): refresh_active_users_batch, 31 kullanıcıdan
-- 30'unda `relation "_gw" already exists` ile düştü. Sebep: fonksiyon
-- `CREATE TEMP TABLE _gw ... ON COMMIT DROP` yapıyor; tablo işlem BİTENE kadar
-- yaşıyor. Günlük döngü (eski `refresh_all_active_users_data` da) tüm
-- kullanıcıları TEK işlemde gezdiği için yalnız İLK kullanıcının zevk vektörü
-- hesaplanıyor, gerisi hata alıp `EXCEPTION WHEN OTHERS` içinde sessizce
-- yutuluyordu — yani zevk profili (genre vektörü, entropi, olgunluk)
-- 1000 kullanıcıda bir kullanıcı dışında HİÇ güncellenmeyecekti.
--
-- Düzeltme: oluşturmadan önce `DROP TABLE IF EXISTS _gw`. Gövde aynı.
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

CREATE OR REPLACE FUNCTION public.compute_user_genre_vector(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_coverage   numeric;
  v_entropy    numeric;
  v_dominant   text;
  v_vector     jsonb;
  v_contrib    integer;
  v_l2norm     numeric;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT round(100.0 * sum(w.final_weight) FILTER (
           WHERE t.genres IS NOT NULL AND array_length(t.genres,1) > 0)
         / NULLIF(sum(w.final_weight), 0), 1)
  INTO v_coverage
  FROM user_track_weights w
  JOIN tracks t ON t.id = w.representative_track_id
  WHERE w.user_id = p_user_id;

  -- Aynı işlemde birden çok kullanıcı işlenirse önceki çağrının tablosu durur.
  DROP TABLE IF EXISTS _gw;

  CREATE TEMP TABLE _gw ON COMMIT DROP AS
  SELECT genre, sum(gw) AS w
  FROM (
    SELECT unnest(t.genres) AS genre,
           w.final_weight / array_length(t.genres,1) AS gw
    FROM user_track_weights w
    JOIN tracks t ON t.id = w.representative_track_id
    WHERE w.user_id = p_user_id
      AND t.genres IS NOT NULL AND array_length(t.genres,1) > 0
  ) x
  GROUP BY genre;

  SELECT count(*) INTO v_contrib FROM _gw;

  IF v_contrib = 0 THEN
    UPDATE user_taste_profile
    SET genre_coverage_pct = COALESCE(v_coverage,0), is_mature = false, updated_at = now()
    WHERE user_id = p_user_id;
    RETURN;
  END IF;

  SELECT sqrt(sum(w*w)) INTO v_l2norm FROM _gw;

  SELECT jsonb_object_agg(genre, round((w / NULLIF(v_l2norm,0))::numeric, 5))
  INTO v_vector FROM _gw;

  SELECT round((-sum((w/tot) * log(2, w/tot)))::numeric, 4)
  INTO v_entropy
  FROM _gw, (SELECT sum(w) AS tot FROM _gw) s
  WHERE w > 0;

  SELECT genre INTO v_dominant FROM _gw ORDER BY w DESC LIMIT 1;

  INSERT INTO user_genre_vectors (user_id, vector, dominant_genre, contributing_tracks, computed_at, updated_at)
  VALUES (p_user_id, v_vector, v_dominant, v_contrib, now(), now())
  ON CONFLICT (user_id) DO UPDATE SET
    vector = EXCLUDED.vector,
    dominant_genre = EXCLUDED.dominant_genre,
    contributing_tracks = EXCLUDED.contributing_tracks,
    updated_at = now();

  UPDATE user_taste_profile
  SET entropy = v_entropy,
      genre_coverage_pct = COALESCE(v_coverage, 0),
      is_mature = (COALESCE(v_coverage,0) >= 90),
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$function$;
