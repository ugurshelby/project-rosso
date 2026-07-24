-- ============================================================
-- 0129_recap_real_user_ids.sql
-- Efendim (2026-07-24): Recap yalnız GERÇEK kullanıcılara üretilir.
-- Test profilleri eşleşme girdisidir, recap tüketicisi değil.
--
-- ÖNEMLİ: recap_user_ids()'e DOKUNULMAZ — onu taste_runner da kullanıyor,
-- taste test profilleri için ÜRETİLMELİ (eşleşme motorunun girdisi). Sadece
-- recap için ayrı, is_test-filtreli bir liste RPC'si eklenir.
-- ============================================================

CREATE OR REPLACE FUNCTION public.recap_real_user_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT pe.user_id
  FROM public.play_events pe
  JOIN auth.users u ON u.id = pe.user_id
  WHERE pe.user_id IS NOT NULL
    AND COALESCE((u.raw_user_meta_data->>'is_test')::boolean, false) = false;
$$;

GRANT EXECUTE ON FUNCTION public.recap_real_user_ids() TO service_role;

-- Eski test recap'lerini temizle (297 kayıt, 30 test profili)
DELETE FROM public.recaps r WHERE NOT public.is_real_user(r.user_id);
