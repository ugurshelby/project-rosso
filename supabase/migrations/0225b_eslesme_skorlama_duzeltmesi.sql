-- ============================================================
-- 0225b_eslesme_skorlama_duzeltmesi.sql
-- Plan 10 FAZ 4 — eşleşme skorlamasının İKİ kökten hatası.
--
-- ══ KIRIK 1 — `strip_overlap` kosinüs DEĞİL (ölçüldü, planda yoktu) ══════════
--
-- Mevcut formül:
--     sqrt( Σ(wa·wb) ) / sqrt( Σwa · Σwb )        ← pay KAREKÖK İÇİNDE
-- Standart kosinüs:
--     Σ(wa·wb) / ( sqrt(Σwa²) · sqrt(Σwb²) )
--
-- Fark akademik değil — ölçüldü (2026-08-06, Uğur'un havuzu):
--   elif_sahin  %47 örtüşme → 0,04247
--   sude_aydin  %82 örtüşme → 0,04825
--   nazli_kara  %80 örtüşme → 0,03514   ← %47'lik elif'in ALTINDA
-- Yani fonksiyon örtüşmeyi değil AĞIRLIK ÖLÇEĞİNİ ölçüyordu.
--
-- Yeni formülle aynı havuz (aynı veri, tek fark formül):
--   gizem 0,685 · defne 0,677 · selin 0,561 · sude 0,262 · deniz 0,057
-- Aralık 0,027–0,063'ten 0,057–0,685'e açıldı.
--
-- ⚠ Payda TÜM katalog üzerinden alınır (yalnız ortak anahtarlar değil). Ortak
--   olmayan şarkılar çarpımda zaten 0 verir; ama paydaya girmezlerse "2 şarkısı
--   olup ikisi de ortak" olan profil %100 alırdı.
--
-- ══ KIRIK 2 — Normalizasyon eşiği yiyor ═════════════════════════════════════
--
-- `build_match_batch` üç kulvarı min-max ile 0..1'e sıkıştırıp eşiği
-- NORMALİZE edilmiş değere uyguluyordu:
--     WHERE now_s > 0 OR ever_s > 0 OR rare_s > 0
-- Min-max'ta en düşük aday TANIM GEREĞİ 0 olur → her turda en zayıf aday elenir.
-- Tek aday kalırsa `hi = lo` → üçü de 0 → HİÇ KİMSE gösterilmez.
-- Uğur'un 0 slot almasının sebeplerinden biri buydu (ölçüldü).
--
-- Çözüm:
--   · Eşik HAM skora bakar (gerçekten ortaklık var mı?)
--   · Normalizasyon tabanı `lo` değil `0` → en zayıf aday sıfırlanmaz
--   · Ham skorlar tabloya YAZILIR (0225a) → yüzde ham'dan türetilebilir
--
-- ⚠ NOT: bu dosyadaki `build_match_batch` daha sonra 0237'de kuantil
--   normalizasyon + kulvar kotası + idempotentlik ile yeniden yazıldı.
-- ============================================================

-- ── 1) strip_overlap — gerçek kosinüs ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.strip_overlap(a UUID, b UUID, p_evergreen BOOLEAN)
RETURNS REAL
LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  WITH ta AS (
    SELECT merge_key, final_weight FROM public.user_track_weights
    WHERE user_id = a AND is_evergreen = p_evergreen
  ),
  tb AS (
    SELECT merge_key, final_weight FROM public.user_track_weights
    WHERE user_id = b AND is_evergreen = p_evergreen
  ),
  pay AS (
    SELECT COALESCE(sum(ta.final_weight * tb.final_weight), 0) AS v
    FROM ta JOIN tb USING (merge_key)
  ),
  norm AS (
    SELECT
      sqrt(COALESCE((SELECT sum(final_weight * final_weight) FROM ta), 0)) AS na,
      sqrt(COALESCE((SELECT sum(final_weight * final_weight) FROM tb), 0)) AS nb
  )
  SELECT COALESCE(
    (SELECT v FROM pay) / NULLIF((SELECT na * nb FROM norm), 0),
    0
  )::real;
$$;

COMMENT ON FUNCTION public.strip_overlap(uuid, uuid, boolean) IS
  'Plan 10 FAZ 4: gercek kosinus benzerligi. Eski formul payi karekok icinde aliyordu; ortusme oranini degil agirlik olcegini olcuyordu (olculdu 2026-08-06).';

