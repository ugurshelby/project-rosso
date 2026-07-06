-- ============================================================
-- 0034_taste_behavioral_rpc.sql
-- FAZ P6.3 — Davranışsal katman (Postgres RPC).
-- Tasarım: docs/vision/rosso-social-media.md §1.13 davranışsal katman.
-- Kuru testle doğrulandı (2026-07-05): Efendim shuffle %83.5, gündüz, exploration 0.091.
--
-- compute_user_behavioral_signals(p_user_id): play_events'ten 6+1 aggregate skaler
-- hesaplar → user_taste_profile'a upsert (davranışsal kolonlar + exploration_rate).
-- KVKK: ham log saklanmaz, yalnız aggregate. Tür-bağımsız (genre beklemez).
--
-- Skalerler (§1.13):
--   intentionality    = clickrow ÷ toplam   (bilinçli seçim)
--   impatience        = fwdbtn ÷ toplam     (ileri atlama)
--   shuffle_reliance  = shuffle ÷ toplam
--   completion_loyalty= trackdone ÷ toplam
--   peak_hour         = en yoğun saat (Europe/Istanbul)
--   is_night_owl      = gece (00-05) oranı > gündüz eşiği (deterministik: >%15)
--   country_diversity = distinct conn_country
--   exploration_rate  = benzersiz track ÷ toplam dinleme (§1.7)
--
-- IDOR guard: recap deseni. SECURITY DEFINER.
-- ============================================================

CREATE OR REPLACE FUNCTION public.compute_user_behavioral_signals(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total            bigint;
  v_intentionality   numeric;
  v_impatience       numeric;
  v_shuffle          numeric;
  v_completion       numeric;
  v_peak_hour        integer;
  v_night_pct        numeric;
  v_is_night_owl     boolean;
  v_countries        integer;
  v_exploration      numeric;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT count(*) INTO v_total
  FROM play_events WHERE user_id = p_user_id AND incognito_mode = false;

  IF v_total = 0 THEN
    RETURN;  -- veri yok, hesap yapma
  END IF;

  -- Oransal skalerler (tek tarama)
  SELECT
    round(count(*) FILTER (WHERE reason_start = 'clickrow')::numeric / v_total, 4),
    round(count(*) FILTER (WHERE reason_start = 'fwdbtn')::numeric   / v_total, 4),
    round(count(*) FILTER (WHERE shuffle IS TRUE)::numeric           / v_total, 4),
    round(count(*) FILTER (WHERE reason_end = 'trackdone')::numeric  / v_total, 4),
    round(count(*) FILTER (WHERE EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul') BETWEEN 0 AND 5)::numeric / v_total, 4),
    count(DISTINCT conn_country),
    count(DISTINCT track_id)
  INTO v_intentionality, v_impatience, v_shuffle, v_completion, v_night_pct, v_countries, v_exploration
  FROM play_events
  WHERE user_id = p_user_id AND incognito_mode = false;

  -- exploration = benzersiz ÷ toplam
  v_exploration := round(v_exploration / v_total, 4);

  -- Zirve saat (Europe/Istanbul)
  SELECT EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul')::int
  INTO v_peak_hour
  FROM play_events
  WHERE user_id = p_user_id AND incognito_mode = false
  GROUP BY EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul')
  ORDER BY count(*) DESC
  LIMIT 1;

  -- Gece kuşu: gece (00-05) oranı %15'i aşarsa (deterministik eşik)
  v_is_night_owl := v_night_pct > 0.15;

  -- upsert (satır yoksa oluştur, davranışsal + exploration kolonlarını güncelle)
  INSERT INTO user_taste_profile (
    user_id, intentionality, impatience, shuffle_reliance, completion_loyalty,
    peak_hour, is_night_owl, country_diversity, exploration_rate, has_l2, computed_at, updated_at
  ) VALUES (
    p_user_id, v_intentionality, v_impatience, v_shuffle, v_completion,
    v_peak_hour, v_is_night_owl, v_countries, v_exploration, true, now(), now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    intentionality    = EXCLUDED.intentionality,
    impatience        = EXCLUDED.impatience,
    shuffle_reliance  = EXCLUDED.shuffle_reliance,
    completion_loyalty= EXCLUDED.completion_loyalty,
    peak_hour         = EXCLUDED.peak_hour,
    is_night_owl      = EXCLUDED.is_night_owl,
    country_diversity = EXCLUDED.country_diversity,
    exploration_rate  = EXCLUDED.exploration_rate,
    has_l2            = true,
    updated_at        = now();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.compute_user_behavioral_signals(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_behavioral_signals(uuid) TO authenticated, service_role;
