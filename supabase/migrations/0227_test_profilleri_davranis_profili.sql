-- ============================================================
-- 0227_test_profilleri_davranis_profili.sql
-- Plan 10 FAZ 5b — test profillerinin DAVRANIS profilini Efendim'in cevresine tasi.
--
-- ⚠ OLCULEN KIRIK (2026-08-06): /discover (Kesfet) sayfasi Efendim'e BOS donuyordu.
--   get_suggestions iki kaynaktan besleniyor:
--     1. Sosyal cevre (takip ettiginin takip ettigi) -> 0 aday (henuz yok, normal)
--     2. Zit kutup -> behavior_similarity >= 0.85 sarti
--   Olculdu: Ugur'un 13 adayinin EN IYISI 0.776. Hicbiri esigi gecmiyor -> 0 satir.
--
--   Kok neden esik DEGIL: 561 ciftin 391'i (>%69) 0.85'i geciyor, medyan 0.945.
--   Sorun Ugur'un profilinin fixture'lara UZAK olmasi:
--     Ugur:  shuffle 0.827 · completion 0.587
--     test:  shuffle 0.30-0.40 · completion 0.15-0.20
--   Iki eksende ~0.45 fark -> benzerlik 0.78'de tavan yapiyor.
--
--   Efendim'in karari: "Test profillerini benim profilime gore tasarlamamiz
--   lazim, eslesmeleri benim ustumden test ediyoruz." Cozum fixture verisini
--   Efendim'in cevresine tasimak; esigi dusurmek gercek kullanicilarda yanlis
--   eslesme uretirdi.
--
-- ⚠ KADEMELI: yakin profiller Efendim'e cok benzer, uzaklar makul uzaklikta —
--   boylece SIRALAMA test edilebilir kalir.
-- ============================================================

WITH ugur AS (
  SELECT t.intentionality AS i, t.shuffle_reliance AS s,
         t.completion_loyalty AS c, t.exploration_rate AS e
  FROM public.user_taste_profile t
  JOIN public.social_profiles sp ON sp.user_id = t.user_id
  WHERE sp.username = 'ugur'
),
-- Her profil icin Efendim'den ne kadar SAPACAGI (dort eksende toplam fark/4).
sapma AS (
  SELECT * FROM (VALUES
    ('selin_arslan', 0.030), ('melis_ozturk', 0.045), ('zeynep_koc',   0.055),
    ('gizem_turk',   0.075), ('defne_yildiz', 0.085), ('pelin_kurt',   0.095),
    ('nisa_erol',    0.105), ('sude_aydin',   0.120), ('aylin_demir',  0.130),
    ('irem_bulut',   0.140), ('nazli_kara',   0.150), ('deniz_ozkan',  0.165),
    ('elif_sahin',   0.180)
  ) AS t(username, d)
)
UPDATE public.user_taste_profile tp
SET
  -- Sapma dort eksene DAGITILIR; yon hash'ten gelir (deterministik).
  -- clamp 0..1 sart: negatif/1 ustu deger davranis skorunu bozar.
  intentionality = LEAST(1, GREATEST(0, u.i +
    CASE WHEN (('x'||substr(md5(s.username||'i'),1,2))::bit(8)::int % 2)=0 THEN s.d ELSE -s.d END)),
  shuffle_reliance = LEAST(1, GREATEST(0, u.s +
    CASE WHEN (('x'||substr(md5(s.username||'s'),1,2))::bit(8)::int % 2)=0 THEN s.d ELSE -s.d END)),
  completion_loyalty = LEAST(1, GREATEST(0, u.c +
    CASE WHEN (('x'||substr(md5(s.username||'c'),1,2))::bit(8)::int % 2)=0 THEN s.d ELSE -s.d END)),
  exploration_rate = LEAST(1, GREATEST(0, u.e +
    CASE WHEN (('x'||substr(md5(s.username||'e'),1,2))::bit(8)::int % 2)=0 THEN s.d ELSE -s.d END)),
  updated_at = now()
FROM sapma s, ugur u, public.social_profiles sp
WHERE sp.username::text = s.username
  AND tp.user_id = sp.user_id
  AND public._is_test_profile(tp.user_id);

DO $$
DECLARE
  v_ugur    UUID;
  v_gecen   INT;
BEGIN
  SELECT user_id INTO v_ugur FROM public.social_profiles WHERE username='ugur';

  SELECT count(*) INTO v_gecen
  FROM public.social_profiles sp
  WHERE sp.gender='female' AND public._is_test_profile(sp.user_id)
    AND public.behavior_similarity(v_ugur, sp.user_id) >= 0.85;

  IF v_gecen < 6 THEN
    RAISE EXCEPTION 'FAZ5b: yalniz % aday 0.85 esigini geciyor — Kesfet hala bos kalir', v_gecen;
  END IF;
  RAISE NOTICE 'FAZ5b OK: % aday esigi geciyor', v_gecen;
END $$;
