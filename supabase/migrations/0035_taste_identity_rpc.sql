-- ============================================================
-- 0035_taste_identity_rpc.sql
-- FAZ P6.5 — Identity kelimeleri (deterministik, katmanlı — L2 eksenleri).
-- Tasarım: docs/vision/rosso-social-media.md §1.8 + katmanlı brief
--   (docs/superpowers/specs/2026-07-05-taste-identity-kelimeleri-brief.md)
-- Kelimeler Efendim + Claude kürasyonu ile elle seçildi (2026-07-05), gerçek
-- veriyle kalibre. LLM ÜRETMEZ — kod yalnız SEÇER. Cringe/basmakalıp yok.
--
-- Şu an 3 L2 ekseni CANLI (veri hazır):
--   E1 Davranış → Derin/Keşfeden, Sabırlı/Atlayan, Akışta/Yöneten (öncelikli)
--   E2 İlişki   → Sadık/Gel Git/Hep İleri (evergreen dengesi + taze tutku)
--   E3 Ritüel   → Şafakçı/Günortası/Alacakaranlık/Gece Kuşu/Daimi (gün-saati)
-- E4 Zevk, E5 Estetik, E6 Kürasyon → tür verisi/L3 gelince eklenecek (ayrı migration).
--
-- Çıktı: user_taste_profile.identity_words TEXT[] (sıra: E1, E2, E3).
-- IDOR guard: recap deseni. SECURITY DEFINER.
-- ============================================================

CREATE OR REPLACE FUNCTION public.compute_user_identity(p_user_id uuid)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof            user_taste_profile%ROWTYPE;
  v_words         text[] := '{}';
  -- E2 sinyalleri
  v_evergreen_pct numeric;
  v_taze_tutku    integer;
  -- E3 sinyalleri (gün dilimleri, Europe/Istanbul)
  v_sabah numeric; v_ogle numeric; v_aksam numeric; v_gece numeric;
  v_e1 text; v_e2 text; v_e3 text;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO prof FROM user_taste_profile WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN '{}';  -- davranışsal katman henüz hesaplanmamış
  END IF;

  -- ── E1 Davranış — tek baskın kelime (öncelik: exploration>completion>shuffle) ──
  IF    prof.exploration_rate IS NOT NULL AND prof.exploration_rate < 0.15 THEN v_e1 := 'Derin';
  ELSIF prof.exploration_rate IS NOT NULL AND prof.exploration_rate > 0.45 THEN v_e1 := 'Keşfeden';
  ELSIF prof.completion_loyalty IS NOT NULL AND prof.completion_loyalty > 0.65 THEN v_e1 := 'Sabırlı';
  ELSIF prof.completion_loyalty IS NOT NULL AND prof.completion_loyalty < 0.35 THEN v_e1 := 'Atlayan';
  ELSIF prof.shuffle_reliance IS NOT NULL AND prof.shuffle_reliance > 0.65 THEN v_e1 := 'Akışta';
  ELSIF prof.shuffle_reliance IS NOT NULL AND prof.shuffle_reliance < 0.35 THEN v_e1 := 'Yöneten';
  END IF;

  -- ── E2 İlişki — evergreen dengesi + taze tutku ──
  SELECT
    round(100.0 * sum(final_weight) FILTER (WHERE is_evergreen) / NULLIF(sum(final_weight),0), 1),
    count(*) FILTER (WHERE first_played_at > now() - interval '6 months' AND play_count >= 30)
  INTO v_evergreen_pct, v_taze_tutku
  FROM user_track_weights WHERE user_id = p_user_id;

  IF v_evergreen_pct IS NOT NULL THEN
    IF    v_taze_tutku < 15 AND v_evergreen_pct >= 85 THEN v_e2 := 'Sadık';
    ELSIF v_taze_tutku >= 40 AND v_evergreen_pct < 70 THEN v_e2 := 'Hep İleri';
    ELSIF v_taze_tutku >= 15 AND v_evergreen_pct >= 70 THEN v_e2 := 'Gel Git';
    END IF;
  END IF;

  -- ── E3 Ritüel — gün-saati baskınlığı (%40 eşik), yoksa Daimi ──
  SELECT
    round(100.0*count(*) FILTER (WHERE hr BETWEEN 6 AND 11)/NULLIF(count(*),0),1),
    round(100.0*count(*) FILTER (WHERE hr BETWEEN 12 AND 16)/NULLIF(count(*),0),1),
    round(100.0*count(*) FILTER (WHERE hr BETWEEN 17 AND 21)/NULLIF(count(*),0),1),
    round(100.0*count(*) FILTER (WHERE hr BETWEEN 22 AND 23 OR hr BETWEEN 0 AND 5)/NULLIF(count(*),0),1)
  INTO v_sabah, v_ogle, v_aksam, v_gece
  FROM (
    SELECT EXTRACT(HOUR FROM played_at AT TIME ZONE 'Europe/Istanbul')::int AS hr
    FROM play_events WHERE user_id = p_user_id AND incognito_mode = false
  ) t;

  IF    v_gece  > 40 THEN v_e3 := 'Gece Kuşu';
  ELSIF v_sabah > 40 THEN v_e3 := 'Şafakçı';
  ELSIF v_ogle  > 40 THEN v_e3 := 'Günortası';
  ELSIF v_aksam > 40 THEN v_e3 := 'Alacakaranlık';
  ELSIF v_sabah IS NOT NULL THEN v_e3 := 'Daimi';  -- veri var ama hiçbiri baskın değil
  END IF;

  -- Sıralı birleştir (null'ları atla)
  IF v_e1 IS NOT NULL THEN v_words := array_append(v_words, v_e1); END IF;
  IF v_e2 IS NOT NULL THEN v_words := array_append(v_words, v_e2); END IF;
  IF v_e3 IS NOT NULL THEN v_words := array_append(v_words, v_e3); END IF;

  UPDATE user_taste_profile
  SET identity_words = v_words, updated_at = now()
  WHERE user_id = p_user_id;

  RETURN v_words;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.compute_user_identity(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_identity(uuid) TO authenticated, service_role;
