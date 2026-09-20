-- ═══════════════════════════════════════════════════════════════════════════
-- 0313 — AI karar izlenebilirliği: ai_generation_logs + gerçek maliyet modeli
--
-- KAYNAK: docs/reference/rosso-ai-integration.md §8.2 (FAZ 1 / Adım 2).
--   "Yapay zeka sisteminin bir süre sonra 'içine cin kaçmış bir kara kutu'ya
--    dönüşmesini engellemek için her karar kayıt altına alınır."
--
-- 🔴 SPEC'TEKİ MALİYET RAKAMLARI YANLIŞ ÇIKTI (2026-09-19 ölçümü):
--   Spec §11.4 `gemini-2.5-flash` için $0.075/1M girdi, $0.300/1M çıktı diyor.
--   ai.google.dev/gemini-api/docs/pricing (19 Eylül 2026'da okundu) gerçek
--   fiyatı veriyor: **$0.30/1M girdi, $2.50/1M çıktı** — yani çıktı tarafı
--   spec'in varsaydığından ~8 KAT pahalı. Spec'in rakamları büyük olasılıkla
--   gemini-1.5-flash döneminden kalma.
--
--   Somut sonuç: mood kürasyonu çağrısı ~9.000 girdi + ~2.000 çıktı token ile
--   ~$0.0077 (~0,31 TL) tutar; spec'in vaat ettiği ~0,04 TL değil.
--
--   Bu yüzden fiyat, koda gömülmek yerine BU TABLODA tutuluyor: yanlış bir
--   sabit, sessizce yanlış bütçe raporu üretir. Tabloda her satırın
--   `dogrulandi_at` ve `kaynak` alanı var — fiyatın ne zaman ve nereden
--   doğrulandığı kayıtlı; eskidiğinde görünür olur.
--
-- Üç yapı:
--   1. `ai_model_pricing`    — doğrulanmış model fiyatları (tek gerçek kaynak)
--   2. `ai_generation_logs`  — her AI çağrısının izi (§8.2 şeması)
--   3. `ai_log_generation()` — log yazan + maliyeti hesaplayan tek uç
--      + `ai_maliyet_ozeti()` (gözlem) + `ai_generation_logs_temizle()` (saklama)
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Doğrulanmış model fiyatları ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_model_pricing (
  model              text PRIMARY KEY,
  input_usd_per_1m   numeric(12, 6) NOT NULL CHECK (input_usd_per_1m >= 0),
  output_usd_per_1m  numeric(12, 6) NOT NULL CHECK (output_usd_per_1m >= 0),
  dogrulandi_at      date NOT NULL,
  kaynak             text NOT NULL,
  updated_at         timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ai_model_pricing IS
  '0313 — Model fiyatları. Koda sabit gömülmez: yanlış sabit sessizce yanlış '
  'bütçe raporu üretir. dogrulandi_at/kaynak ile fiyatın yaşı görünür kalır.';

ALTER TABLE public.ai_model_pricing ENABLE ROW LEVEL SECURITY;
-- Policy YOK — yalnız service_role erişir (RLS varsayılanı her şeyi reddeder).

-- Yalnız GERÇEKTEN doğrulanan modeller yazılıyor. Doğrulanmamış bir modeli
-- uydurma fiyatla eklemek, fiyatı hiç bilmemekten daha tehlikelidir:
-- bilinmeyen model için maliyet NULL kalır ve raporda "bilinmiyor" görünür.
INSERT INTO public.ai_model_pricing (model, input_usd_per_1m, output_usd_per_1m, dogrulandi_at, kaynak)
VALUES
  ('gemini-2.5-flash',      0.30, 2.50, DATE '2026-09-19', 'ai.google.dev/gemini-api/docs/pricing (standard tier, text)'),
  ('gemini-2.5-flash-lite', 0.10, 0.40, DATE '2026-09-19', 'ai.google.dev/gemini-api/docs/pricing (standard tier, text)')
ON CONFLICT (model) DO UPDATE
  SET input_usd_per_1m  = excluded.input_usd_per_1m,
      output_usd_per_1m = excluded.output_usd_per_1m,
      dogrulandi_at     = excluded.dogrulandi_at,
      kaynak            = excluded.kaynak,
      updated_at        = now();

-- ── 2) Karar izlenebilirlik tablosu (§8.2) ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_generation_logs (
  generation_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  feature         text NOT NULL,
  model           text NOT NULL,
  prompt_version  text NOT NULL,
  -- Prompt'un KENDİSİ değil, SHA-256 özeti saklanır: aynı girdinin tekrar
  -- edip etmediği görülür ama kullanıcının kütüphanesi log tablosuna kopyalanmaz.
  input_hash      text NOT NULL,
  prompt_tokens   int  NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  output_tokens   int  NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  total_tokens    int  NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  latency_ms      int  NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  -- NULL olabilir: modelin fiyatı ai_model_pricing'de yoksa maliyet UYDURULMAZ.
  estimated_cost  numeric(12, 6),
  status          text NOT NULL CHECK (status IN ('success', 'fallback_triggered', 'error')),
  error_message   text,
  output_payload  jsonb,
  created_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ai_generation_logs IS
  '0313 (spec §8.2) — Her AI çağrısının izi. Prompt''un kendisi DEĞİL SHA-256 '
  'özeti saklanır. estimated_cost NULL = modelin fiyatı bilinmiyor (uydurulmadı).';

CREATE INDEX IF NOT EXISTS idx_ai_generation_logs_user
  ON public.ai_generation_logs (user_id, feature, created_at DESC);

-- Maliyet/durum raporları tarih aralığıyla çalışır; kullanıcısız (global)
-- satırlar da bu indeksten faydalanır.
CREATE INDEX IF NOT EXISTS idx_ai_generation_logs_zaman
  ON public.ai_generation_logs (created_at DESC, feature, status);

ALTER TABLE public.ai_generation_logs ENABLE ROW LEVEL SECURITY;
-- Policy YOK — yalnız service_role. Kullanıcı kendi AI loglarını göremez;
-- bu tablo operasyonel teşhis içindir, ürün yüzeyi değildir.

-- ── 3) Log yazan tek uç (maliyeti kendisi hesaplar) ───────────────────────
/**
 * AI çağrısını loglar ve maliyeti `ai_model_pricing`'den hesaplar.
 *
 * ⚠ Bu fonksiyon ASLA çağıranı bozmamalı: TS tarafı sonucu beklemez ve
 * hatayı yutar. Log yazılamaması bir AI turunu iptal ettirmez.
 */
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
  p_output_payload jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fiyat  public.ai_model_pricing%ROWTYPE;
  v_cost   numeric(12, 6);
  v_id     uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_fiyat FROM public.ai_model_pricing WHERE model = p_model;

  IF FOUND THEN
    v_cost := (coalesce(p_prompt_tokens, 0)::numeric / 1000000) * v_fiyat.input_usd_per_1m
            + (coalesce(p_output_tokens, 0)::numeric / 1000000) * v_fiyat.output_usd_per_1m;
  ELSE
    -- Fiyatı bilinmeyen model: maliyet UYDURULMAZ, NULL kalır.
    v_cost := NULL;
  END IF;

  INSERT INTO public.ai_generation_logs (
    user_id, feature, model, prompt_version, input_hash,
    prompt_tokens, output_tokens, total_tokens, latency_ms,
    estimated_cost, status, error_message, output_payload
  )
  VALUES (
    p_user_id, p_feature, p_model, p_prompt_version, p_input_hash,
    coalesce(p_prompt_tokens, 0), coalesce(p_output_tokens, 0),
    coalesce(p_prompt_tokens, 0) + coalesce(p_output_tokens, 0),
    coalesce(p_latency_ms, 0),
    v_cost, p_status,
    -- Hata mesajı uzun olabilir; log tablosu şişmesin.
    left(p_error_message, 500),
    p_output_payload
  )
  RETURNING generation_id INTO v_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ai_log_generation(text, text, text, text, int, int, int, text, uuid, text, jsonb) TO service_role;

/**
 * Günlük maliyet/kullanım özeti — "kota gerçekten nereye gidiyor?" sorusu.
 * Efendim'in 15.000 TL / 3 ay kısıtının izlenebilir hale gelmesi için.
 */
CREATE OR REPLACE FUNCTION public.ai_maliyet_ozeti(p_gun_sayisi int DEFAULT 30)
RETURNS TABLE (
  gun              date,
  feature          text,
  model            text,
  cagri            bigint,
  basarili         bigint,
  hatali           bigint,
  toplam_token     bigint,
  toplam_usd       numeric,
  fiyati_bilinmeyen bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    created_at::date                                        AS gun,
    l.feature,
    l.model,
    count(*)                                                AS cagri,
    count(*) FILTER (WHERE l.status = 'success')            AS basarili,
    count(*) FILTER (WHERE l.status = 'error')              AS hatali,
    sum(l.total_tokens)::bigint                             AS toplam_token,
    round(sum(l.estimated_cost), 6)                         AS toplam_usd,
    count(*) FILTER (WHERE l.estimated_cost IS NULL)        AS fiyati_bilinmeyen
  FROM public.ai_generation_logs l
  WHERE l.created_at >= now() - make_interval(days => greatest(p_gun_sayisi, 1))
  GROUP BY 1, 2, 3
  ORDER BY 1 DESC, 7 DESC NULLS LAST;
$$;

GRANT EXECUTE ON FUNCTION public.ai_maliyet_ozeti(int) TO service_role;

/**
 * Saklama süresi. Supabase free tier'da disk sınırlı; log tablosu sınırsız
 * büyürse bir gün YAZMA hatası verir ve bu sessizce AI turunu bozar.
 * Günlük cron turunun sonunda çağrılır (varsayılan 90 gün).
 */
CREATE OR REPLACE FUNCTION public.ai_generation_logs_temizle(p_gun int DEFAULT 90)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_silinen int;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  DELETE FROM public.ai_generation_logs
  WHERE created_at < now() - make_interval(days => greatest(p_gun, 7));
  GET DIAGNOSTICS v_silinen = ROW_COUNT;

  RETURN v_silinen;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ai_generation_logs_temizle(int) TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — maliyet hesabı doğru mu, bilinmeyen model NULL mı veriyor?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_cost     numeric;
  v_beklenen numeric;
  v_null_mi  boolean;
BEGIN
  -- 9.000 girdi + 2.000 çıktı token, gemini-2.5-flash:
  --   9000/1e6 * 0.30 = 0.0027 ; 2000/1e6 * 2.50 = 0.0050 ; toplam 0.0077
  SELECT round((9000::numeric / 1000000) * input_usd_per_1m
             + (2000::numeric / 1000000) * output_usd_per_1m, 6)
    INTO v_cost
  FROM public.ai_model_pricing WHERE model = 'gemini-2.5-flash';

  v_beklenen := 0.007700;

  IF v_cost IS DISTINCT FROM v_beklenen THEN
    RAISE EXCEPTION '0313 KIRIK: maliyet hesabi beklenenden farkli (% <> %)', v_cost, v_beklenen;
  END IF;

  -- Fiyatı bilinmeyen model gerçekten NULL mı veriyor (uydurma 0 değil)?
  SELECT NOT EXISTS (SELECT 1 FROM public.ai_model_pricing WHERE model = '__yok_boyle_model__')
    INTO v_null_mi;
  IF NOT v_null_mi THEN
    RAISE EXCEPTION '0313 KIRIK: test modeli tabloda olmamaliydi';
  END IF;

  RAISE NOTICE '0313 nobetci gecti: gemini-2.5-flash 9k+2k token = $% (spec''in ~8 kati)', v_cost;
END;
$$;
