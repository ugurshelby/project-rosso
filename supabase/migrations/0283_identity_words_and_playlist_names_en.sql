-- ============================================================
-- 0283 — Taste identity words + Rosso-generated playlist names → English
--
-- Product language is English. compute_user_identity used to write Turkish
-- words (Derin, Gece Kuşu, …). Existing user_taste_profile.identity_words
-- and monthly playlist names ("Ağustos - 2026") are remapped in place.
-- Recap period_label stays English (URL + cover seed).
-- Idempotent: CREATE OR REPLACE + UPDATE only where Turkish tokens remain.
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
  v_evergreen_pct numeric;
  v_taze_tutku    integer;
  v_sabah numeric; v_ogle numeric; v_aksam numeric; v_gece numeric;
  v_e1 text; v_e2 text; v_e3 text;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO prof FROM user_taste_profile WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN '{}';
  END IF;

  IF    prof.exploration_rate IS NOT NULL AND prof.exploration_rate < 0.15 THEN v_e1 := 'Deep';
  ELSIF prof.exploration_rate IS NOT NULL AND prof.exploration_rate > 0.45 THEN v_e1 := 'Explorer';
  ELSIF prof.completion_loyalty IS NOT NULL AND prof.completion_loyalty > 0.65 THEN v_e1 := 'Patient';
  ELSIF prof.completion_loyalty IS NOT NULL AND prof.completion_loyalty < 0.35 THEN v_e1 := 'Skipper';
  ELSIF prof.shuffle_reliance IS NOT NULL AND prof.shuffle_reliance > 0.65 THEN v_e1 := 'In the Flow';
  ELSIF prof.shuffle_reliance IS NOT NULL AND prof.shuffle_reliance < 0.35 THEN v_e1 := 'In Control';
  END IF;

  SELECT
    round(100.0 * sum(final_weight) FILTER (WHERE is_evergreen) / NULLIF(sum(final_weight),0), 1),
    count(*) FILTER (WHERE first_played_at > now() - interval '6 months' AND play_count >= 30)
  INTO v_evergreen_pct, v_taze_tutku
  FROM user_track_weights WHERE user_id = p_user_id;

  IF v_evergreen_pct IS NOT NULL THEN
    IF    v_taze_tutku < 15 AND v_evergreen_pct >= 85 THEN v_e2 := 'Loyal';
    ELSIF v_taze_tutku >= 40 AND v_evergreen_pct < 70 THEN v_e2 := 'Always Forward';
    ELSIF v_taze_tutku >= 15 AND v_evergreen_pct >= 70 THEN v_e2 := 'Come and Go';
    END IF;
  END IF;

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

  IF    v_gece  > 40 THEN v_e3 := 'Night Owl';
  ELSIF v_sabah > 40 THEN v_e3 := 'Dawn';
  ELSIF v_ogle  > 40 THEN v_e3 := 'Midday';
  ELSIF v_aksam > 40 THEN v_e3 := 'Twilight';
  ELSIF v_sabah IS NOT NULL THEN v_e3 := 'Constant';
  END IF;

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

-- Existing rows: map stored Turkish words → English (unknown tokens kept).
UPDATE public.user_taste_profile
SET identity_words = (
  SELECT coalesce(array_agg(
    CASE t.w
      WHEN 'Derin' THEN 'Deep'
      WHEN 'Keşfeden' THEN 'Explorer'
      WHEN 'Sabırlı' THEN 'Patient'
      WHEN 'Atlayan' THEN 'Skipper'
      WHEN 'Akışta' THEN 'In the Flow'
      WHEN 'Yöneten' THEN 'In Control'
      WHEN 'Sadık' THEN 'Loyal'
      WHEN 'Gel Git' THEN 'Come and Go'
      WHEN 'Hep İleri' THEN 'Always Forward'
      WHEN 'Şafakçı' THEN 'Dawn'
      WHEN 'Günortası' THEN 'Midday'
      WHEN 'Alacakaranlık' THEN 'Twilight'
      WHEN 'Gece Kuşu' THEN 'Night Owl'
      WHEN 'Daimi' THEN 'Constant'
      ELSE t.w
    END
    ORDER BY t.ord
  ), '{}')
  FROM unnest(identity_words) WITH ORDINALITY AS t(w, ord)
)
WHERE identity_words && ARRAY[
  'Derin','Keşfeden','Sabırlı','Atlayan','Akışta','Yöneten',
  'Sadık','Gel Git','Hep İleri','Şafakçı','Günortası','Alacakaranlık',
  'Gece Kuşu','Daimi'
]::text[];

-- Generated monthly playlist titles: Turkish month token → English.
-- Keep year-only names ("2025") untouched. User-typed names without these
-- tokens are untouched.
UPDATE public.playlists
SET name = replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
  name,
  'Ağustos', 'August'),
  'Agustos', 'August'),
  'Haziran', 'June'),
  'Temmuz', 'July'),
  'Eylül', 'September'),
  'Eylul', 'September'),
  'Şubat', 'February'),
  'Subat', 'February'),
  'Nisan', 'April'),
  'Mayıs', 'May'),
  'Mayis', 'May'),
  'Ocak', 'January')
WHERE name ~ '(Ağustos|Agustos|Haziran|Temmuz|Eylül|Eylul|Şubat|Subat|Nisan|Mayıs|Mayis|Ocak|Mart|Kasım|Kasim|Aralık|Aralik|Ekim)';

UPDATE public.playlists
SET name = replace(replace(replace(replace(replace(replace(
  name,
  'Aralık', 'December'),
  'Aralik', 'December'),
  'Kasım', 'November'),
  'Kasim', 'November'),
  'Ekim', 'October'),
  'Mart', 'March')
WHERE name ~ '(Aralık|Aralik|Kasım|Kasim|Ekim|Mart)';
