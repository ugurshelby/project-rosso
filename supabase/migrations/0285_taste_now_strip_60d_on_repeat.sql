-- ============================================================
-- 0285_taste_now_strip_60d_on_repeat.sql
-- "Right now" (Şu An) şeridini son 60 günün on repeat dinlemelerine bağlar.
-- ============================================================

CREATE OR REPLACE FUNCTION public.materialize_user_top_strips(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hidden text[];
  v_recent_count integer := 0;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- hidden_set'i koru (yeniden hesaptan önce sakla)
  SELECT array_agg(merge_key) INTO v_hidden
  FROM user_top_strips WHERE user_id = p_user_id AND is_hidden = true;

  DELETE FROM user_top_strips WHERE user_id = p_user_id;

  -- ── 1. ŞU AN ŞERİDİ (Son 60 günde en çok dinlenenler / on repeat) ──────────
  -- Kullanıcının son 60 gündeki (son 2 ay) play_events kayıtlarından hesaplanır.
  WITH pe_60d AS (
    SELECT
      p.track_id,
      p.played_at,
      lower(regexp_replace(coalesce(t.title,''), '\s+', ' ', 'g'))
        || '|' || lower(coalesce(t.artists[1],'')) AS merge_key,
      t.title,
      t.artists[1] AS artist,
      t.id AS rep_track_id,
      CASE
        WHEN p.reason_end = 'trackdone' THEN 1.0
        WHEN p.ms_played >= 30000 THEN LEAST(1.0, 0.5 + (p.ms_played - 30000) / 240000.0)
        WHEN p.ms_played >= 5000  THEN 0.5 * p.ms_played / 30000.0
        ELSE 0.0
      END AS comp_score
    FROM play_events p
    JOIN tracks t ON t.id = p.track_id
    WHERE p.user_id = p_user_id
      AND p.incognito_mode = false
      AND p.played_at >= (now() - interval '60 days')
  ),
  aggregated_60d AS (
    SELECT
      merge_key,
      (array_agg(rep_track_id ORDER BY played_at DESC))[1] AS rep_track_id,
      (array_agg(title ORDER BY played_at DESC))[1] AS title,
      (array_agg(artist ORDER BY played_at DESC))[1] AS artist,
      count(*) AS play_count,
      round(sum(comp_score)::numeric, 4) AS total_score
    FROM pe_60d
    GROUP BY merge_key
    HAVING count(*) >= 2
  )
  INSERT INTO user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight, is_hidden, computed_at)
  SELECT p_user_id, 'now',
         row_number() OVER (ORDER BY a.play_count DESC, a.total_score DESC),
         a.merge_key, a.rep_track_id, a.title, a.artist, a.play_count,
         (a.merge_key = ANY(COALESCE(v_hidden,'{}'))),
         now()
  FROM aggregated_60d a
  ORDER BY a.play_count DESC, a.total_score DESC
  LIMIT p_limit;

  GET DIAGNOSTICS v_recent_count = ROW_COUNT;

  -- Son 60 günde yeterli dinleme yoksa user_track_weights fallback'i devreye girer
  IF v_recent_count < 5 THEN
    INSERT INTO user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight, is_hidden, computed_at)
    SELECT p_user_id, 'now',
           v_recent_count + row_number() OVER (ORDER BY w.decayed_weight DESC),
           w.merge_key, w.representative_track_id, w.title, w.artist, w.decayed_weight,
           (w.merge_key = ANY(COALESCE(v_hidden,'{}'))),
           now()
    FROM user_track_weights w
    WHERE w.user_id = p_user_id
      AND NOT w.is_evergreen
      AND NOT EXISTS (
        SELECT 1 FROM user_top_strips s
        WHERE s.user_id = p_user_id AND s.strip = 'now' AND s.merge_key = w.merge_key
      )
    ORDER BY w.decayed_weight DESC
    LIMIT (p_limit - v_recent_count);
  END IF;

  -- ── 2. DEĞİŞMEYENLER ŞERİDİ (evergreen, final_weight) ───────────────────────
  INSERT INTO user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight, is_hidden, computed_at)
  SELECT p_user_id, 'evergreen',
         row_number() OVER (ORDER BY w.final_weight DESC),
         w.merge_key, w.representative_track_id, w.title, w.artist, w.final_weight,
         (w.merge_key = ANY(COALESCE(v_hidden,'{}'))),
         now()
  FROM user_track_weights w
  WHERE w.user_id = p_user_id AND w.is_evergreen
  ORDER BY w.final_weight DESC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION public.materialize_user_top_strips(uuid, integer) IS
  'İki şerit materializasyonu: "now" şeridi son 60 günün on repeat dinlemelerini (play_count), "evergreen" şeridi ise yıllara yayılan değişmeyen parçaları içerir.';
