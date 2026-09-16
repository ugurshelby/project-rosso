-- ============================================================
-- 0302_artists_name_normalized_birlesme.sql
-- 🔴 BUG (Efendim gözlemi 2026-09-16): /gecmis'te "Tame Impala" yine iki kez
-- görünüyordu + bazı sanatçılarda detail sayfasında görsel varken history'de
-- placeholder çıkıyordu.
--
-- KÖK NEDEN #1 (regresyon): 0134_history_top_artists_dedup.sql'in korelasyonlu
-- alt-sorgu düzeltmesi, 0254_history_rpc_sayfalama.sql'de fonksiyon DROP+CREATE
-- edilirken SESSİZCE geri alınmış — `LEFT JOIN artists ar ON ar.name = a.an`
-- tekrar kullanılmaya başlamış. `artists` tablosunda aynı `name` için 2 satır
-- varsa (aşağıya bkz.) bu join fan-out yapıp aynı satırı 2 kez döndürüyor.
--
-- KÖK NEDEN #2 (asıl kaynak, canlı doğrulandı): web (TS) tarafı
-- `name.toLocaleLowerCase('tr')` kullanıyor (Türkçe locale: büyük "I" → "ı"),
-- worker (Python) tarafı ise `name.strip().lower()` kullanıyor (standart:
-- "I" → "i"). Aynı sanatçı adı iki farklı `name_normalized` üretiyor. Web
-- tarafındaki upsert zaten `onConflict: 'name_normalized'` KULLANIYORDU
-- (bkz. web/src/lib/images/catalog-cache.ts) ama kolonda hiç UNIQUE constraint
-- yoktu — yani "conflict" hiçbir zaman tespit edilemiyor, her normalizasyon
-- farkı sessizce YENİ bir satır açıyordu. Canlı veride etkilenen 3 sanatçı:
-- Tame Impala, Imagine Dragons, Uzi (hepsinde isimde büyük "I" var).
--
-- ÇÖZÜM (bu migration):
--   1) Var olan duplicate `artists` satırlarını birleştir (en dolu satırı tut).
--   2) Tüm `name_normalized` değerlerini worker ile TUTARLI plain-lowercase'e
--      sabitle (kod tarafı düzeltmesi ayrı commit'te: artık her iki taraf da
--      plain lowercase kullanıyor — bkz. web/src/lib/catalog/normalize-artist-name.ts).
--   3) UNIQUE constraint ekle — upsert'in onConflict'i artık GERÇEKTEN çalışsın,
--      bu sınıf bug bir daha veritabanı seviyesinde imkansız olsun.
--   4) `history_top_artists`'i 0134'teki korelasyonlu alt-sorguya geri döndür
--      (savunma derinliği — constraint varken de fan-out riski sıfırlanır).
-- ============================================================

-- 1) Duplicate satırları birleştir: her isim grubunda görseli/tür verisi en
--    dolu satırı tut, diğerlerini sil. (Hiçbir tablo artists.id'ye FK ile
--    bağlı değil — canlı şema denetlendi, silme güvenli.)
WITH gruplar AS (
  SELECT
    lower(trim(name)) AS canonical,
    array_agg(id ORDER BY (image_url IS NULL), (genre_data IS NULL), created_at) AS ids
  FROM artists
  GROUP BY lower(trim(name))
  HAVING count(*) > 1
),
silinecekler AS (
  SELECT unnest(ids[2:]) AS id FROM gruplar
)
DELETE FROM artists WHERE id IN (SELECT id FROM silinecekler);

-- 2) Kalan tüm satırlarda name_normalized'ı plain-lowercase'e sabitle.
UPDATE artists
SET name_normalized = lower(trim(name))
WHERE name_normalized IS DISTINCT FROM lower(trim(name));

-- 3) Regresyonu veritabanı seviyesinde imkansız kıl.
ALTER TABLE artists ADD CONSTRAINT artists_name_normalized_key UNIQUE (name_normalized);

-- 4) history_top_artists — 0134'ün korelasyonlu alt-sorgusuna geri dönüş
--    (0254'ün 6 parametreli imzası korunuyor, DROP gerekmiyor çünkü imza aynı).
CREATE OR REPLACE FUNCTION public.history_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time',
  p_offset  integer     DEFAULT 0
)
RETURNS TABLE(
  artist_name text, image_url text, play_count bigint, total_ms bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      t.artists[1]              AS an,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.artists[1] IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY t.artists[1]
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      t.artists[1]
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT
    a.an,
    -- Korelasyonlu alt-sorgu: her isim için TEK satır garantisi (constraint
    -- zaten tekilliği sağlıyor ama savunma derinliği için LIMIT 1 kalıyor).
    (
      SELECT ar.image_url
      FROM artists ar
      WHERE ar.name = a.an
      ORDER BY ar.image_url NULLS LAST
      LIMIT 1
    ) AS image_url,
    a.pc, a.tms
  FROM agg a
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.an;
END;
$$;

-- ── Nöbetçi ──────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_dup_count integer;
BEGIN
  SELECT count(*) INTO v_dup_count
  FROM (
    SELECT lower(trim(name)) FROM artists GROUP BY lower(trim(name)) HAVING count(*) > 1
  ) x;
  IF v_dup_count > 0 THEN
    RAISE EXCEPTION '0302: birleştirme sonrası hâlâ % duplicate isim grubu var', v_dup_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'artists_name_normalized_key'
  ) THEN
    RAISE EXCEPTION '0302: artists_name_normalized_key constraint oluşmadı';
  END IF;

  RAISE NOTICE '0302 OK — artists tablosu tekilleşti, name_normalized UNIQUE, history_top_artists fan-out''suz';
END $$;
