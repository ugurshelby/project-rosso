-- ============================================================================
-- 0158 — `history_top_artists`: görseli LIMIT'ten SONRA çek + `artists.name` indeksi
-- ============================================================================
-- Bulgu 5.2-A (devam) · docs/reference/performans-anatomisi.md
--
-- 0157 `history_top_tracks`'i düzeltti (8.689 → 1.398 ms). Aynı sayfanın
-- "Sanatçılar" sekmesi ölçülünce ikinci bir sorun çıktı:
--
--   history_top_artists: 1.666 ms · Buffers: shared hit=25.399
--
-- İKİ AYRI SORUN VAR:
--
-- ── 1. Görsel alt-sorgusu LIMIT'ten ÖNCE çalışıyordu ────────────────────
-- Fonksiyon önce TÜM sanatçıları (2.571 kişi) topluyor, her biri için
-- `artists` tablosundan görsel çekiyor, SONRA ilk 50'yi alıyordu.
-- Ekranda 50 satır görünürken 2.571 görsel araması yapılıyordu.
--
-- Çözüm: `LIMIT`i iç CTE'ye taşı, görsel alt-sorgusu yalnız kazanan 50 için
-- çalışsın. (0157'deki desenin aynısı: önce daralt, sonra zenginleştir.)
--
-- Ölçüm: 1.666 ms → 250 ms (6,7 kat)
--
-- ── 2. `artists.name` İNDEKSSİZ ────────────────────────────────────────
-- Yukarıdaki düzeltmeden sonra bile plan şunu gösterdi:
--
--   SubPlan 1 → Seq Scan on artists (loops=50)
--     Filter: (name = agg.an)
--     Rows Removed by Filter: 6.180        ← her döngüde 6 bin satır atılıyor
--     Buffers: shared hit=18.450           ← toplam okumanın %76'sı
--
-- Tabloda yalnız `name_normalized` üzerinde tekil indeks var; ham `name`
-- üzerinde hiç indeks yok. Alt-sorgu ham `name` ile eşleştiği için her çağrı
-- 6.180 satırı baştan sona tarıyor.
--
-- ⚠ `name_normalized` KULLANILAMAZ: `agg.an` değeri `tracks.artists[1]`'den
-- geliyor, yani ham ad. Normalize etmek için fonksiyon çağırmak gerekirdi ve
-- normalize kuralının burada birebir aynı olduğu DOĞRULANMADI — yanlış
-- eşleşme sanatçı görselini yanlış kişiye bağlardı. Ham ad üzerinde indeks
-- hem güvenli hem yeterli.
--
-- ⚠ TEKİL DEĞİL: `artists.name` mükerrer olabilir (fonksiyonun kendi yorumu
-- "mükerrer artists satırlarında görseli dolu olanı seç" diyor). Bu yüzden
-- normal (non-unique) indeks.
--
-- DOĞRULUK: Gruplama, süzgeçler ve sıralama AYNEN korundu; yalnız `LIMIT`in
-- uygulanma sırası değişti. Sonuç kümesi birebir aynı — üstteki 50 zaten
-- sıralamanın ilk 50'siydi, görselleri de aynı alt-sorgudan geliyor.
--
-- GERİ ALINABİLİR: `CREATE INDEX` + `CREATE OR REPLACE FUNCTION`; veri
-- okunmuyor/yazılmıyor/silinmiyor.
-- ============================================================================

-- ── 1. `artists.name` indeksi ──────────────────────────────────────────────
create index if not exists idx_artists_name
  on public.artists (name);

comment on index public.idx_artists_name is
  'history_top_artists görsel alt-sorgusu ham `name` ile eşleşiyor '
  '(name_normalized değil — bkz. migration 0158). Öncesinde her satır için '
  'seq scan: 6.180 satır × 50 döngü.';

-- ── 2. Görsel alt-sorgusu LIMIT'ten sonra ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.history_top_artists(
  p_user_id uuid,
  p_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_to timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_limit integer DEFAULT 50,
  p_sort text DEFAULT 'time'::text
)
RETURNS TABLE(artist_name text, image_url text, play_count bigint, total_ms bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    -- LIMIT BURADA (0158): görsel alt-sorgusu 2.571 değil 50 kez çalışsın.
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST
    LIMIT GREATEST(p_limit, 1)
  )
  SELECT
    agg.an,
    -- Korelasyonlu alt-sorgu: her isim için TEK görsel. Mükerrer artists
    -- satırlarında görseli dolu olanı seç (image_url NULLS LAST), fan-out yok.
    -- Artık `idx_artists_name` ile indeksli (0158).
    (
      SELECT a.image_url
      FROM artists a
      WHERE a.name = agg.an
      ORDER BY a.image_url NULLS LAST
      LIMIT 1
    ),
    agg.pc,
    agg.tms
  FROM agg
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN agg.pc  END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN agg.tms END DESC NULLS LAST;
END;
$function$;

-- ACL: 0107-0109 sonrası default privilege yok; açıkça verilir (§4.5).
GRANT EXECUTE ON FUNCTION public.history_top_artists(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
