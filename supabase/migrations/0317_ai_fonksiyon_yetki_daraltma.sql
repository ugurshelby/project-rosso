-- ═══════════════════════════════════════════════════════════════════════════
-- 0317 — GÜVENLİK: AI/katalog fonksiyonlarında en az yetki
--
-- 🔴 BULGU (2026-09-19 denetimi, Supabase security advisor + pg_proc.proacl):
--   PostgreSQL bir fonksiyon yaratıldığında EXECUTE yetkisini varsayılan olarak
--   PUBLIC'e verir; Supabase'de bu pratikte `authenticated` rolü demektir.
--   `GRANT EXECUTE ... TO service_role` yazmak bunu GERİ ALMAZ — yalnız ekler.
--
--   Sonuç: 0313-0316'da eklenen SECURITY DEFINER fonksiyonların tamamı, giriş
--   yapmış HERHANGİ bir kullanıcı tarafından PostgREST üzerinden çağrılabilir
--   durumdaydı. SECURITY DEFINER oldukları için de RLS'i atlarlardı.
--
--   En ciddi ikisi:
--     • `catalog_enrichment_track_adaylari`
--     • `catalog_enrichment_artist_adaylari`
--   Bunlar TÜM KULLANICILARIN `play_events` verisini toplayıp döndürür. Rol
--   kontrolleri de yoktu. Yani bir kullanıcı, platformdaki herkesin dinleme
--   istatistiklerini (neyi, ne sıklıkla, ne zaman) sayfalayarak çekebilirdi.
--   Bu bir GİZLİLİK sızıntısıdır ve bu migration onu kapatır.
--
-- ÇİFT SAVUNMA: yazma uçlarında zaten `auth.role() <> 'service_role'` kontrolü
-- vardı (o kısım sağlamdı). Buradaki REVOKE, okuma uçlarını da kapatır ve
-- yazma uçları için ikinci bir bariyer ekler.
--
-- ⚠ KAPSAM NOTU: advisor toplam 99 `authenticated_security_definer_function`
-- bulgusu veriyor; bunların 10'u 0313-0316 turunda eklendi ve BURADA
-- kapatılıyor. Kalan 89'u bu turdan ÖNCE de vardı. Onlara dokunulmadı:
-- bir kısmı kullanıcı oturumundan çağrılıyor olabilir ve toplu REVOKE
-- uygulamayı sessizce kırabilir. Ayrı ve ölçülerek yapılacak bir iş.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Okuma uçları: yalnız service_role ──────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.catalog_enrichment_track_adaylari(int, int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.catalog_enrichment_track_adaylari(int, int) TO service_role;

REVOKE EXECUTE ON FUNCTION public.catalog_enrichment_artist_adaylari(int, int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.catalog_enrichment_artist_adaylari(int, int) TO service_role;

REVOKE EXECUTE ON FUNCTION public.catalog_enrichment_durumu() FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.catalog_enrichment_durumu() TO service_role;

REVOKE EXECUTE ON FUNCTION public.ai_maliyet_ozeti(int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_maliyet_ozeti(int) TO service_role;

REVOKE EXECUTE ON FUNCTION public.user_music_intelligence_needs_ai(uuid) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.user_music_intelligence_needs_ai(uuid) TO service_role;

-- ── 2) Yazma uçları: içlerinde rol kontrolü VAR, bu ikinci bariyer ────────
REVOKE EXECUTE ON FUNCTION public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.ai_generation_logs_temizle(int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_generation_logs_temizle(int) TO service_role;

REVOKE EXECUTE ON FUNCTION public.save_catalog_enrichment(text, text, jsonb) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.save_catalog_enrichment(text, text, jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.save_user_music_intelligence_ai(uuid, text, text[], text[], text[], text[], jsonb, text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.save_user_music_intelligence_ai(uuid, text, text[], text[], text[], text[], jsonb, text) TO service_role;

-- `compute_user_music_metrics` kendi içinde `auth.uid()` kontrolü yapıyor ve
-- teorik olarak kullanıcı kendi metriğini hesaplatabilirdi. Ama uygulamada
-- hiçbir yerden böyle çağrılmıyor (yalnız cron) — en az yetki gereği kapalı.
REVOKE EXECUTE ON FUNCTION public.compute_user_music_metrics(uuid) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_music_metrics(uuid) TO service_role;

-- ── 3) search_path sabitleme (advisor: function_search_path_mutable) ──────
-- Mutable search_path + SECURITY DEFINER klasik yetki yükseltme vektörüdür:
-- saldırgan kendi şemasına sahte bir fonksiyon koyup çağrıyı kaçırabilir.
-- Bu iki fonksiyon SECURITY DEFINER değil ama sabitlemek bedava; advisor'ın
-- listesi gerçekten temiz kalsın ki gerçek bir bulgu gürültüde kaybolmasın.

CREATE OR REPLACE FUNCTION public.mood_artist_penalty_carpan(p_cikarma_sayisi integer)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $function$
  SELECT CASE
    WHEN p_cikarma_sayisi IS NULL OR p_cikarma_sayisi <= 0 THEN 1.0
    WHEN p_cikarma_sayisi = 1 THEN 0.85
    WHEN p_cikarma_sayisi = 2 THEN 0.60
    ELSE 0.35
  END;
$function$;

CREATE OR REPLACE FUNCTION public.catalog_item_id(p_item_type text, p_key text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $function$
  SELECT CASE
    WHEN p_key IS NULL OR btrim(p_key) = '' THEN NULL
    WHEN p_item_type = 'track'  THEN 'sp:track:'  || p_key
    WHEN p_item_type = 'album'  THEN 'sp:album:'  || p_key
    WHEN p_item_type = 'artist' THEN 'name:artist:' || regexp_replace(lower(btrim(p_key)), '\s+', ' ', 'g')
    ELSE NULL
  END;
$function$;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — yetki gerçekten daraldı mı, fonksiyonlar hâlâ çalışıyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_sizan   text;
  v_hepsi   text[] := ARRAY[
    'catalog_enrichment_track_adaylari', 'catalog_enrichment_artist_adaylari',
    'catalog_enrichment_durumu', 'ai_maliyet_ozeti', 'user_music_intelligence_needs_ai',
    'ai_log_generation', 'ai_generation_logs_temizle', 'save_catalog_enrichment',
    'save_user_music_intelligence_ai', 'compute_user_music_metrics'
  ];
  v_id      text;
BEGIN
  -- 1. `authenticated` veya `anon` hiçbirinde EXECUTE tutmamalı.
  SELECT string_agg(p.proname, ', ') INTO v_sizan
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = ANY(v_hepsi)
    AND (
      has_function_privilege('authenticated', p.oid, 'EXECUTE')
      OR has_function_privilege('anon', p.oid, 'EXECUTE')
    );

  IF v_sizan IS NOT NULL THEN
    RAISE EXCEPTION '0317 KIRIK: su fonksiyonlar hala authenticated/anon icin acik: %', v_sizan;
  END IF;

  -- 2. service_role erişimi KORUNMUŞ olmalı (cron çalışmaya devam etsin).
  SELECT string_agg(p.proname, ', ') INTO v_sizan
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = ANY(v_hepsi)
    AND NOT has_function_privilege('service_role', p.oid, 'EXECUTE');

  IF v_sizan IS NOT NULL THEN
    RAISE EXCEPTION '0317 KIRIK: service_role su fonksiyonlari CAGIRAMIYOR: %', v_sizan;
  END IF;

  -- 3. Yeniden yaratılan fonksiyonlar hâlâ doğru sonuç veriyor mu?
  IF public.mood_artist_penalty_carpan(2) <> 0.60 THEN
    RAISE EXCEPTION '0317 KIRIK: mood_artist_penalty_carpan(2) yanlis: %', public.mood_artist_penalty_carpan(2);
  END IF;

  SELECT public.catalog_item_id('artist', '  Tame   Impala ') INTO v_id;
  IF v_id IS DISTINCT FROM 'name:artist:tame impala' THEN
    RAISE EXCEPTION '0317 KIRIK: catalog_item_id bozuldu: %', v_id;
  END IF;

  RAISE NOTICE '0317 nobetci gecti: 10 fonksiyon authenticated/anon icin kapali, service_role acik';
END;
$$;