-- ── 2) build_match_batch — ham eşik + 0-tabanlı normalizasyon ───────────────
-- ⚠ 0083'ün gövdesi KORUNUR (filtreler, engel/pas/yorum hijyeni, top5). Yalnız
--   normalizasyon ve eşik değişir; sözleşme (dönüş tipi, parametreler) aynı.
CREATE OR REPLACE FUNCTION public.build_match_batch(p_user_id uuid, p_date date DEFAULT CURRENT_DATE)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inserted INTEGER := 0;
  v_gender   TEXT;
  v_pref     TEXT[];
  v_my_city  TEXT;
  v_age_min  SMALLINT;
  v_age_max  SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref, city INTO v_gender, v_pref, v_my_city
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN 0; END IF;

  SELECT age_min, age_max, same_city_only, interest_keys, desired_partner_interests
  INTO v_age_min, v_age_max, v_same_city, v_interests, v_desired
  FROM public.user_match_filters WHERE user_id = p_user_id;
  v_same_city := COALESCE(v_same_city, false);
  v_interests := COALESCE(v_interests, '{}');
  v_desired   := COALESCE(v_desired, '{}');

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
      AND NOT EXISTS (SELECT 1 FROM public.comments c
                      WHERE (c.sender_id=p_user_id AND c.receiver_id=sp.user_id)
                         OR (c.sender_id=sp.user_id AND c.receiver_id=p_user_id))
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id LIMIT 1)
      AND (v_age_min IS NULL OR date_part('year', age(sp.birth_date)) >= v_age_min)
      AND (v_age_max IS NULL OR date_part('year', age(sp.birth_date)) <= v_age_max)
      AND (NOT v_same_city OR sp.city = v_my_city)
      AND (v_interests = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_interests)))
      AND (v_desired = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_desired)))
  ),
  raw_scores AS (
    SELECT c.cand,
      public.strip_overlap(p_user_id, c.cand, false) AS now_raw,
      public.strip_overlap(p_user_id, c.cand, true)  AS ever_raw,
      public.rare_overlap_raw(p_user_id, c.cand)     AS rare_raw,
      (SELECT s.shared_rare FROM public.pair_match_score(p_user_id, c.cand) s) AS shared_rare
    FROM candidates c
  ),
  -- ⚠ ESKİ HÂL: eşik burada, normalize edilmiş değere bakıyordu. Artık HAM
  --   skora bakıyor: "gerçekten bir ortaklık var mı?" sorusu ölçekten bağımsız.
  esikli AS (
    SELECT * FROM raw_scores
    WHERE now_raw > 0 OR ever_raw > 0 OR rare_raw > 0
  ),
  bounds AS (
    -- Yalnız TAVAN gerekli: taban 0 kabul edilir.
    SELECT max(now_raw) AS now_hi, max(ever_raw) AS ever_hi, max(rare_raw) AS rare_hi
    FROM esikli
  ),
  normalized AS (
    -- ⚠ ESKİ HÂL: (raw - lo) / (hi - lo) — min-max. En düşük aday her zaman 0
    --   oluyordu ve eşiğe takılıp eleniyordu; tek aday varsa hi=lo → hepsi 0.
    --   YENİ: raw / hi — taban 0. En zayıf aday oranını korur, sıralamada kalır.
    SELECT e.cand, e.shared_rare, e.now_raw, e.ever_raw, e.rare_raw,
      CASE WHEN b.now_hi  > 0 THEN e.now_raw  / b.now_hi  ELSE 0 END AS now_s,
      CASE WHEN b.ever_hi > 0 THEN e.ever_raw / b.ever_hi ELSE 0 END AS ever_s,
      CASE WHEN b.rare_hi > 0 THEN e.rare_raw / b.rare_hi ELSE 0 END AS rare_s
    FROM esikli e CROSS JOIN bounds b
  ),
  scored AS (
    SELECT n.cand, n.now_s, n.ever_s, n.rare_s, n.shared_rare,
      n.now_raw, n.ever_raw, n.rare_raw,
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
  ),
  top5 AS (
    SELECT * FROM scored
    ORDER BY best_s DESC, second_s DESC
    LIMIT 5
  )
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, now_overlap, evergreen_overlap,
     rare_score, match_type, shared_rare, state,
     now_raw, evergreen_raw, rare_raw)
  SELECT p_user_id, cand, p_date, best_s, now_s, ever_s, rare_s, m_type, shared_rare, 'active',
         now_raw, ever_raw, rare_raw
  FROM top5
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.strip_overlap(uuid, uuid, boolean) FROM anon;
