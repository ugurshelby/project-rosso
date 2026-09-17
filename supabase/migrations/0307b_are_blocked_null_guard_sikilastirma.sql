-- 0307b_are_blocked_null_guard_sikilastirma.sql
-- 0307'nin hemen ardından, aynı gün (2026-09-17) uygulandı.
--
-- NEDEN AYRI BİR MIGRATION: 0307 ile eklenen guard naif yazılmıştı —
--   IF auth.uid() NOT IN (a, b) AND auth.role() <> 'service_role'
-- SQL'de `NULL NOT IN (a, b)` ifadesi TRUE değil **NULL** döner ve `IF NULL`
-- tetiklenmez. Yani `auth.uid()` NULL olduğunda (ya da a/b NULL olduğunda)
-- guard sessizce devre dışı kalıyordu — korumanın en çok gerektiği durumda.
--
-- Bu yüzden izin artık POZİTİF kuruluyor: yalnızca açıkça taraflardan biri
-- olan veya service_role olan geçebilir; geri kalan her durum (NULL dahil)
-- reddedilir.
--
-- Doğrulandı: authenticated rolü ve sahte JWT claim'i ile 4 senaryo koşuldu —
-- üçüncü şahıs çağrısı 'forbidden' ile kapandı, kendi-taraf çağrısı geçti.

CREATE OR REPLACE FUNCTION public.are_blocked(a uuid, b uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF NOT (
       auth.role() = 'service_role'
       OR (v_me IS NOT NULL AND (v_me = a OR v_me = b))
     ) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.blocks
    WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)
  );
END;
$function$;
