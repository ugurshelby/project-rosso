-- ============================================================================
-- 0156 — `recap_listening_summary`: kaynak süzgeci için ayrı dal
-- ============================================================================
-- Bulgu 1.6-A'nın devamı · docs/reference/performans-anatomisi.md
--
-- 0155 kısmi indeksi (`WHERE source = 'api_realtime'`) ekledi ve ÇALIŞIYOR —
-- ama RPC üzerinden ÇAĞRILDIĞINDA devreye girmiyordu. Ölçüldü:
--
--   RPC ile (p_source parametresi):        411 ms   ← indeks kullanılmıyor
--   Aynı sorgu, sabit yazılmış hâliyle:      7,6 ms ← indeks kullanılıyor (54×)
--
-- KÖK NEDEN: Yüklem `(p_source IS NULL OR pe.source = p_source)` biçimindeydi.
-- Kısmi indeks yalnız yüklemin SABİTİ (`source = 'api_realtime'`) ima ettiği
-- durumda seçilebilir; planlayıcı bir DEĞİŞKENİN o sabite eşit olacağını
-- kanıtlayamaz, bu yüzden indeksi eleyip tam taramaya döner.
--
-- ⚠ Bu, migration 0155'in yorumunda öngörülen tuzağın ta kendisi:
-- "Kısmi indeksin şartı: sorgu WHERE'inde `source = 'api_realtime'` SABİTİ
-- geçmeli." Öngörü doğruydu ama RPC'nin gövdesi kontrol edilmemişti — indeks
-- eklendi, ölçüldü, ve ancak o zaman görüldü.
-- Ders: "indeks eklendi" ≠ "indeks kullanılıyor". Kanıt EXPLAIN'dir (§4.1).
--
-- ÇÖZÜM: Kaynak süzgeci VARKEN ayrı bir sorgu dalı kullan. `p_source` bugün
-- yalnız iki değer alıyor (NULL veya 'api_realtime' — bkz. `sourceFilter()`,
-- src/lib/phase/read.ts), o yüzden dal sayısı ikiyle sınırlı.
--
-- ⚠ Gelecekte üçüncü bir kaynak eklenirse (`p_source = 'apple_export'` vb.)
-- bu dal onu da kapsar ama İNDEKSSİZ çalışır (kısmi indeks yalnız
-- api_realtime'ı kapsıyor) — yani yavaşlar, YANLIŞ SONUÇ VERMEZ.
--
-- DAVRANIŞ DEĞİŞMİYOR: Üç sorgu da aynı satır kümesini sayar; yalnız hangi
-- planın seçileceği değişir. Önbellek yolu (p_source IS NULL) aynen korundu.
--
-- GERİ ALINABİLİR: `CREATE OR REPLACE FUNCTION` — şema değişmiyor, veri
-- okunmuyor/yazılmıyor. Hata hâlinde 0151'deki gövde geri yazılır.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.recap_listening_summary(
  p_user_id uuid,
  p_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_to timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_source text DEFAULT NULL::text
)
RETURNS TABLE(total_ms bigint, total_tracks bigint, total_artists bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cached public.user_listening_summary_cache%ROWTYPE;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Önbellek yolu YALNIZ kaynak süzgeci YOKKEN geçerli (önbellek tüm kaynakları
  -- topluyor; süzgeçli sonucu temsil etmez → Faz 2'ye ZIP toplamı dönerdi).
  IF p_source IS NULL
     AND p_from IS NULL
     AND (p_to IS NULL OR p_to >= now() - interval '1 day') THEN
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;

    IF FOUND THEN
      total_ms      := v_cached.total_ms;
      total_tracks  := v_cached.total_tracks;
      total_artists := v_cached.total_artists;
      RETURN NEXT;
      RETURN;
    END IF;
    PERFORM public.refresh_listening_summary_cache(p_user_id);
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;
    total_ms      := COALESCE(v_cached.total_ms, 0);
    total_tracks  := COALESCE(v_cached.total_tracks, 0);
    total_artists := COALESCE(v_cached.total_artists, 0);
    RETURN NEXT;
    RETURN;
  END IF;

  -- ── FAZ 2 DALI (yeni, 0156) ────────────────────────────────────────────
  -- `pe.source = 'api_realtime'` SABİT yazıldığı için kısmi indeks
  -- (idx_play_events_api_realtime, migration 0155) devreye girer: 411 → 7,6 ms.
  IF p_source = 'api_realtime' THEN
    RETURN QUERY
    SELECT
      COALESCE(SUM(pe.ms_played), 0)::bigint,
      COUNT(DISTINCT pe.track_id)::bigint,
      COUNT(DISTINCT t.artists[1])::bigint
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.source         = 'api_realtime'
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from);
    RETURN;
  END IF;

  -- ── GENEL DAL (eski davranış, aynen korundu) ───────────────────────────
  RETURN QUERY
  SELECT
    COALESCE(SUM(pe.ms_played), 0)::bigint,
    COUNT(DISTINCT pe.track_id)::bigint,
    COUNT(DISTINCT t.artists[1])::bigint
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to     IS NULL OR pe.played_at <= p_to)
    AND (p_from   IS NULL OR pe.played_at >= p_from)
    AND (p_source IS NULL OR pe.source     = p_source);
END;
$function$;

-- ACL: 0107-0109 sonrası default privilege yok; açıkça verilir (§4.5).
GRANT EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz, text)
  TO authenticated, service_role;
