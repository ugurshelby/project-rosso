-- ============================================================
-- 0231_artist_idf_view.sql
-- Plan 10 FAZ 9 (1/4) — sanatçı IDF (ters doküman frekansı) materialized view.
--
-- ⚠ NEDEN SANATÇI DÜZEYİ, ŞARKI DEĞİL (ölçüldü 2026-08-06):
--   şarkı:   6.375 farklı, 5.233'ü TEK kişilik, 10+ kişinin dinlediği SIFIR
--            → idf neredeyse sabit, ayrım gücü yok (K4 bu yüzden ERTELENDİ)
--   sanatçı: 2.917 farklı, 141'ini 10+ kişi dinliyor, en yaygını 31 kişi
--            → idf aralığı 0,724 – 2,890 (4 kat ayrım) ANLAMLI
--
--   Bu yüzden IDF önce SANATÇI düzeyinde devreye giriyor (FAZ 9, nadir kulvarı).
--   Şarkı düzeyi IDF (FAZ 13) topluluk büyüyünce açılacak.
--
-- Tazelik sınıfı D (gecelik cron) — komponent paketleri mimarisine uyar.
-- ============================================================

CREATE MATERIALIZED VIEW IF NOT EXISTS public.artist_idf AS
WITH toplam AS (
  SELECT count(DISTINCT user_id)::numeric AS u FROM public.user_track_weights
),
yayginlik AS (
  SELECT artist, count(DISTINCT user_id)::numeric AS dinleyen
  FROM public.user_track_weights
  WHERE artist IS NOT NULL AND artist <> ''
  GROUP BY artist
)
SELECT y.artist,
       y.dinleyen::int AS listener_count,
       ln(1.0 + t.u / (1.0 + y.dinleyen))::real AS idf
FROM yayginlik y CROSS JOIN toplam t;

CREATE UNIQUE INDEX IF NOT EXISTS artist_idf_artist_idx ON public.artist_idf (artist);
CREATE INDEX IF NOT EXISTS artist_idf_idf_idx ON public.artist_idf (idf DESC);

COMMENT ON MATERIALIZED VIEW public.artist_idf IS
  'Plan 10 FAZ 9: sanatci nadirligi POPULASYONDAN. idf = ln(1 + U/(1+u_s)). '
  'Eski rare_overlap_raw nadirligi ciftin KENDI agirligindan okuyordu — '
  '"ikimiz de kazara bir kez calmisiz" odullendiriliyordu (olculdu 2026-08-06).';

-- Gecelik tazeleme (cron çağırır). CONCURRENTLY: okuyucuları bloklamaz.
CREATE OR REPLACE FUNCTION public.refresh_artist_idf()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_n INTEGER;
BEGIN
  IF auth.role() <> 'service_role' AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.artist_idf;
  SELECT count(*) INTO v_n FROM public.artist_idf;
  RETURN v_n;
END;
$$;

REVOKE ALL ON public.artist_idf FROM anon;
GRANT SELECT ON public.artist_idf TO authenticated;
REVOKE EXECUTE ON FUNCTION public.refresh_artist_idf() FROM anon, authenticated;

DO $$
DECLARE v_n INT; v_min REAL; v_max REAL;
BEGIN
  SELECT count(*), min(idf), max(idf) INTO v_n, v_min, v_max FROM public.artist_idf;
  IF v_n < 100 THEN RAISE EXCEPTION 'FAZ9: artist_idf yalniz % satir', v_n; END IF;
  -- Ayrım gücü olmalı: min ile max arasında anlamlı fark
  IF v_max / NULLIF(v_min,0) < 2.0 THEN
    RAISE EXCEPTION 'FAZ9: idf ayrim gucu yetersiz (min=% max=%)', v_min, v_max;
  END IF;
  RAISE NOTICE 'FAZ9-1 OK: % sanatci, idf %-%', v_n, v_min, v_max;
END $$;
