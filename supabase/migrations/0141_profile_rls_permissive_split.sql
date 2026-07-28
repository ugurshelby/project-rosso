-- 0141 — Fazladan permissive policy düzeltmesi (2026-07-28 performans turu)
--
-- Sorun (Supabase performance advisor, canlı ölçüm): üç tabloda bir SELECT
-- policy'si + bir ALL policy'si var. ALL komutu SELECT'i de KAPSADIĞI için,
-- her SELECT sorgusunda İKİ policy birden değerlendiriliyor (multiple
-- permissive policies) → gereksiz yük. Etkilenen tablolar:
--   • profile_interests : "Herkes okur" (SELECT true) + "kendi yazar" (ALL)
--   • profile_prompts   : "Herkes okur" (SELECT true) + "kendi yazar" (ALL)
--   • profile_photos    : pp_select (SELECT + blok kontrolü) + pp_write (ALL)
--
-- Düzeltme: ALL policy'lerini yalnız YAZMA komutlarına (INSERT/UPDATE/DELETE)
-- daralt. SELECT zaten ayrı "okur" policy'siyle sağlanıyor → yazma yetkisi
-- BİREBİR korunur, yalnız SELECT yolunda ikinci policy değerlendirilmez.
-- qual/with_check ifadeleri değişmez (zaten (select auth.uid()) sarılı).
--
-- ⚠ Güvenlik notu (§5): Bu değişiklik YAZMA yolunu etkiler. Analiz:
--   - Eski ALL policy'nin izin verdiği yazma = (user_id = auth.uid()).
--   - Yeni INSERT/UPDATE/DELETE policy'leri AYNI koşulu taşır → aynı satırlar
--     yazılabilir, fazlası değil. Kullanıcı yine yalnız kendi kaydını yazar.
--   - SELECT tarafında hiçbir kayıp yok: "okur" policy'si dokunulmadı.
--
-- Forward-fix (§1.8): eski ALL policy'yi DROP IF EXISTS + üç komut policy'si
-- CREATE. Veri kaybı yok (erişim kuralı yeniden tanımı). Idempotent.

-- ── profile_interests ────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanici kendi interests yazar" ON public.profile_interests;

CREATE POLICY profile_interests_insert_own ON public.profile_interests
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY profile_interests_update_own ON public.profile_interests
  FOR UPDATE USING ((select auth.uid()) = user_id)
             WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY profile_interests_delete_own ON public.profile_interests
  FOR DELETE USING ((select auth.uid()) = user_id);

-- ── profile_prompts ──────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanici kendi prompts yazar" ON public.profile_prompts;

CREATE POLICY profile_prompts_insert_own ON public.profile_prompts
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY profile_prompts_update_own ON public.profile_prompts
  FOR UPDATE USING ((select auth.uid()) = user_id)
             WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY profile_prompts_delete_own ON public.profile_prompts
  FOR DELETE USING ((select auth.uid()) = user_id);

-- ── profile_photos ───────────────────────────────────────────────────────────
DROP POLICY IF EXISTS pp_write ON public.profile_photos;

CREATE POLICY pp_insert ON public.profile_photos
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY pp_update ON public.profile_photos
  FOR UPDATE USING ((select auth.uid()) = user_id)
             WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY pp_delete ON public.profile_photos
  FOR DELETE USING ((select auth.uid()) = user_id);
