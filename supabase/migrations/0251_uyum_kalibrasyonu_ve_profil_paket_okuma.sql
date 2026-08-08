-- 0251 — Efendim'in canli testinde cikan 2 kirik
--
-- KIRIK A: Kesif ve Eslesme Istekleri'nde uyum HERKESTE %1 gorunuyordu.
-- KIRIK B: Baskasinin profilinde "Dinleme" karti "— dakika", zengin kartlar bos.
--
-- ==========================================================================
-- KIRIK A — _affinity_pct YANLIS OLCEGE KALIBREYDI
-- ==========================================================================
-- İki ayri skor olcegi var ve karistirilmis:
--
--   HAM       public.pair_match_score().raw_score   — mutlak, cok kucuk
--   NORMALIZE match_daily_slots.raw_score           — havuz ici kuantil (0239)
--
-- _affinity_pct x0=0.1515 ile NORMALIZE olcege kalibreydi. Ama uc okuma
-- yuzeyi de HAM skoru besliyor:
--   get_match_slots             -> pm.raw_score  (0239 O5'te ben bagladim)
--   get_incoming_match_requests -> pm.raw_score  (0247'de ben bagladim)
--   get_suggestions             -> pair_match_score / genre_contrast_raw
--
-- Ham skorlarin TAMAMI x0'in cok altinda kaldigi icin sigmoid tabana yapisti
-- ve herkes %1 cikti. Olculdu (317 aday cifti, son 30 gun):
--
--   HAM       min 0.00295 · p10 0.00441 · p50 0.01333 · p90 0.05284 · max 0.07489
--   NORMALIZE min 0.1375   ·             p50 0.3667   ·               max 0.7140
--
--   Ayni veriyle ortalama gosterim:  HAM %1,6   vs   NORMALIZE %91,8
--
-- COZUM: fonksiyon govdesine DOKUNMUYORUZ — kalibrasyon zaten algo_params'ta.
-- Parametreleri HAM olcege tasiyoruz. Boylece Oneri sekmesi de duzelir; orada
-- match_daily_slots kaydi YOK, yani "normalize skoru oku" cozumu oraya ulasmazdi.
--
-- Kalibrasyon: x0 = ham medyan, k = ln(9)/(p90 - p50) => p90 ~ %90.
--   x0 = 0.01333
--   k  = ln(9)/(0.05284-0.01333) = 55.61
--
-- Uc aday gercek veriyle sinandi (317 cift):
--   k=55.61  -> min 36 · MEDYAN 50 · max 97 · tavana yapisan  8   ✅ secildi
--   k=100    -> min 26 · medyan 56 · max 100 · tavana yapisan 42
--   k=150.97 -> min 17 · medyan 56 · max 100 · tavana yapisan 53
--
-- Alt ucun 36'da kalmasi KASITLI: ham skorlar dar bir bantta topluyor, sifira
-- kadar germek gercekte olmayan bir ayrimi varmis gibi gosterirdi.
UPDATE public.algo_params SET value = 0.01333 WHERE key = 'affinity_x0';
UPDATE public.algo_params SET value = 55.61   WHERE key = 'affinity_k';

DO $$
DECLARE v_x0 REAL; v_k REAL; v_medyan INT;
BEGIN
  SELECT value INTO v_x0 FROM public.algo_params WHERE key='affinity_x0';
  SELECT value INTO v_k  FROM public.algo_params WHERE key='affinity_k';
  IF v_x0 IS DISTINCT FROM 0.01333::real OR v_k IS DISTINCT FROM 55.61::real THEN
    RAISE EXCEPTION 'A: kalibrasyon yazilmadi (x0=%, k=%)', v_x0, v_k;
  END IF;

  -- Nobetci BAGIMSIZ olculmeli: parametreyi degil, SONUCU sina.
  -- (prosrc dersi: duzeltmeyle ayni olcuyu kullanan nobetci hatayi goremez.)
  SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY p)::int INTO v_medyan
  FROM (
    SELECT public._affinity_pct(pm.raw_score, NULL, NULL) AS p
    FROM (SELECT DISTINCT user_id AS a, candidate_id AS b
          FROM public.match_daily_slots
          WHERE batch_date >= public.rosso_bugun() - 30) c
    CROSS JOIN LATERAL public.pair_match_score(c.a, c.b) pm
  ) q;

  IF v_medyan IS NULL OR v_medyan < 35 OR v_medyan > 65 THEN
    RAISE EXCEPTION 'A: gosterilen medyan makul degil: %', v_medyan;
  END IF;
  RAISE NOTICE 'A OK — gosterilen uyum medyani: %', v_medyan;
END $$;

-- ==========================================================================
-- KIRIK B — PAKET TABLOLARI YALNIZ SAHIBINE ACIKTI
-- ==========================================================================
-- 2026-08-06'da profil sablonunu birlestirdim: kartlarin `isSelf &&` kapisini
-- kaldirdim. Ama KART GORUNURLUGUNU actim, VERI YOLUNU acmadim.
--
--   user_stats_pkg  RLS: user_id = auth.uid()
--   user_taste_pkg  RLS: user_id = auth.uid()
--
-- Sonuc: baskasinin profilinde sorgu BOS donuyor, kart "—" gosteriyor.
-- Veri aslinda VAR (olculdu): defne_yildiz 39.724.814 ms · 130 sanatci · 237 sarki.
--
-- Bu "yazliyor ama okunmuyor"un kardesi: veri var, okuyucu var, YETKI yok.
-- build/test/lint/type-check hicbirini yakalamaz — sahibi olarak bakinca calisir.
--
-- ⚠ GIZLILIK SINIRI: paketlerin TAMAMI acilmaz. Profil kartlarinin ihtiyaci olan
-- alanlar zaten toplu/turetilmis (toplam dakika, benzersiz sayilar, tur listesi).
-- Ham dinleme gecmisi ya da sarki bazli agirlik ACILMAZ. Bu yuzden tabloya genis
-- SELECT policy'si vermek yerine, yalniz gereken alanlari donen SECURITY DEFINER
-- bir RPC ekliyoruz — yuzey dar kalir, ileride alan eklemek bilincli karar olur.
CREATE OR REPLACE FUNCTION public.get_public_profile_stats(p_user_id uuid)
RETURNS TABLE(
  listening_minutes_1y integer,
  unique_artists       integer,
  unique_tracks        integer,
  genres               jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_me UUID := auth.uid();
BEGIN
  -- Anonim erisim yok: profil yuzeyleri oturum ister.
  IF v_me IS NULL THEN RETURN; END IF;

  -- Engelli ciftlerde veri sizmaz (kendi profilim haric).
  IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;

  -- Profili gizli olanin paketi de gizlidir (kendisi haric).
  IF p_user_id <> v_me AND NOT EXISTS (
       SELECT 1 FROM public.social_profiles sp
       WHERE sp.user_id = p_user_id AND sp.is_discoverable
     ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    CASE WHEN (s.payload->>'total_ms_1y') ~ '^[0-9]+$'
         THEN round((s.payload->>'total_ms_1y')::numeric / 60000.0)::int
         ELSE NULL END,
    NULLIF(s.payload->>'unique_artists','')::int,
    NULLIF(s.payload->>'unique_tracks','')::int,
    COALESCE(s.payload->'genres', '[]'::jsonb)
  FROM public.user_stats_pkg s
  WHERE s.user_id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_profile_stats(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_public_profile_stats(uuid) TO authenticated, service_role;

DO $$
DECLARE v_acl TEXT;
BEGIN
  SELECT array_to_string(proacl, ',') INTO v_acl
  FROM pg_proc WHERE proname='get_public_profile_stats' AND pronamespace='public'::regnamespace;

  -- ACL'de bastaki ADSIZ girdi PUBLIC demektir ("=X/postgres"). 0250'de bu
  -- tuzaga dusmustuk: REVOKE ... FROM anon, PUBLIC mirasini kaldirmaz.
  IF v_acl LIKE '%,=X/%' OR v_acl LIKE '=X/%' THEN
    RAISE EXCEPTION 'B: fonksiyon hala PUBLIC''e acik: %', v_acl;
  END IF;
  IF v_acl NOT LIKE '%authenticated=X%' THEN
    RAISE EXCEPTION 'B: authenticated yetkisi yok: %', v_acl;
  END IF;
  RAISE NOTICE 'B OK — acl: %', v_acl;
END $$;
