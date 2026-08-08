-- ============================================================
-- 0079_match_three_lane_ranking.sql
-- Eşleşme motoru — üç kulvar ayrı sıralama (Efendim kararı, 2026-07-13).
-- Şu An / Değişmeyenler / Nadir Ortak kulvarları AYRI hesaplanır, ortalanmaz.
-- Dedup: aday GREATEST(now,evergreen,rare) ile tek kez seçilir, eşitlikte
-- ikinci-en-yüksek skora bakılır. Kulvar eşiği: üçü de 0 ise aday elenir.
-- Plan: docs/plans/active/eslesme-motoru-uc-kulvar-plani.md
-- ============================================================

-- ── Şema: hangi kulvarın öne çıktığı + nadir-ortak sayısal skoru ─────────────
ALTER TABLE public.match_daily_slots
  ADD COLUMN match_type TEXT NOT NULL DEFAULT 'now'
    CHECK (match_type IN ('now', 'evergreen', 'rare')),
  ADD COLUMN rare_score REAL NOT NULL DEFAULT 0;

-- ── Yardımcı: ortak sanatçıların ham nadirlik toplamı (normalize edilmemiş) ──
-- Düşük toplam ağırlık (wa.w+wb.w) = nadir; 1/(1+combined) ile ters çevrilir,
-- ortak sanatçı sayısı arttıkça toplam büyür (daha fazla nadir bağ = daha yüksek).
CREATE OR REPLACE FUNCTION public.rare_overlap_raw(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE AS $$
  WITH shared AS (
    SELECT wa.w + wb.w AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
  )
  SELECT COALESCE(sum(1.0 / (1.0 + combined)), 0)::real FROM shared;
$$;

-- ── build_match_batch — üç kulvar ayrı hesap + GREATEST dedup ────────────────
CREATE OR REPLACE FUNCTION public.build_match_batch(p_user_id UUID, p_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inserted INTEGER := 0;
  v_gender   TEXT;
  v_pref     TEXT[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN 0; END IF;

  WITH candidates AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp WHERE mp.user_id=p_user_id AND mp.passed_id=sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id=p_user_id AND mr.receiver_id=sp.user_id)
                         OR (mr.sender_id=sp.user_id AND mr.receiver_id=p_user_id))
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id LIMIT 1)
  ),
  raw_scores AS (
    SELECT c.cand,
      public.strip_overlap(p_user_id, c.cand, false) AS now_s,
      public.strip_overlap(p_user_id, c.cand, true)   AS ever_s,
      public.rare_overlap_raw(p_user_id, c.cand)      AS rare_raw,
      (SELECT s.shared_rare FROM public.pair_match_score(p_user_id, c.cand) s) AS shared_rare
    FROM candidates c
  ),
  bounds AS (
    SELECT min(rare_raw) AS lo, max(rare_raw) AS hi FROM raw_scores
  ),
  normalized AS (
    -- rare_raw'ı bu kullanıcının aday havuzu içinde 0..1'e min-max normalize et.
    SELECT rs.cand, rs.now_s, rs.ever_s, rs.shared_rare,
      CASE WHEN b.hi = b.lo THEN 0
        ELSE (rs.rare_raw - b.lo) / (b.hi - b.lo)
      END AS rare_s
    FROM raw_scores rs CROSS JOIN bounds b
  ),
  scored AS (
    SELECT n.cand, n.now_s, n.ever_s, n.rare_s, n.shared_rare,
      sorted.v1 AS best_s,
      sorted.v2 AS second_s,
      CASE
        WHEN n.now_s >= n.ever_s AND n.now_s >= n.rare_s THEN 'now'
        WHEN n.ever_s >= n.rare_s THEN 'evergreen'
        ELSE 'rare'
      END AS m_type
    FROM normalized n
    CROSS JOIN LATERAL (
      SELECT a[1] AS v1, a[2] AS v2
      FROM (SELECT array_agg(v ORDER BY v DESC) AS a
            FROM unnest(ARRAY[n.now_s, n.ever_s, n.rare_s]) v) t
    ) sorted
    WHERE n.now_s > 0 OR n.ever_s > 0 OR n.rare_s > 0  -- kulvar eşiği: üçü de 0 ise elenir
  ),
  top5 AS (
    SELECT * FROM scored
    ORDER BY best_s DESC, second_s DESC
    LIMIT 5
  )
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, now_overlap, evergreen_overlap,
     rare_score, match_type, shared_rare, state)
  SELECT p_user_id, cand, p_date, best_s, now_s, ever_s, rare_s, m_type, shared_rare, 'active'
  FROM top5
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rare_overlap_raw(uuid, uuid) FROM anon;
