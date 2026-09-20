-- ═══════════════════════════════════════════════════════════════════════════
-- 0316 — Katalog zenginleştirmesine HAVUZ TAVANI (spec §3.2'nin eksik kalan yarısı)
--
-- 0314'te önceliklendirme doğru kurulmuştu ama KAPSAM sınırı konmamıştı:
-- fonksiyonlar zenginleştirilmemiş HER öğeyi döndürüyordu. Ölçüldü (2026-09-19):
--   • 3.504 farklı sanatçı, 10.352 farklı parça dinlenmiş
--   • günde ~40 sanatçı işleniyor → sanatçılar ~87 GÜN sürer
--   • bu süre boyunca parça kuyruğu HİÇ sıra alamaz (ölçüldü: tracksEnriched=0)
--
-- İki ayrı sorun, tek kök: sınırsız havuz.
--   1. Bütçe, günde bir kez dinlenmiş uzun kuyruğa akıyor.
--   2. Sanatçılar bitmeden parçalara geçilemiyor.
--
-- spec §3.2 zaten kapsamı söylüyor: *"Tüm Spotify kataloğunu taramak maliyet
-- israfıdır"* → Top 100 sanatçı / Top 500 parça / Top 50 albüm.
--
-- Rosso'da katalog PAYLAŞILDIĞI için (§3.4) tavan kullanıcı başına değil
-- GLOBAL uygulanıyor; spec'in kullanıcı başına rakamları, 5 kullanıcılık
-- kesişimli havuzda global olarak cömertçe karşılansın diye iki katına
-- çıkarıldı: 200 sanatçı / 800 parça.
--
-- Toplam bir defalık maliyet: (200+800)/20 = 50 çağrı × ~$0,007 ≈ $0,35.
-- Havuz dolduğunda fonksiyonlar boş döner ve sistem KENDİ KENDİNE durur.
-- ═══════════════════════════════════════════════════════════════════════════

-- 🔴 ÖNCE ESKİ İMZALARI DÜŞÜR — yoksa PostgREST çağrıyı çözemez.
--
-- ÖLÇÜLEREK ÖĞRENİLDİ (2026-09-19): `CREATE OR REPLACE FUNCTION` yalnız AYNI
-- imzayı değiştirir. Parametre EKLEMEK yeni bir overload YARATIR, eskisi
-- yerinde kalır. 0314'ün tek parametreli sürümleri duruyordu ve PostgREST
-- `{p_limit}` gövdesiyle gelen çağrıda iki adaydan hangisini seçeceğini
-- bilemeyip hata verdi — katalog zenginleştirmesi bir tur boyunca
-- `outcome: "error"` döndü (cron'un geri kalanı etkilenmedi, tasarım gereği).
--
-- Kural: bir fonksiyona parametre eklerken ESKİ İMZAYI AÇIKÇA DÜŞÜR.
DROP FUNCTION IF EXISTS public.catalog_enrichment_track_adaylari(int);
DROP FUNCTION IF EXISTS public.catalog_enrichment_artist_adaylari(int);

CREATE OR REPLACE FUNCTION public.catalog_enrichment_track_adaylari(
  p_limit int DEFAULT 50,
  p_havuz_tavani int DEFAULT 800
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
    WHERE pe.incognito_mode = false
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

CREATE OR REPLACE FUNCTION public.catalog_enrichment_artist_adaylari(
  p_limit int DEFAULT 25,
  p_havuz_tavani int DEFAULT 200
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
    (SELECT string_agg(x.title, ' / ')
       FROM (SELECT t2.title FROM public.tracks t2
             WHERE t2.artists[1] = h.artist_name AND t2.title IS NOT NULL
             ORDER BY t2.title LIMIT 3) x)  AS ornek_parcalar,
    (SELECT array_to_string(t3.genres[1:3], ', ') FROM public.tracks t3
      WHERE t3.artists[1] = h.artist_name AND array_length(t3.genres,1) > 0
      LIMIT 1)                              AS bilinen_tur,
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

/** Zenginleştirme kapsama durumu — "bitti mi, ne kadar kaldı?" sorusu. */
CREATE OR REPLACE FUNCTION public.catalog_enrichment_durumu()
RETURNS TABLE (
  tur           text,
  havuz_tavani  int,
  zenginlesen   bigint,
  kalan         bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 'artist'::text, 200,
         (SELECT count(*) FROM public.catalog_ai_enrichment WHERE item_type = 'artist'),
         (SELECT count(*) FROM public.catalog_enrichment_artist_adaylari(100000, 200))
  UNION ALL
  SELECT 'track'::text, 800,
         (SELECT count(*) FROM public.catalog_ai_enrichment WHERE item_type = 'track'),
         (SELECT count(*) FROM public.catalog_enrichment_track_adaylari(100000, 800));
$$;

GRANT EXECUTE ON FUNCTION public.catalog_enrichment_durumu() TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — tavan gerçekten sınırlıyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_kalan_artist bigint;
  v_kucuk        int;
  v_imza_sayisi  int;
BEGIN
  -- Overload tuzağı: her ad için TEK imza kalmalı.
  SELECT count(*) INTO v_imza_sayisi
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'catalog_enrichment_artist_adaylari';
  IF v_imza_sayisi <> 1 THEN
    RAISE EXCEPTION '0316 KIRIK: artist_adaylari icin % imza var (1 olmali) — PostgREST cagriyi cozemez', v_imza_sayisi;
  END IF;

  SELECT count(*) INTO v_imza_sayisi
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'catalog_enrichment_track_adaylari';
  IF v_imza_sayisi <> 1 THEN
    RAISE EXCEPTION '0316 KIRIK: track_adaylari icin % imza var (1 olmali)', v_imza_sayisi;
  END IF;

  -- Tavan 5 iken en fazla 5 aday olabilir (zenginleşenler düşülünce daha az).
  SELECT count(*) INTO v_kucuk FROM public.catalog_enrichment_artist_adaylari(1000, 5);
  IF v_kucuk > 5 THEN
    RAISE EXCEPTION '0316 KIRIK: havuz tavani (5) uygulanmadi, % aday dondu', v_kucuk;
  END IF;

  -- Varsayılan tavanla kalan sayısı, toplam sanatçı sayısından KÜÇÜK olmalı.
  SELECT kalan INTO v_kalan_artist FROM public.catalog_enrichment_durumu() WHERE tur = 'artist';
  IF v_kalan_artist > 200 THEN
    RAISE EXCEPTION '0316 KIRIK: artist kalan (%) tavandan (200) buyuk', v_kalan_artist;
  END IF;

  RAISE NOTICE '0316 nobetci gecti: tavan calisiyor, artist kalan=%', v_kalan_artist;
END;
$$;
