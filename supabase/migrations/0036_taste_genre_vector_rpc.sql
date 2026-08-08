-- ============================================================
-- 0036_taste_genre_vector_rpc.sql
-- FAZ P6.4 — Tür vektörü + entropi + olgunluk (Postgres RPC).
-- Tasarım: docs/vision/rosso-social-media.md §1.4 (roll-up, L2-normalize), §1.7
--   (entropi), §1.13 (olgunluk = ağırlıklı kapsama %90). Kuru testle doğrulandı
--   (2026-07-05): Efendim olgunluk %90.3, entropi 3.477, hip-hop %30 baskın.
--
-- compute_user_genre_vector(p_user_id):
--   1. user_track_weights (final_weight) → temsili track'in türleri
--   2. Her türe ağırlık dağıt (şarkının türleri arasında EŞİT böl)
--   3. L2-NORMALIZE (vektör birim uzunluk) → user_genre_vectors.vector (jsonb)
--   4. entropi H = -Σ P·log₂P (P = türün payı) → user_taste_profile.entropy
--   5. olgunluk = ağırlıkça tür bulunan payı → genre_coverage_pct, is_mature(≥90)
--   6. dominant_genre = en yüksek paylı tür
--
-- ÖNKOŞUL: compute_user_track_weights önce çalışmış olmalı (weights dolu).
-- IDOR guard: recap deseni. SECURITY DEFINER.
-- ============================================================

CREATE OR REPLACE FUNCTION public.compute_user_genre_vector(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Ağırlıklı kapsama (olgunluk): türü olan ağırlık ÷ toplam ağırlık
  SELECT round(100.0 * sum(w.final_weight) FILTER (
           WHERE t.genres IS NOT NULL AND array_length(t.genres,1) > 0)
         / NULLIF(sum(w.final_weight), 0), 1)
  INTO v_coverage
  FROM user_track_weights w
  JOIN tracks t ON t.id = w.representative_track_id
  WHERE w.user_id = p_user_id;

  -- Tür ağırlıkları (şarkı ağırlığını türleri arasında eşit böl)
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
    -- tür verisi yok: yalnız olgunluk yaz, vektör boş
    UPDATE user_taste_profile
    SET genre_coverage_pct = COALESCE(v_coverage,0), is_mature = false, updated_at = now()
    WHERE user_id = p_user_id;
    RETURN;
  END IF;

  -- L2 norm = sqrt(Σ w²)
  SELECT sqrt(sum(w*w)) INTO v_l2norm FROM _gw;

  -- L2-normalize edilmiş vektör (jsonb: {tür: normalize_ağırlık})
  SELECT jsonb_object_agg(genre, round((w / NULLIF(v_l2norm,0))::numeric, 5))
  INTO v_vector FROM _gw;

  -- Entropi: P = w / Σw (olasılık dağılımı), H = -Σ P·log₂P
  SELECT round((-sum((w/tot) * log(2, w/tot)))::numeric, 4)
  INTO v_entropy
  FROM _gw, (SELECT sum(w) AS tot FROM _gw) s;

  -- Baskın tür
  SELECT genre INTO v_dominant FROM _gw ORDER BY w DESC LIMIT 1;

  -- user_genre_vectors upsert
  INSERT INTO user_genre_vectors (user_id, vector, dominant_genre, contributing_tracks, computed_at, updated_at)
  VALUES (p_user_id, v_vector, v_dominant, v_contrib, now(), now())
  ON CONFLICT (user_id) DO UPDATE SET
    vector = EXCLUDED.vector,
    dominant_genre = EXCLUDED.dominant_genre,
    contributing_tracks = EXCLUDED.contributing_tracks,
    updated_at = now();

  -- user_taste_profile: entropi + olgunluk
  UPDATE user_taste_profile
  SET entropy = v_entropy,
      genre_coverage_pct = COALESCE(v_coverage, 0),
      is_mature = (COALESCE(v_coverage,0) >= 90),
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.compute_user_genre_vector(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_genre_vector(uuid) TO authenticated, service_role;
