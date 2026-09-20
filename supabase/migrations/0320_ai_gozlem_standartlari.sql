-- ═══════════════════════════════════════════════════════════════════════════
-- 0320 — AI gözlemlenebilirlik standartları: önbellek, deneme, hata kodu
--
-- EFENDİM'İN İSTEĞİ (2026-09-19): Vertex AI entegrasyonu resmi dokümantasyon ve
-- endüstri standartlarına göre sağlamlaştırılsın; observability için "error
-- tracking ve latency takibi" temel standartları.
--
-- 0313'teki `ai_generation_logs` dört soruyu CEVAPLAYAMIYORDU:
--
--   1. "Örtük önbellek işe yarıyor mu?" — Gemini 2.5 Vertex'te örtük önbelleği
--      VARSAYILAN açık tutuyor ve önbelleğe düşen girdi token'larına %90 indirim
--      uyguluyor. `usageMetadata.cachedContentTokenCount` bu sayıyı veriyor ama
--      hiç saklanmıyordu → maliyet önbellek varken OLDUĞUNDAN PAHALI hesaplanırdı.
--   2. "Kaç deneme yaptı?" — SDK'nın yerleşik yeniden denemesi (`retryOptions`)
--      429/5xx'i sessizce çözer. Deneme sayısı loglanmazsa kapasite baskısı
--      GÖRÜNMEZ olur: her şey "success" görünür, gecikme neden arttı bilinmez.
--   3. "Hata neydi?" — yalnız serbest metin vardı. Hata KODU (429, 503, 404,
--      timeout, schema) ayrı kolonda olmadan hata türüne göre sayım yapılamaz.
--   4. "Hangi model sürümü cevap verdi?" — `response.modelVersion`. Google
--      modeli yerinde güncellediğinde davranış değişikliği buradan izlenir.
--
-- Fiyat tablosuna ÖNBELLEK fiyatı eklendi. Vertex'te örtük önbellek indirimi %90
-- (docs.cloud.google.com context-cache-overview; 2026-09-19'da arama özetinden
-- doğrulandı). Fiyatı bilinmeyen durumda önbellek token'ı NORMAL girdi fiyatıyla
-- hesaplanır — maliyeti olduğundan ucuz göstermektense pahalı göstermek güvenli.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Fiyat tablosu: önbellek fiyatı ─────────────────────────────────────
ALTER TABLE public.ai_model_pricing
  ADD COLUMN IF NOT EXISTS cached_input_usd_per_1m numeric(12, 6)
    CHECK (cached_input_usd_per_1m IS NULL OR cached_input_usd_per_1m >= 0);

UPDATE public.ai_model_pricing
   SET cached_input_usd_per_1m = round(input_usd_per_1m * 0.10, 6),
       kaynak = kaynak || ' + onbellek: Vertex ortuk onbellek %90 indirim (context-cache-overview)',
       dogrulandi_at = DATE '2026-09-19',
       updated_at = now()
 WHERE cached_input_usd_per_1m IS NULL;

-- ── 2) Log tablosu: dört yeni kolon ───────────────────────────────────────
ALTER TABLE public.ai_generation_logs
  ADD COLUMN IF NOT EXISTS cached_tokens int NOT NULL DEFAULT 0 CHECK (cached_tokens >= 0),
  ADD COLUMN IF NOT EXISTS attempts      int NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  ADD COLUMN IF NOT EXISTS error_code    text,
  ADD COLUMN IF NOT EXISTS model_version text;

COMMENT ON COLUMN public.ai_generation_logs.attempts IS
  '0320 — SDK yerleşik yeniden denemesi dahil HTTP deneme sayısı. >1 ise kapasite baskısı vardı.';
COMMENT ON COLUMN public.ai_generation_logs.error_code IS
  '0320 — HTTP durum kodu (429, 503, 404…) ya da sınıf: timeout | schema | parse | empty | quota.';

-- ── 3) Log yazma ucu: yeni imza ───────────────────────────────────────────
-- 🔴 Ders 4 (0316): parametre eklemek YENİ overload yaratır; PostgREST iki
-- adaydan birini seçemez. Eski imza AÇIKÇA düşürülüyor.
DROP FUNCTION IF EXISTS public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb);

