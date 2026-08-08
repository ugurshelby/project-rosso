-- 0140 — recaps RLS init-plan düzeltmesi (2026-07-28 performans turu)
--
-- Sorun (Supabase performance advisor, canlı ölçüm): recaps_select_own
-- policy'si qual = (user_id = auth.uid()). auth.uid() burada SARILMAMIŞ →
-- planlayıcı onu her SATIR için yeniden değerlendiriyor (initplan optimizasyonu
-- kaçıyor). Kullanıcının 163 recap'i büyümedikçe küçük ama recap liste/detay
-- açılışında ölçülebilir yük; advisor WARN.
--
-- Düzeltme: auth.uid()'i (select auth.uid()) ile sar → planlayıcı bir kez
-- değerlendirir (initplan), satır başına değil. Mantık BİREBİR aynı, davranış
-- değişmez — yalnız değerlendirme sayısı düşer.
-- Ref: https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
--
-- Forward-fix (§1.8): eski policy'yi DROP IF EXISTS + yeniden CREATE. Veri
-- kaybı yok (yalnız erişim kuralı yeniden tanımlanıyor, tablo/satır dokunulmaz).
-- Idempotent: iki kez çalışsa da son hâl aynı.

DROP POLICY IF EXISTS recaps_select_own ON public.recaps;

CREATE POLICY recaps_select_own ON public.recaps
  FOR SELECT
  USING (user_id = (select auth.uid()));
