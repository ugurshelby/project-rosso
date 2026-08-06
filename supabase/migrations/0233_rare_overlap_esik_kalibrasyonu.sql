-- ============================================================
-- 0233_rare_overlap_esik_kalibrasyonu.sql
-- Plan 10 FAZ 9 (3/4) — nadir kulvarı eşiği PERCENTILE ile çalışmıyor.
--
-- ⚠ ÖLÇÜLEN KIRIK (0232 uygulandıktan hemen sonra, 2026-08-06):
--   `idf >= percentile_cont(0.75)` eşiği ile POZİTİF skor alan çift sayısı: 0.
--   P50'de de 0, P25'te de 0. Yalnız P0'da (eşiksiz) 528 çift pozitif.
--
--   Kök neden — IDF DAĞILIMI BASIK:
--     2.917 sanatçının 2.343'ü TEK dinleyicili
--     → P25 = P50 = P75 = P100 = 2,8622 (sabit!)
--     → "idf >= P75" demek "yalnız tek kişinin dinlediği sanatçılar" demek
--     → tanım gereği HİÇBİR çift kesişemez (ortak olmak >=2 dinleyici ister)
--
--   ⚠ DERS: percentile eşiği, dağılımı basık bir metrikte ANLAMSIZ. Eşik
--   doğrudan ölçülebilir bir büyüklükten (listener_count) seçilmeli.
--
-- ══ EŞİK KALİBRASYONU (ölçüldü, tahmin değil) ══════════════════════════════
--
--   üst sınır | pozitif çift | ort. ortak | uygun sanatçı
--   ----------|--------------|------------|---------------
--        5    |      29      |    1,0     |     385        ← havuz çok dar
--       10    |     402      |    5,1     |     455
--   >>  17    |     512      |   15,6     |     528        ← SEÇİLDİ
--       34    |     528      |   40,0     |     574        ← "nadir" anlamını yitirir
--
--   17 = kullanıcıların YARISI. Alt sınır 2 (ortak olabilmenin şartı).
--   Oran olarak yazılıyor ki topluluk büyüdükçe kendini korusun.
-- ============================================================

CREATE OR REPLACE FUNCTION public.rare_overlap_raw(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  WITH sinir AS (
    -- Nadirlik penceresi: en az 2 kişi (ortak olabilsin), en fazla kullanıcıların
    -- YARISI (daha yaygını "nadir" değildir). Oran → topluluk büyüdükçe ölçekler.
    SELECT 2 AS alt,
           GREATEST(2, ceil((SELECT count(DISTINCT user_id) FROM public.user_track_weights) / 2.0))::int AS ust
  ),
  uygun AS (
    SELECT ai.artist, ai.idf
    FROM public.artist_idf ai CROSS JOIN sinir s
    WHERE ai.listener_count BETWEEN s.alt AND s.ust
  ),
  na AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id = a), 0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id = a GROUP BY w.artist
  ),
  nb AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id = b), 0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id = b GROUP BY w.artist
  ),
  pay AS (
    SELECT COALESCE(sum(u.idf * u.idf * na.nw * nb.nw), 0) AS v
    FROM na JOIN nb USING (artist) JOIN uygun u USING (artist)
  ),
  norm AS (
    SELECT
      sqrt(COALESCE((SELECT sum(u.idf*u.idf*na.nw*na.nw) FROM na JOIN uygun u USING (artist)), 0)) AS la,
      sqrt(COALESCE((SELECT sum(u.idf*u.idf*nb.nw*nb.nw) FROM nb JOIN uygun u USING (artist)), 0)) AS lb
  )
  SELECT COALESCE((SELECT v FROM pay) / NULLIF((SELECT la*lb FROM norm), 0), 0)::real;
$$;

COMMENT ON FUNCTION public.rare_overlap_raw(uuid, uuid) IS
  'Plan 10 FAZ 9: IDF-agirlikli kosinus [0,1]. Nadirlik penceresi listener_count '
  'in [2, kullanici/2] — percentile esigi kullanilamaz cunku IDF dagilimi basik '
  '(2917 sanatcinin 2343u tek dinleyicili, P25=P50=P75). Olculdu 2026-08-06.';

REVOKE EXECUTE ON FUNCTION public.rare_overlap_raw(uuid, uuid) FROM anon;

DO $$
DECLARE v_poz INT; v_max REAL; v_ort NUMERIC;
BEGIN
  SELECT count(*) FILTER (WHERE r > 0), max(r), round(avg(r) FILTER (WHERE r > 0)::numeric, 4)
  INTO v_poz, v_max, v_ort
  FROM (
    SELECT public.rare_overlap_raw(a.user_id, b.user_id) AS r
    FROM public.social_profiles a, public.social_profiles b
    WHERE a.user_id < b.user_id AND a.is_discoverable AND b.is_discoverable
  ) t;

  IF v_poz < 200 THEN
    RAISE EXCEPTION 'FAZ9: yalniz % cift pozitif rare skoru aliyor (>=200 bekleniyor)', v_poz;
  END IF;
  -- Kosinüs [0,1] sınırlı olmalı — eski formül sınırsızdı (6,7'ye kadar çıkmıştı)
  IF v_max > 1.0001 THEN
    RAISE EXCEPTION 'FAZ9: rare skoru 1i asti (%) — kosinus degil', v_max;
  END IF;

  RAISE NOTICE 'FAZ9 OK: % pozitif cift, max %, ortalama %', v_poz, v_max, v_ort;
END $$;