CREATE OR REPLACE FUNCTION public.ai_log_generation(
  p_feature        text,
  p_model          text,
  p_prompt_version text,
  p_input_hash     text,
  p_prompt_tokens  int,
  p_output_tokens  int,
  p_latency_ms     int,
  p_status         text,
  p_user_id        uuid DEFAULT NULL,
  p_error_message  text DEFAULT NULL,
  p_output_payload jsonb DEFAULT NULL,
  p_cached_tokens  int DEFAULT 0,
  p_attempts       int DEFAULT 1,
  p_error_code     text DEFAULT NULL,
  p_model_version  text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fiyat   public.ai_model_pricing%ROWTYPE;
  v_prompt  int := greatest(coalesce(p_prompt_tokens, 0), 0);
  -- Önbellek token'ı girdi token'ının ALT kümesidir; tutarsız veri maliyeti bozmasın.
  v_cached  int := least(greatest(coalesce(p_cached_tokens, 0), 0), greatest(coalesce(p_prompt_tokens, 0), 0));
  v_output  int := greatest(coalesce(p_output_tokens, 0), 0);
  v_cost    numeric(12, 6);
  v_id      uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_fiyat FROM public.ai_model_pricing WHERE model = p_model;

  IF FOUND THEN
    v_cost := ((v_prompt - v_cached)::numeric / 1000000) * v_fiyat.input_usd_per_1m
            + (v_cached::numeric / 1000000) * coalesce(v_fiyat.cached_input_usd_per_1m, v_fiyat.input_usd_per_1m)
            + (v_output::numeric / 1000000) * v_fiyat.output_usd_per_1m;
  ELSE
    v_cost := NULL;  -- fiyatı bilinmeyen model: UYDURULMAZ
  END IF;

  INSERT INTO public.ai_generation_logs (
    user_id, feature, model, prompt_version, input_hash,
    prompt_tokens, output_tokens, total_tokens, latency_ms,
    estimated_cost, status, error_message, output_payload,
    cached_tokens, attempts, error_code, model_version
  )
  VALUES (
    p_user_id, p_feature, p_model, p_prompt_version, p_input_hash,
    v_prompt, v_output, v_prompt + v_output,
    greatest(coalesce(p_latency_ms, 0), 0),
    v_cost, p_status, left(p_error_message, 500), p_output_payload,
    v_cached, greatest(coalesce(p_attempts, 1), 1), left(p_error_code, 40), left(p_model_version, 80)
  )
  RETURNING generation_id INTO v_id;

  RETURN v_id;
END;
$$;

-- 🔴 Ders 16: GRANT var olanı geri ALMAZ — önce REVOKE.
REVOKE EXECUTE ON FUNCTION public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb, int, int, text, text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb, int, int, text, text) TO service_role;

-- ── 4) Maliyet özeti: önbellek + deneme görünür ───────────────────────────
-- Dönüş tipi değiştiği için CREATE OR REPLACE yetmez; düşür ve yeniden kur.
DROP FUNCTION IF EXISTS public.ai_maliyet_ozeti(int);

CREATE FUNCTION public.ai_maliyet_ozeti(p_gun_sayisi int DEFAULT 30)
RETURNS TABLE (
  gun               date,
  feature           text,
  model             text,
  cagri             bigint,
  basarili          bigint,
  hatali            bigint,
  yeniden_denenen   bigint,
  toplam_token      bigint,
  onbellek_token    bigint,
  ort_gecikme_ms    integer,
  p95_gecikme_ms    integer,
  toplam_usd        numeric,
  fiyati_bilinmeyen bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.created_at::date,
    l.feature,
    l.model,
    count(*),
    count(*) FILTER (WHERE l.status = 'success'),
    count(*) FILTER (WHERE l.status = 'error'),
    count(*) FILTER (WHERE l.attempts > 1),
    sum(l.total_tokens)::bigint,
    sum(l.cached_tokens)::bigint,
    round(avg(l.latency_ms))::integer,
    round(percentile_cont(0.95) WITHIN GROUP (ORDER BY l.latency_ms))::integer,
    round(sum(l.estimated_cost), 6),
    count(*) FILTER (WHERE l.estimated_cost IS NULL)
  FROM public.ai_generation_logs l
  WHERE l.created_at >= now() - make_interval(days => greatest(p_gun_sayisi, 1))
  GROUP BY 1, 2, 3
  ORDER BY 1 DESC, 12 DESC NULLS LAST;
$$;

REVOKE EXECUTE ON FUNCTION public.ai_maliyet_ozeti(int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_maliyet_ozeti(int) TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — önbellekli maliyet doğru mu, tek imza mı, yetki kapalı mı?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_cost numeric;
  v_n    int;
BEGIN
  -- 10.000 girdi (4.000'i önbellekte) + 200 çıktı, gemini-2.5-flash:
  --   6000/1e6*0.30 = 0.0018 ; 4000/1e6*0.03 = 0.00012 ; 200/1e6*2.50 = 0.0005
  --   toplam 0.00242
  SELECT round(((10000 - 4000)::numeric / 1e6) * input_usd_per_1m
             + (4000::numeric / 1e6) * cached_input_usd_per_1m
             + (200::numeric / 1e6) * output_usd_per_1m, 6)
    INTO v_cost
  FROM public.ai_model_pricing WHERE model = 'gemini-2.5-flash';

  IF v_cost IS DISTINCT FROM 0.002420 THEN
    RAISE EXCEPTION '0320 KIRIK: onbellekli maliyet % (beklenen 0.002420)', v_cost;
  END IF;

  SELECT count(*) INTO v_n
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'ai_log_generation';
  IF v_n <> 1 THEN
    RAISE EXCEPTION '0320 KIRIK: ai_log_generation icin % imza (1 olmali)', v_n;
  END IF;

  SELECT count(*) INTO v_n
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname IN ('ai_log_generation', 'ai_maliyet_ozeti')
    AND (has_function_privilege('authenticated', p.oid, 'EXECUTE')
      OR has_function_privilege('anon', p.oid, 'EXECUTE')
      OR NOT has_function_privilege('service_role', p.oid, 'EXECUTE'));
  IF v_n <> 0 THEN
    RAISE EXCEPTION '0320 KIRIK: % fonksiyonun yetkisi yanlis', v_n;
  END IF;

  RAISE NOTICE '0320 nobetci gecti: onbellekli maliyet dogru, tek imza, yetki kapali';
END;
$$;
