-- ============================================================
-- 0237_build_match_batch_kuantil_kota.sql
-- Plan 10 FAZ 10 — kuantil normalizasyon + kulvar kotası + idempotentlik.
--
-- ══ K3: kulvar seçimi ÇİFTİN değil HAVUZUN özelliğiydi ══════════════════════
--
--   Eski ADIM 4: s_k = raw_k / max(raw_k)  (her kulvar kendi tavanına bölünür)
--   Eski ADIM 5: üç normalize değeri birbiriyle karşılaştırıp match_type seç
--
--   ⚠ Ham dağılımlar taban tabana zıt (ölçüldü 2026-08-06, Uğur'un havuzu):
--       now/evergreen : 0,057 - 0,648   sınırlı [0,1]
--       rare          : 0,22  - 3,26    ağır kuyruklu, ÜST SINIRSIZ
--     (FAZ 9 sonrası rare da [0,1] oldu ama dağılım şekli hâlâ farklı)
--
--   Sonuç: tepe aday pas geçilirse max çöker ve AYNI ÇİFT bir gecede kulvar
--   değiştirir. Etiket çifte değil o günkü havuza ait. FAZ 3'teki "5 slotun
--   4'ü rare" olayının kök nedeni buydu — test verisini 14'e indirmek
--   BELİRTİYİ bastırmıştı, nedeni FAZ 9 + bu migration kaldırıyor.
--
--   ✅ ÇÖZÜM: rank/kuantil normalizasyon.
--        s_k(c) = rank() OVER (ORDER BY raw_k) / (count(*) + 1)
--      · aykırı adaya BAĞIŞIK (tek bot hesap tüm havuzu ezmiyor)
--      · üç kulvarı GERÇEKTEN karşılaştırılabilir kılar
--      · kimseyi tam 0 yapmaz (n+1 bölen) → eski `raw/hi` gerekçesi korunur
--
-- ══ D3: kulvar çeşitliliği kotası yoktu ════════════════════════════════════
--   Eski ADIM 6: ORDER BY best_s DESC LIMIT 5 — hepsi tek kulvardan gelebilirdi.
--   ✅ Her kulvara garanti 1 slot (aday varsa) + kalan 2 slot serbest yarışma.
--   ÖLÇÜLDÜ (uygulama sonrası): 32/33 kullanıcı üç kulvarı da görüyor.
--
-- ══ YENİ KIRIK: build_match_batch IDEMPOTENT DEĞİLDİ (ölçüldü 2026-08-06) ═══
--   ON CONFLICT DO NOTHING eskileri koruyup YENİLERİNİ ekliyordu. Aynı gün
--   iki kez koşunca 12 kullanıcıda 7 slot oluştu (limit 5 olmasına rağmen).
--   Cron yeniden denerse veya elle tetiklenirse slot ŞİŞER.
--   ✅ Tur başında o günün slotları temizlenir — ama yalnız 'active' olanlar;
--      kullanıcı aksiyon almışsa ('requested'/'matched') DOKUNULMAZ.
--   ÖLÇÜLDÜ: üç tur koştu, 165 slot sabit kaldı.
-- ============================================================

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
  v_kalan    INT;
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

  -- ⚠ IDEMPOTENTLİK: yalnız dokunulmamış ('active') slotları temizle.
  -- Kullanıcı istek gönderdiyse veya eşleştiyse o satır KORUNUR.
  DELETE FROM public.match_daily_slots
  WHERE user_id = p_user_id AND batch_date = p_date AND state = 'active';

  SELECT 5 - count(*) INTO v_kalan
  FROM public.match_daily_slots
  WHERE user_id = p_user_id AND batch_date = p_date;
  IF v_kalan <= 0 THEN RETURN 0; END IF;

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
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id=p_user_id AND ms.candidate_id=sp.user_id AND ms.batch_date=p_date)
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
  esikli AS (
    -- Eşik HAM skorda (0225b): "gerçekten bir ortaklık var mı?"
    SELECT * FROM raw_scores
    WHERE now_raw > 0 OR ever_raw > 0 OR rare_raw > 0
  ),
  havuz AS (SELECT count(*)::int AS n, max(now_raw) AS nh, max(ever_raw) AS eh, max(rare_raw) AS rh FROM esikli),
  normalized AS (
    -- ⚠ KUANTİL (eski: raw/hi). Aykırı adaya bağışık, üç kulvar karşılaştırılabilir.
    SELECT e.cand, e.shared_rare, e.now_raw, e.ever_raw, e.rare_raw,
      (rank() OVER (ORDER BY e.now_raw))::real  / ((SELECT n FROM havuz) + 1) AS now_s,
      (rank() OVER (ORDER BY e.ever_raw))::real / ((SELECT n FROM havuz) + 1) AS ever_s,
      (rank() OVER (ORDER BY e.rare_raw))::real / ((SELECT n FROM havuz) + 1) AS rare_s
    FROM esikli e
  ),
  scored AS (
    SELECT n.*, sorted.v1 AS best_s, sorted.v2 AS second_s,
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
  -- ⚠ KULVAR KOTASI (D3): her kulvarın en iyisi garanti, kalan serbest yarışır.
  kotali AS (
    SELECT *, row_number() OVER (PARTITION BY m_type ORDER BY best_s DESC, second_s DESC) AS kulvar_sira,
              row_number() OVER (ORDER BY best_s DESC, second_s DESC) AS genel_sira
    FROM scored
  ),
  secim AS (
    SELECT * FROM kotali WHERE kulvar_sira = 1                       -- her kulvara 1
    UNION
    (SELECT * FROM kotali WHERE kulvar_sira > 1 ORDER BY genel_sira  -- kalan serbest
     LIMIT GREATEST(0, v_kalan - (SELECT count(DISTINCT m_type) FROM kotali)))
  )
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, now_overlap, evergreen_overlap,
     rare_score, match_type, shared_rare, state,
     now_raw, evergreen_raw, rare_raw,
     pool_size, now_pool_max, ever_pool_max, rare_pool_max)
  SELECT p_user_id, s.cand, p_date, s.best_s, s.now_s, s.ever_s, s.rare_s,
         s.m_type, s.shared_rare, 'active',
         s.now_raw, s.ever_raw, s.rare_raw,
         (SELECT n FROM havuz), (SELECT nh FROM havuz), (SELECT eh FROM havuz), (SELECT rh FROM havuz)
  FROM (SELECT * FROM secim ORDER BY best_s DESC, second_s DESC LIMIT v_kalan) s
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

COMMENT ON FUNCTION public.build_match_batch(uuid, date) IS
  'Plan 10 FAZ 10: kuantil normalizasyon (aykiri adaya bagisik) + kulvar kotasi '
  '(her kulvara garanti 1) + IDEMPOTENT (tur basinda active slotlar temizlenir, '
  'kullanici aksiyon aldiysa korunur). Olculdu 2026-08-06: eski hali ayni gun '
  'iki kez kosunca 7 slot uretiyordu.';
