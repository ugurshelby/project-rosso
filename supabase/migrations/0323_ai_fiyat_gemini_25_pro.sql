-- 0323_ai_fiyat_gemini_25_pro.sql
-- Journey KAPANIŞ metni (Katman D, editorial-journey.ts) tek seferlik ve en görünür metin
-- olduğu için `gemini-2.5-pro` ile yazılır. Maliyet günlüğü (`ai_log_generation`) fiyatı
-- `ai_model_pricing`'ten okur; satır yoksa `estimated_cost` NULL kalırdı.
--
-- Fiyat: ai.google.dev/gemini-api/docs/pricing (standart katman, ≤200k token istem):
-- girdi $1,25 / çıktı $10,00 per 1M (çıktı düşünme token'larını DA içerir). Doğrulandı 2026-09-19.
-- Önbellek: örtük önbellek girdi fiyatının %10'u (0320 ile aynı kural).

INSERT INTO public.ai_model_pricing (model, input_usd_per_1m, output_usd_per_1m, cached_input_usd_per_1m, dogrulandi_at, kaynak)
VALUES (
  'gemini-2.5-pro', 1.25, 10.00, 0.125, DATE '2026-09-19',
  'ai.google.dev/gemini-api/docs/pricing (standard tier, text, <=200k prompt) + onbellek: %90 indirim'
)
ON CONFLICT (model) DO UPDATE SET
  input_usd_per_1m = EXCLUDED.input_usd_per_1m,
  output_usd_per_1m = EXCLUDED.output_usd_per_1m,
  cached_input_usd_per_1m = EXCLUDED.cached_input_usd_per_1m,
  dogrulandi_at = EXCLUDED.dogrulandi_at,
  kaynak = EXCLUDED.kaynak,
  updated_at = now();
