-- ═══════════════════════════════════════════════════════════════════════════
-- 0327 — Enrichment kapsamını mood kalitesinin gerektirdiği yere çıkar
--
-- 🔴 ÖLÇÜM (2026-09-20): enrichment KAPSAMI, mood kalitesinin bağlayıcı
-- kısıtı. Efendim'in elle temizlediği 350 parçada:
--     metaverisi olmayan parça  → %68,5 çıkarıldı
--     parça bazlı etiketi olan  → %50,3 çıkarıldı
--   Tek başına 18 puanlık fark. `gece_217`de etiketsiz 26 parçanın 25'i
--   (%96) çıkarıldı; `quiet_side`da 18'in 16'sı (%89).
--
-- MEVCUT DURUM: 0316'nın havuz tavanları 200 sanatçı / 800 parça.
--   • Sanatçı havuzu BİTTİ (201/200) — sistem kendini durdurmuş durumda.
--   • Mood adayı olabilecek parça sayısı (ms_played≥30s, skipped değil): 6.706
--   • 800 tavanı bunun yalnız %12'si; 459'u zenginleştirilmiş.
--
-- SANATÇI KAPSAMA EĞRİSİ (ölçüldü — sanatçı geri düşüşü, 0319):
--     top  200 sanatçı → uygun parçaların %52'si
--     top  400         → %65
--     top  800         → %78
--     top 1200         → %84
--   Yani 600 ek sanatçı çağrısı (24 batch ≈ $0,17) kapsamayı %52 → %78
--   yapıyor. Parça bazlı etiket daha isabetli ama sanatçı bazlı etiket kat
--   kat daha ucuz kapsama üretiyor; ikisi birlikte kullanılıyor.
--
-- YENİ TAVANLAR: 800 sanatçı / 3.500 parça.
--   Bir defalık toplam maliyet ≈ (600 + 3.041) / 25 ≈ 146 çağrı × ~$0,007
--   ≈ $1,02. Havuz dolunca fonksiyonlar boş döner ve sistem KENDİ KENDİNE
--   durur (0316'nın tasarımı korunuyor) — tekrar ödeme yapılmaz.
--
-- ⚠ 0316'NIN DERSİ KORUNUYOR: parametre eklemiyoruz, yalnız DEFAULT değeri
-- değiştiriyoruz — imza aynı kaldığı için PostgREST overload karmaşası YOK.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.catalog_enrichment_track_adaylari(
  p_limit int DEFAULT 50,
  p_havuz_tavani int DEFAULT 3500
)
RETURNS TABLE (
  item_id      text,
  track_id     uuid,
  title        text,
  artist_name  text,
  album        text,
  release_year int,
  bilinen_tur  text,
  oncelik      numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH istatistik AS (
    SELECT
      pe.track_id,
      count(*)::numeric                           AS calma,
      max(pe.played_at)                           AS son_calma,
      count(DISTINCT pe.played_at::date)::numeric AS farkli_gun
    FROM public.play_events pe
    -- 🔴 0327: mood havuzuyla AYNI uygunluk koşulu. Önceden her play_events
    -- satırı sayılıyordu; atlanan ve 30 sn'den kısa dinlemeler bir parçayı
    -- öncelik sırasında yukarı taşıyabiliyordu — ama o parça hiçbir mood
    -- havuzuna giremediği için etiketi kürasyona hiç dokunmuyordu.
    WHERE pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  tavan AS (
    SELECT greatest(max(calma), 1) AS max_calma, greatest(max(farkli_gun), 1) AS max_gun
    FROM istatistik
  ),
  puanli AS (
    SELECT
      t.id AS track_id,
      t.title,
      t.artists[1] AS artist_name,
      t.album,
      t.release_year,
      CASE WHEN array_length(t.genres, 1) > 0 THEN array_to_string(t.genres[1:3], ', ') ELSE NULL END AS bilinen_tur,
      public.catalog_item_id('track', t.spotify_id) AS item_id,
      round((
          0.5 * (ln(1 + i.calma) / ln(1 + (SELECT max_calma FROM tavan)))
        + 0.3 * greatest(0, 1 - (extract(epoch FROM (now() - i.son_calma)) / 86400.0) / 365.0)
        + 0.2 * (ln(1 + i.farkli_gun) / ln(1 + (SELECT max_gun FROM tavan)))
      )::numeric, 4) AS oncelik
    FROM istatistik i
    JOIN public.tracks t ON t.id = i.track_id
    WHERE t.spotify_id IS NOT NULL
      AND t.title IS NOT NULL
      AND array_length(t.artists, 1) > 0
  ),
  -- 🔴 HAVUZ TAVANI: yalnız en öncelikli N parça hiç aday olabilir.
  -- Bu ELEME, "zenginleştirilmiş mi" filtresinden ÖNCE uygulanır — yoksa
  -- havuz tükendikçe sınır aşağı kayar ve uzun kuyruk içeri sızardı.
  havuz AS (
    SELECT * FROM puanli ORDER BY oncelik DESC LIMIT greatest(p_havuz_tavani, 1)
  )
  SELECT h.item_id, h.track_id, h.title, h.artist_name, h.album, h.release_year, h.bilinen_tur, h.oncelik
  FROM havuz h
  WHERE NOT EXISTS (
    SELECT 1 FROM public.catalog_ai_enrichment e
    WHERE e.item_id = h.item_id AND e.item_type = 'track'
  )
  ORDER BY h.oncelik DESC
  LIMIT greatest(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION public.catalog_enrichment_track_adaylari(int, int) TO service_role;

COMMENT ON FUNCTION public.catalog_enrichment_track_adaylari(int, int) IS
  '0327 — Havuz tavanı 800 → 3.500 ve önceliklendirme mood havuzuyla aynı '
  'uygunluk koşuluna (skipped değil, ms_played ≥ 30s) bağlandı.';

CREATE OR REPLACE FUNCTION public.catalog_enrichment_artist_adaylari(
  p_limit int DEFAULT 25,
  p_havuz_tavani int DEFAULT 800
)
RETURNS TABLE (
  item_id        text,
  artist_name    text,
  ornek_parcalar text,
  bilinen_tur    text,
  oncelik        numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH istatistik AS (
    SELECT
      t.artists[1]                                AS artist_name,
      count(*)::numeric                           AS calma,
      max(pe.played_at)                           AS son_calma,
      count(DISTINCT pe.played_at::date)::numeric AS farkli_gun
    FROM public.play_events pe
    JOIN public.tracks t ON t.id = pe.track_id
    WHERE pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played >= 30000
      AND array_length(t.artists, 1) > 0
    GROUP BY t.artists[1]
  ),
  tavan AS (
    SELECT greatest(max(calma), 1) AS max_calma, greatest(max(farkli_gun), 1) AS max_gun
    FROM istatistik
  ),
  puanli AS (
    SELECT
      i.artist_name,
      public.catalog_item_id('artist', i.artist_name) AS item_id,
      round((
          0.5 * (ln(1 + i.calma) / ln(1 + (SELECT max_calma FROM tavan)))
        + 0.3 * greatest(0, 1 - (extract(epoch FROM (now() - i.son_calma)) / 86400.0) / 365.0)
        + 0.2 * (ln(1 + i.farkli_gun) / ln(1 + (SELECT max_gun FROM tavan)))
      )::numeric, 4) AS oncelik
    FROM istatistik i
  ),
  havuz AS (
    SELECT * FROM puanli ORDER BY oncelik DESC LIMIT greatest(p_havuz_tavani, 1)
  )
  SELECT
    h.item_id,
    h.artist_name,
    -- Modelin sanatçıyı TANIYABİLMESİ için örnek parçalar: en çok dinlenen 5.
    (SELECT string_agg(x.title, ', ' ORDER BY x.n DESC)
     FROM (
       SELECT t2.title, count(*) AS n
       FROM public.play_events p2
       JOIN public.tracks t2 ON t2.id = p2.track_id
       WHERE t2.artists[1] = h.artist_name AND p2.incognito_mode = false
       GROUP BY t2.title
       ORDER BY count(*) DESC
       LIMIT 5
     ) x) AS ornek_parcalar,
    (SELECT array_to_string((array_agg(DISTINCT g))[1:3], ', ')
     FROM public.tracks t3 CROSS JOIN LATERAL unnest(t3.genres) AS g
     WHERE t3.artists[1] = h.artist_name) AS bilinen_tur,
    h.oncelik
  FROM havuz h
  WHERE NOT EXISTS (
    SELECT 1 FROM public.catalog_ai_enrichment e
    WHERE e.item_id = h.item_id AND e.item_type = 'artist'
  )
  ORDER BY h.oncelik DESC
  LIMIT greatest(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION public.catalog_enrichment_artist_adaylari(int, int) TO service_role;

COMMENT ON FUNCTION public.catalog_enrichment_artist_adaylari(int, int) IS
  '0327 — Havuz tavanı 200 → 800 (ölçülen kapsama: %52 → %78) ve '
  'önceliklendirme mood havuzuyla aynı uygunluk koşuluna bağlandı.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — tavan gerçekten açıldı mı, kuyrukta iş VAR mı?
-- (0316'da sanatçı kuyruğu bitmişti; bu migration'ın tek amacı onu açmak.)
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_sanatci int;
  v_parca int;
BEGIN
  SELECT count(*) INTO v_sanatci FROM public.catalog_enrichment_artist_adaylari(25);
  SELECT count(*) INTO v_parca   FROM public.catalog_enrichment_track_adaylari(25);

  RAISE NOTICE '0327 nobetci: sanatci kuyrugu=%, parca kuyrugu=% (batch basi 25)', v_sanatci, v_parca;

  IF v_sanatci = 0 AND v_parca = 0 THEN
    RAISE EXCEPTION '0327 KIRIK: tavan yukseltildi ama iki kuyruk da BOS — '
                    'havuz sorgusu veya isim uzayi yanlis olabilir';
  END IF;

  IF v_sanatci = 0 THEN
    RAISE EXCEPTION '0327 KIRIK: sanatci kuyrugu hala bos (tavan 800 olmaliydi)';
  END IF;
END;
$$;
