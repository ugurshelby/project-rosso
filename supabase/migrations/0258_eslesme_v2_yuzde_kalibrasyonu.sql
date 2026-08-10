-- 0258 — FAZ EŞLEŞME-V2 · FAZ 3: yüzde kalibrasyonu (_affinity_pct_v2)
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md (FAZ 3)
-- Taban: docs/decisions/eslesme-v2-faz1-olcum-tabani.md
--
-- 🔴 NEDEN YENİ FONKSİYON — `_affinity_pct` PAYLAŞILAN.
--    Bugün ÜÇ yüzeyi birden besliyor:
--      get_match_slots · get_incoming_match_requests · get_suggestions
--    Onun `algo_params` anahtarlarını (affinity_x0 / affinity_k)
--    değiştirmek, FAZ 4 daha bitmeden CANLIDAKİ ESKİ MOTORU BOZARDI.
--    Bu yüzden eski fonksiyona ve eski anahtarlara DOKUNULMUYOR;
--    yeni fonksiyon + yeni anahtarlar (affinity_v2_*) yazılıyor.
--
-- 🚫 Bu migration da hiçbir şeyi BAĞLAMAZ. Okuma yüzeyleri FAZ 8'de geçer.

-- ═══════════════════════════════════════════════════════════════════
-- 1. Kalibrasyon parametreleri — ÖLÇÜMLE seçildi, göz kararıyla değil
-- ═══════════════════════════════════════════════════════════════════
-- Yeni skor dağılımı (210 skorlu çift, ölçüldü 2026-08-10):
--   min 0,1426 · p25 0,2760 · MEDYAN 0,3651 · p90 0,6063 · max 0,8627
--
-- x0 = 0,36 → medyan %50'ye oturur.
--
-- k seçimi: üç aday gerçek veriyle sınandı. Kriter "tavana yapışma"
-- DEĞİL (üçünde de 0), asıl kriter GERÇEK çiftlerin test çiftlerinden
-- AYRIŞMASI:
--
--   aday    ugur↔Ferzan  yanki↔Ferzan  ugur↔yanki  test(nazli↔deniz)  fark
--   k=8         98            97           96             92           6
--   k=6         95            93           92             86           9
--   k=4.5       91            87           86             79          12   ✅
--
-- k=4,5 seçildi: gerçek ile test arasında **12 puan** açıyor, k=8'de
-- bu fark 6 puana iniyor. Ayrıca üst uç 91'de kalıyor — %99 gibi bir
-- "mutlak uyum" iddiası taşımıyor, dürüst.
--
-- ⚠ TABAN 5, TAVAN 95: eski fonksiyonun 1/99'undan farklı. Sebep —
--   210 çiftlik havuzun %94'ü test profili içeriyor; bu veriyle "%99
--   uyum" demek ölçümün taşımadığı bir kesinlik iddia etmek olurdu.
INSERT INTO public.algo_params (key, value) VALUES
  ('affinity_v2_x0',  0.36),
  ('affinity_v2_k',   4.5),
  ('affinity_v2_min', 5),
  ('affinity_v2_max', 95)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ═══════════════════════════════════════════════════════════════════
-- 2. _affinity_pct_v2
-- ═══════════════════════════════════════════════════════════════════
-- 🔴 KIRMIZI ÇİZGİ: skor 0 ise NULL döner — "%5 uyum" DEĞİL.
--    Sebep (FAZ 1 tabanı): bugünkü sistemin en büyük yalanı, ortak
--    noktası olmayan 351 çifte ortalama %45 göstermesiydi. NULL,
--    okuma yüzeyine "yüzde gösterme" demenin tek dürüst yolu.
--    Bir sayı döndürseydik — 5 bile olsa — kart yine bir uyum iddia
--    ederdi.
CREATE OR REPLACE FUNCTION public._affinity_pct_v2(p_score real)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN p_score IS NULL OR p_score <= 0 THEN NULL
    ELSE GREATEST(
      COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_v2_min'), 5)::int,
      LEAST(
        COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_v2_max'), 95)::int,
        round(100.0 / (1 + exp(
          -COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_v2_k'), 4.5)::numeric
          * (p_score::numeric - COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_v2_x0'), 0.36)::numeric)
        )))::int
      )
    )
  END;
$$;

COMMENT ON FUNCTION public._affinity_pct_v2(real) IS
  'FAZ ESLESME-V2 yuzde gosterimi. skor=0 -> NULL (yuzde GOSTERILMEZ). '
  'Eski _affinity_pct DOKUNULMADI: o hala uc yuzeyi besliyor.';

-- ═══════════════════════════════════════════════════════════════════
-- 3. NÖBETÇİ — sonuca bakar, parametreye değil (prosrc dersi)
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_sifir_yuzde int;
  v_ferzan int; v_yanki int;
  v_eski_x0 real;
BEGIN
  -- 1) skor=0 olan çift YÜZDE GÖSTERMEMELİ
  SELECT count(*) INTO v_sifir_yuzde
  FROM (
    SELECT a.user_id ua, b.user_id ub
    FROM public.social_profiles a JOIN public.social_profiles b ON a.user_id < b.user_id
    WHERE a.deleted_at IS NULL AND b.deleted_at IS NULL
  ) c
  CROSS JOIN LATERAL public.pair_score_v2(c.ua, c.ub) s
  WHERE s.score = 0 AND public._affinity_pct_v2(s.score) IS NOT NULL;

  IF v_sifir_yuzde > 0 THEN
    RAISE EXCEPTION 'KIRMIZI CIZGI: ortak=0 olan % cift yine de yuzde gosteriyor', v_sifir_yuzde;
  END IF;

  -- 2) FAZ 1 tabanının kırığı GERÇEKTEN kapandı mı?
  --    Eskiden ugur-Ferzan ve ugur-yanki İKİSİ DE %99'du.
  SELECT public._affinity_pct_v2(s.score) INTO v_ferzan
  FROM public.social_profiles a, public.social_profiles b,
       LATERAL public.pair_score_v2(a.user_id, b.user_id) s
  WHERE a.username='ugur' AND b.username='Ferzan';

  SELECT public._affinity_pct_v2(s.score) INTO v_yanki
  FROM public.social_profiles a, public.social_profiles b,
       LATERAL public.pair_score_v2(a.user_id, b.user_id) s
  WHERE a.username='ugur' AND b.username='yanki';

  IF v_ferzan IS NULL OR v_yanki IS NULL OR v_ferzan <= v_yanki THEN
    RAISE EXCEPTION 'AYRIM YOK: ugur-Ferzan=% ugur-yanki=% (911 vs 240 ortak, ayrismali)',
      v_ferzan, v_yanki;
  END IF;

  -- 3) ESKİ fonksiyon bozulmadı mı? (FAZ 4 daha koşmadı, o hala canli)
  SELECT value INTO v_eski_x0 FROM public.algo_params WHERE key='affinity_x0';
  IF v_eski_x0 IS DISTINCT FROM 0.01333::real THEN
    RAISE EXCEPTION 'ESKI KALIBRASYON DEGISMIS: affinity_x0=% (0.01333 olmali)', v_eski_x0;
  END IF;

  RAISE NOTICE 'FAZ 3 nobetci gecti: ugur-Ferzan=%%, ugur-yanki=%% (ayrisiyor)', v_ferzan, v_yanki;
END;
$$;
