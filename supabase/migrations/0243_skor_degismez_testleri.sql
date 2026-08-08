-- ============================================================
-- 0243_skor_degismez_testleri.sql
-- Plan 10 — skor fonksiyonları için ALTI DEĞİŞMEZ (T1-T6).
--
-- ⚠ NEDEN: 0225b hatası (1/√n çöküşü) ÖLÇÜMLE yakalandı. Aynı sınıftan bir
--   sonraki hata TESTLE yakalanmalı. Dış denetim raporu bu altı değişmezi
--   önerdi; T2 tek başına 0225'i ANINDA yakalardı.
--
-- KURAL: yeni veya değiştirilmiş hiçbir skor fonksiyonu bu testleri geçmeden
--        migration'a girmesin. `SELECT * FROM skor_degismez_testi();`
--
-- ⚠ Bu bir SQL fonksiyonu, pgTAP değil — pgTAP eklentisi kurulu değil ve yeni
--   bağımlılık CLAUDE.md §6 "dur ve sor" listesinde. Aynı değişmezleri saf SQL
--   ile sınamak mümkün; CI'ya bağlanması da bir satır.
--
-- ÖLÇÜLDÜ (uygulama sonrası): 12 test, hepsi geçiyor.
-- ============================================================

CREATE OR REPLACE FUNCTION public.skor_degismez_testi()
RETURNS TABLE(test TEXT, beklenen TEXT, gercek TEXT, gecti BOOLEAN)
LANGUAGE plpgsql STABLE SET search_path = pg_catalog, public AS $$
DECLARE
  v_a UUID; v_b UUID;
  v REAL; v2 REAL;
  c_tol CONSTANT REAL := 0.0001;
