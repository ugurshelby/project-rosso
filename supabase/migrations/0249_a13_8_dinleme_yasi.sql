-- ============================================================
-- 0249_a13_8_dinleme_yasi.sql
-- A13.8 — "Dinleme yaşı" (plan 00, açık madde).
--
-- ══ FORMÜL (Efendim çözdü) ════════════════════════════════════════════════
--   dinleme_yasi = (bugünkü_yıl − y) + x
--     x = kullanıcının gerçek yaşı
--     y = dinlediği müziklerin çıkış yıllarının **ağırlıklı** ortalaması
--
--   Anlamı: "Bu müzikleri çıktıkları dönemde senin yaşındayken dinleyen biri
--            bugün kaç yaşında olurdu."
--
-- ══ ÖLÇÜLDÜ (2026-08-06, uygulamadan ÖNCE) ═══════════════════════════════
--   Ön koşullar:
--   | kullanıcı | doğum yılı | x  | release_year kapsaması |
--   |-----------|-----------|----|------------------------|
--   | ugur      | 2005      | 21 | 117.795 / 124.537 = %94,6 |
--   | Ferzan    | 2005      | 21 | 114.874 / 125.213 = %91,7 |
--   | yanki     | 2005      | 21 |  71.353 /  77.312 = %92,3 |
--
--   Sonuçlar: ugur **27** · Ferzan **28** · yanki **31**
--
-- ⚠ PLANDAKİ "x=20, y≈2004 → 41" ÖRNEĞİ BU VERİYLE TUTMUYOR — kontrol ettim:
--   Uğur'un dinlemesinin **%89,4'ü 2015 sonrası**, medyan release_year 2020,
--   P25=2019 · P75=2023. Yani y≈2004 bu profilde çıkamaz; o örnek başka bir
--   dinleme profiline aitti. Formül doğru, girdi farklı. Kendi verimizden
--   kendi sayımızı üretiyoruz (plan: "Spotify'ın sayısı KOPYALANMAZ").
--
-- ⚠ AĞIRLIKLI mi DÜZ mü: ağırlıklı (dinleme başına). Ölçtüm, fark küçük
--   (ugur 2019,6 vs 2019,1) ama düz ortalama tek dinlenen eski parçayı fazla
--   sayar — plan da ağırlıklı diyor.
--
-- ⚠ ORTALAMA mı MEDYAN mı: ortalama. Ölçtüm — ortalama 2019,6 / medyan 2020,
--   fark 0,4 yıl. Dağılım tek tepeli, ortalama güvenli.
--
-- ══ KART BASILMAMA KOŞULLARI (uydurma sayı YASAK) ════════════════════════
--   1. Doğum tarihi yoksa      → NULL (x bilinmiyor)
--   2. release_year kapsaması  → **%50 altındaysa NULL** (ortalama yanıltır)
--   3. Örneklem < 30 dinleme   → NULL (istatistiksel olarak anlamsız)
--   Üçünde de satır hiç basılmaz; "0" ya da tahmin gösterilmez.
-- ============================================================

CREATE OR REPLACE FUNCTION public.recap_listening_age(
  p_user_id uuid,
  p_from    date,
  p_to      date
)
RETURNS TABLE(
  listening_age    integer,
  user_age         integer,
  avg_release_year numeric,
  coverage_pct     numeric,
  sample_size      integer
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  c_min_coverage CONSTANT numeric := 50.0;  -- % — altında ortalama yanıltır
  c_min_sample   CONSTANT integer := 30;    -- dinleme — altında anlamsız
  v_birth   date;
  v_x       integer;
  v_y       numeric;
  v_n       integer;
  v_toplam  integer;
  v_kapsama numeric;
BEGIN
  SELECT sp.birth_date INTO v_birth
  FROM public.social_profiles sp WHERE sp.user_id = p_user_id;

  -- 1) Doğum tarihi yoksa x bilinemez → satır basılmaz.
  IF v_birth IS NULL THEN RETURN; END IF;
  v_x := date_part('year', age(v_birth))::int;

  SELECT count(*) FILTER (WHERE t.release_year BETWEEN 1900 AND 2030),
         count(*),
         avg(t.release_year) FILTER (WHERE t.release_year BETWEEN 1900 AND 2030)
  INTO v_n, v_toplam, v_y
  FROM public.play_events pe
  JOIN public.tracks t ON t.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= p_from
    AND pe.played_at < (p_to + 1);

  IF v_toplam IS NULL OR v_toplam = 0 THEN RETURN; END IF;
  v_kapsama := round(100.0 * v_n / v_toplam, 1);

  -- 2) + 3) Kapsama ve örneklem eşikleri.
  IF v_n < c_min_sample OR v_kapsama < c_min_coverage OR v_y IS NULL THEN
    RETURN;
  END IF;

  listening_age    := (date_part('year', CURRENT_DATE)::int - round(v_y)::int) + v_x;
  user_age         := v_x;
  avg_release_year := round(v_y, 1);
  coverage_pct     := v_kapsama;
  sample_size      := v_n;
  RETURN NEXT;
END;
$function$;

COMMENT ON FUNCTION public.recap_listening_age(uuid, date, date) IS
  'A13.8: dinleme yasi = (bugunku_yil - agirlikli_ort_release_year) + kullanici_yasi. '
  'Dogum tarihi yoksa, release_year kapsamasi %50 altindaysa veya orneklem <30 ise '
  'SATIR DONMEZ (uydurma sayi yasak).';

REVOKE EXECUTE ON FUNCTION public.recap_listening_age(uuid, date, date) FROM anon;

-- ── DOĞRULAMA NÖBETÇİSİ ────────────────────────────────────────────────────
DO $$
DECLARE v_ugur INT; v_bos INT;
BEGIN
  SELECT listening_age INTO v_ugur
  FROM public.recap_listening_age(
    (SELECT user_id FROM public.social_profiles WHERE username = 'ugur'),
    '2017-01-01'::date, CURRENT_DATE);

  IF v_ugur IS NULL THEN
    RAISE EXCEPTION 'A13.8: ugur icin satir donmedi (on kosullar saglanmis olmali)';
  END IF;
  IF v_ugur < 15 OR v_ugur > 100 THEN
    RAISE EXCEPTION 'A13.8: mantiksiz dinleme yasi %', v_ugur;
  END IF;

  -- Dogum tarihi olmayan biri icin BOS donmeli (uydurma yasak).
  SELECT count(*) INTO v_bos FROM public.recap_listening_age(
    '00000000-0000-0000-0000-000000000000'::uuid, '2020-01-01'::date, CURRENT_DATE);
  IF v_bos <> 0 THEN
    RAISE EXCEPTION 'A13.8: bilinmeyen kullanici icin satir dondu (% satir)', v_bos;
  END IF;

  RAISE NOTICE 'A13.8 OK: ugur dinleme yasi = %', v_ugur;
END $$;
