-- ============================================================
-- 0246_d4_sogutma_d5_pas_sinyali.sql
-- Plan 10 teknik borcu: D4 (tekrar gosterim sogumasi) + D5 (pas sinyali).
--
-- ⚠ TEK MIGRATION'DA BIRLESTIRILDI: ikisi de `build_match_batch`in AYNI
--   skor katmanina dokunuyor. Ayri ayri yazmak fonksiyonu iki kez bastan
--   yazmak demekti; ikinci yazim birincisini sessizce ezerdi.
--
-- ══ D4 — TEKRAR GOSTERIM SOGUMASI ═════════════════════════════════════════
-- ÖLÇÜLDÜ (2026-08-06): 315 ciftin 113'u birden fazla gun gosterilmis,
--   biri **24 gun** ust uste — ve 113'unun HEPSI hala 'active' (hicbirinde
--   aksiyon yok). Yani kullanici ayni yuzu tekrar tekrar goruyor, umursamiyor,
--   sistem yine gosteriyor.
--
-- ⚠ SERT DISLAMA REDDEDILDI — ÖLÇÜMLE:
--   En dar havuz **13 kisi**, gunde 5 slot gerekiyor. "Son 7 gun gosterileni
--   tamamen disla" kurali Efendim'in havuzunda bugun 13 -> **8** birakiyor.
--   Bugun yetiyor ama birkac gun ust uste kosunca havuz tukenir ve kullanici
--   BOS EKRAN gorur. Dar havuzda sert dislama = kendi kendini yiyen kural.
--
--   SECILEN: **yumusak ceza**. Aday havuzda KALIR, skoru gecici duser.
--   Havuz genisse dogal olarak geri plana atilir; havuz darsa yine de gelir
--   (bos ekrandan iyidir). Ceza gun gectikce erir.
--
--   ceza_carpani = 1 - 0.45 * exp(-(gun_farki - 1) / 3.0)
--     dun gosterildi   (fark 1) -> 0.550  (en agir)
--     3 gun once       (fark 3) -> 0.769
--     7 gun once       (fark 7) -> 0.939
--     14 gun once      (fark 14)-> 0.991  (pratikte yok)
--   Yalniz **en son** gosterim gunu sayilir (24 kez gosterilmek 1 kez
--   gosterilmekten daha agir cezalandirilmaz — amac tazelik, ceza degil).
--
-- ══ D5 — PAS SINYALI SKORA DONSUN ════════════════════════════════════════
-- Mevcut davranis: pas gecilen aday `NOT EXISTS match_passes` ile TAMAMEN
--   dislaniyor. Sinyal orada kaliyor, skora hic donmuyor.
--
-- ⚠ ÖLÇÜLDÜ: `match_passes` su an **0 kayit** (0244 sifirlamasi temizledi).
--   Yani D5'in etkisi BUGUN OLCULEMEZ. Mekanizma kuruluyor, Efendim test
--   ederken veri uretecek. Bu bilincli bir kabul, atlanmis bir dogrulama degil.
--
--   Pas gecilen adayin KENDISI dislanmaya devam eder (davranis degismedi).
--   Yeni olan: pas gecilen adaylara **benzeyen** adaylar da geri plana duser.
--   Benzerlik olcusu `behavior_similarity` — zaten hesaplanmis, ek maliyet yok.
--
--   pas_carpani = 1 - 0.30 * (pas gecilenlere en yuksek benzerlik, 0.80 uzeri)
--   Esik 0.80: `get_suggestions` ile ayni kalibrasyon (P75 = 0,807). Altindaki
--   benzerlik "ayni tip" saymak icin zayif; ceza uygulanmaz.
--
-- ⚠ CARPANLAR NEDEN KUANTILDEN SONRA UYGULANIR:
--   Kuantil normalizasyon `rank()` tabanli — ham skora carpan uygulasak
--   siralama DEGISMEZDI (monoton donusum rank'i korur). Ceza ancak
--   normalize edilmis [0,1] skorda anlam kazanir.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_match_batch(p_user_id uuid, p_date date DEFAULT CURRENT_DATE)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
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
  -- D4: sogutma parametreleri
  c_sogutma_derinlik CONSTANT REAL := 0.45;  -- en agir ceza (dun gosterilen)
  c_sogutma_yarilanma CONSTANT REAL := 3.0;  -- gun cinsinden erime hizi
  -- D5: pas sinyali parametreleri
  c_pas_derinlik CONSTANT REAL := 0.30;
  c_pas_esik     CONSTANT REAL := 0.80;      -- get_suggestions ile ayni (P75)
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

  -- ⚠ IDEMPOTENTLIK: yalniz dokunulmamis ('active') slotlari temizle.
  -- Kullanici istek gonderdiyse veya eslestiyse o satir KORUNUR.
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
    -- Esik HAM skorda (0225): "gercekten bir ortaklik var mi?"
    SELECT * FROM raw_scores
    WHERE now_raw > 0 OR ever_raw > 0 OR rare_raw > 0
  ),
  havuz AS (SELECT count(*)::int AS n, max(now_raw) AS nh, max(ever_raw) AS eh, max(rare_raw) AS rh FROM esikli),
  normalized AS (
    -- ⚠ KUANTIL (eski: raw/hi). Aykiri adaya bagisik, uc kulvar karsilastirilabilir.
    SELECT e.cand, e.shared_rare, e.now_raw, e.ever_raw, e.rare_raw,
      (rank() OVER (ORDER BY e.now_raw))::real  / ((SELECT n FROM havuz) + 1) AS now_s,
      (rank() OVER (ORDER BY e.ever_raw))::real / ((SELECT n FROM havuz) + 1) AS ever_s,
      (rank() OVER (ORDER BY e.rare_raw))::real / ((SELECT n FROM havuz) + 1) AS rare_s
    FROM esikli e
  ),
  -- ══ D4: son gosterimden bu yana gecen gun -> yumusak ceza ═══════════════
  -- ⚠ Yalniz EN SON gosterim sayilir. 24 kez gosterilmis aday, 1 kez
  --   gosterilmis adaydan daha agir cezalandirilmaz — amac TAZELIK.
  sogutma AS (
    SELECT n.cand,
      COALESCE(
        1.0 - c_sogutma_derinlik * exp(
          -(GREATEST(1, (p_date - (SELECT max(ms.batch_date)
                                   FROM public.match_daily_slots ms
                                   WHERE ms.user_id = p_user_id
                                     AND ms.candidate_id = n.cand
                                     AND ms.batch_date < p_date)))::real - 1.0)
          / c_sogutma_yarilanma
        ), 1.0)::real AS carpan
    FROM normalized n
  ),
  -- ══ D5: pas gecilenlere benzerlik -> yumusak ceza ════════════════════════
  -- ⚠ Pas gecilenin KENDISI zaten candidates'ta dislandi. Buradaki ceza,
  --   pas gecilenlere BENZEYEN adaylar icin.
  pas_cezasi AS (
    SELECT n.cand,
      COALESCE(
        1.0 - c_pas_derinlik * GREATEST(0.0, (
          SELECT max(public.behavior_similarity(n.cand, mp.passed_id))
          FROM public.match_passes mp
          WHERE mp.user_id = p_user_id
        ) - c_pas_esik) / (1.0 - c_pas_esik),
        1.0)::real AS carpan
    FROM normalized n
  ),
  cezali AS (
    SELECT n.cand, n.shared_rare, n.now_raw, n.ever_raw, n.rare_raw,
           n.now_s  * s.carpan * pc.carpan AS now_s,
           n.ever_s * s.carpan * pc.carpan AS ever_s,
           n.rare_s * s.carpan * pc.carpan AS rare_s
    FROM normalized n
    JOIN sogutma s     ON s.cand  = n.cand
    JOIN pas_cezasi pc ON pc.cand = n.cand
  ),
  scored AS (
    SELECT c.*, sorted.v1 AS best_s, sorted.v2 AS second_s,
      CASE
        WHEN c.now_s >= c.ever_s AND c.now_s >= c.rare_s THEN 'now'
        WHEN c.ever_s >= c.rare_s THEN 'evergreen'
        ELSE 'rare'
      END AS m_type
    FROM cezali c
    CROSS JOIN LATERAL (
      SELECT a[1] AS v1, a[2] AS v2
      FROM (SELECT array_agg(v ORDER BY v DESC) AS a
            FROM unnest(ARRAY[c.now_s, c.ever_s, c.rare_s]) v) t
    ) sorted
  ),
  -- ⚠ KULVAR KOTASI (D3): her kulvarin en iyisi garanti, kalan serbest yarisir.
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
$function$;

COMMENT ON FUNCTION public.build_match_batch(uuid, date) IS
  'Plan 10 D4+D5: tekrar gosterim sogumasi (uslu erime) + pas sinyali (benzerlik cezasi). '
  'Ikisi de YUMUSAK carpan — aday havuzda kalir, skoru duser. Sert dislama olculerek '
  'reddedildi: en dar havuz 13 kisi, gunde 5 slot gerekiyor, sert kural havuzu tuketir.';

REVOKE EXECUTE ON FUNCTION public.build_match_batch(uuid, date) FROM anon;