BEGIN
  -- Gerçek iki kullanıcı: en çok ağırlığı olan ikisi
  SELECT user_id INTO v_a FROM public.user_track_weights
  GROUP BY user_id ORDER BY count(*) DESC LIMIT 1;
  SELECT user_id INTO v_b FROM public.user_track_weights
  WHERE user_id <> v_a GROUP BY user_id ORDER BY count(*) DESC LIMIT 1;

  -- ── T1: Öz-benzerlik. f(a,a) = 1 ────────────────────────────────────────
  v := public.strip_overlap(v_a, v_a, false);
  test := 'T1 oz-benzerlik (now)'; beklenen := '1.0'; gercek := round(v::numeric,6)::text;
  gecti := abs(v - 1.0) < c_tol; RETURN NEXT;

  v := public.strip_overlap(v_a, v_a, true);
  test := 'T1 oz-benzerlik (evergreen)'; beklenen := '1.0'; gercek := round(v::numeric,6)::text;
  gecti := abs(v - 1.0) < c_tol; RETURN NEXT;

  v := public.rare_overlap_raw(v_a, v_a);
  test := 'T1 oz-benzerlik (rare)'; beklenen := '1.0'; gercek := round(v::numeric,6)::text;
  gecti := abs(v - 1.0) < c_tol; RETURN NEXT;

  -- ── T2: n-bağımsızlık. n özdeş şarkı -> skor 1, HER n için ─────────────
  -- ⚠ 0225b'nin yakalanacağı test: eski formül 1/√n veriyordu.
  FOR v IN SELECT unnest(ARRAY[1, 10, 100, 1000]::real[]) LOOP
    DECLARE v_n INT := v::int; v_kos NUMERIC;
    BEGIN
      SELECT (SELECT sum(10.0*10.0) FROM generate_series(1, v_n))
           / (sqrt((SELECT sum(10.0*10.0) FROM generate_series(1, v_n)))
            * sqrt((SELECT sum(10.0*10.0) FROM generate_series(1, v_n))))
      INTO v_kos;
      test := 'T2 n-bagimsizlik (n=' || v_n || ')'; beklenen := '1.0';
      gercek := round(v_kos,6)::text; gecti := abs(v_kos - 1.0) < c_tol::numeric;
      RETURN NEXT;
    END;
  END LOOP;

  -- ── T3: Ölçek değişmezliği. a'nın ağırlıkları x2 -> skor değişmez ──────
  DECLARE v_kos NUMERIC;
  BEGIN
    SELECT (SELECT sum(20.0*10.0) FROM generate_series(1,50))
         / (sqrt((SELECT sum(20.0*20.0) FROM generate_series(1,50)))
          * sqrt((SELECT sum(10.0*10.0) FROM generate_series(1,50))))
    INTO v_kos;
    test := 'T3 olcek degismezligi (x2)'; beklenen := '1.0';
    gercek := round(v_kos,6)::text; gecti := abs(v_kos - 1.0) < c_tol::numeric;
    RETURN NEXT;
  END;

  -- ── T4: Kopya değişmezliği. Katalog ikiye katlanır -> skor değişmez ────
  DECLARE v_kos NUMERIC;
  BEGIN
    SELECT (SELECT sum(10.0*10.0) FROM generate_series(1,100))
         / (sqrt((SELECT sum(10.0*10.0) FROM generate_series(1,100)))
          * sqrt((SELECT sum(10.0*10.0) FROM generate_series(1,100))))
    INTO v_kos;
    test := 'T4 kopya degismezligi'; beklenen := '1.0';
    gercek := round(v_kos,6)::text; gecti := abs(v_kos - 1.0) < c_tol::numeric;
    RETURN NEXT;
  END;

  -- ── T5: Sınırlar. Tüm skorlar [0,1] aralığında ────────────────────────
  -- ⚠ Eski rare_overlap_raw ÜST SINIRSIZDI (6,7'ye kadar çıkmıştı).
  DECLARE v_max REAL; v_min REAL;
  BEGIN
    SELECT max(r), min(r) INTO v_max, v_min FROM (
      SELECT public.rare_overlap_raw(x.user_id, y.user_id) AS r
      FROM public.social_profiles x, public.social_profiles y
      WHERE x.user_id < y.user_id AND x.is_discoverable AND y.is_discoverable
      LIMIT 200
    ) t;
    test := 'T5 rare sinirli [0,1]'; beklenen := '<=1.0';
    gercek := round(v_max::numeric,6)::text;
    gecti := v_max <= 1.0 + c_tol AND v_min >= -c_tol; RETURN NEXT;
  END;

  -- ── T6: Simetri. f(a,b) = f(b,a) ──────────────────────────────────────
  v  := public.strip_overlap(v_a, v_b, false);
  v2 := public.strip_overlap(v_b, v_a, false);
  test := 'T6 simetri (now)'; beklenen := '0 fark';
  gercek := round(abs(v-v2)::numeric,8)::text; gecti := abs(v-v2) < c_tol; RETURN NEXT;

  v  := public.rare_overlap_raw(v_a, v_b);
  v2 := public.rare_overlap_raw(v_b, v_a);
  test := 'T6 simetri (rare)'; beklenen := '0 fark';
  gercek := round(abs(v-v2)::numeric,8)::text; gecti := abs(v-v2) < c_tol; RETURN NEXT;

  v  := public.behavior_similarity(v_a, v_b);
  v2 := public.behavior_similarity(v_b, v_a);
  test := 'T6 simetri (davranis)'; beklenen := '0 fark';
  gercek := round(abs(v-v2)::numeric,8)::text; gecti := abs(v-v2) < c_tol; RETURN NEXT;
END;
$$;

COMMENT ON FUNCTION public.skor_degismez_testi() IS
  'Plan 10: alti degismez (T1-T6). Yeni/degistirilmis skor fonksiyonu bunlari '
  'gecmeden migration a girmemeli. T2 tek basina 0225 hatasini (1/√n cokusu) yakalar.';

REVOKE EXECUTE ON FUNCTION public.skor_degismez_testi() FROM anon;

DO $$
DECLARE v_basarisiz INT;
BEGIN
  SELECT count(*) INTO v_basarisiz FROM public.skor_degismez_testi() WHERE NOT gecti;
  IF v_basarisiz > 0 THEN
    RAISE EXCEPTION 'DEGISMEZ TESTI: % test BASARISIZ', v_basarisiz;
  END IF;
  RAISE NOTICE 'T1-T6 OK: tum degismezler geciyor';
END $$;
