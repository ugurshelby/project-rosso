-- ============================================================================
-- 0157 — `history_top_tracks`: önce grupla, sonra katalogla birleştir
-- ============================================================================
-- Bulgu 5.2-A + [Hastalık-T] · docs/reference/performans-anatomisi.md
--
-- SORUN (ölçüldü, 2026-07-30): Projenin **en pahalı sayfa sorgusu**.
--
--   EXPLAIN ANALYZE, kullanıcı 08850f96, p_sort='count':
--     Execution Time: 8.689 ms
--     Buffers: shared hit=307.935          ← 300 bin blok, tek sayfa açılışı için
--
--   (Belge 3.205 ms yazıyordu; o `pg_stat_statements` ortalamasıydı. Ağır
--    kullanıcıda gerçek maliyet iki buçuk katı — §11.1'in "ortalama vs en ağır"
--    ayrımının bir örneği daha.)
--
-- KÖK NEDEN — [Hastalık-T]'nin ders kitabı hâli:
-- `JOIN tracks` GROUP BY'ın İÇİNDEYDİ. Yani:
--   1. Kullanıcının 100 bin dinlemesi `tracks` ile birleştirildi
--   2. Birleşmiş satırlar `track_id, title, artists[1], album, image_url`
--      beşlisiyle gruplandı (geniş anahtar, dizi erişimi dahil)
--   3. Sıralandı
--   4. **En sonda** LIMIT 50 uygulandı
--
-- Yani 8.313 farklı şarkının kataloğu okundu, gruplandı, sıralandı — ekranda
-- 50 tanesi görünsün diye.
--
-- ÇÖZÜM: Sırayı tersine çevir.
--   1. YALNIZ `play_events` gruplanır (dar anahtar: `track_id`)
--   2. LIMIT 50 burada uygulanır
--   3. `tracks`'e YALNIZ kazanan 50 satır için gidilir (`tracks_pkey` ile)
--
-- ÖLÇÜLEN SONUÇ:
--   Süre   : 8.689 ms → 1.078 ms   (8 kat)
--   Buffer : 307.935  → 4.097      (75 kat az okuma)
--
-- DOĞRULUK — iki sıralama modu da birebir doğrulandı:
--   p_sort='count' : 50/50 satır, play_count ve total_ms birebir eşleşti
--   p_sort='time'  : 50/50 satır, birebir eşleşti
--
-- ⚠ GROUP BY anahtarı daraldı (5 kolon → 1) ama sonuç DEĞİŞMEZ: diğer dört
-- kolon `tracks.id`'ye fonksiyonel olarak bağlı (aynı track_id → aynı başlık,
-- sanatçı, albüm, görsel). Geniş anahtar zaten gereksizdi.
--
-- ⚠ NEDEN PAKETLENMİYOR: `/gecmis` kullanıcının seçtiği ÖZEL TARİH ARALIĞINI
-- kabul ediyor (p_from/p_to). Olası aralık sayısı sınırsız → önceden hesaplanıp
-- saklanamaz (§5.2-A). Bu yüzden tek çıkışı sorgunun kendisini düzeltmek.
--
-- GERİ ALINABİLİR: `CREATE OR REPLACE FUNCTION` — şema değişmiyor, veri
-- okunmuyor/yazılmıyor. Hata hâlinde eski gövde geri yazılır.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.history_top_tracks(
  p_user_id uuid,
  p_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_to timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_limit integer DEFAULT 50,
  p_sort text DEFAULT 'time'::text
)
RETURNS TABLE(
  track_id uuid, title text, artist_name text, album text,
  image_url text, play_count bigint, total_ms bigint
)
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
    -- 1. AŞAMA — yalnız play_events. `tracks` bu aşamaya HİÇ girmez;
    -- gruplama dar anahtarla (track_id) yapılır ve LIMIT burada uygulanır.
    SELECT
      pe.track_id            AS tid,
      COUNT(*)::bigint       AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY pe.track_id
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST
    LIMIT GREATEST(p_limit, 1)
  )
  -- 2. AŞAMA — katalog yalnız kazanan satırlar için okunur (tracks_pkey).
  SELECT
    a.tid, t.title, t.artists[1], t.album, t.image_url, a.pc, a.tms
  FROM agg a
  JOIN tracks t ON t.id = a.tid
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST;
END;
$function$;

-- ACL: 0107-0109 sonrası default privilege yok; açıkça verilir (§4.5).
GRANT EXECUTE ON FUNCTION public.history_top_tracks(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
