-- ============================================================
-- 0044_social_username_availability_rpc.sql
-- FAZ SOCIAL S2 — kayıt/onboarding: username benzersizlik kontrolü.
-- Otorite: spec §2 (RPC katmanı), EK B (kayıt).
--
-- Neden RPC? social_profiles.SELECT policy yalnız SAHİBİ görür ve
-- social_profiles_public view'ı block-filtreli + security_invoker. Onboarding
-- sırasında kullanıcı, HENÜZ profili yokken, TÜM havuza karşı benzersizlik
-- kontrolü yapmalı. Bu yüzden minimal, veri-sızdırmayan bir SECURITY DEFINER
-- fonksiyon: yalnız boolean döner (kime ait olduğunu asla açıklamaz).
-- ============================================================

CREATE OR REPLACE FUNCTION public.check_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_norm TEXT := lower(btrim(p_username));
BEGIN
  -- Yalnız oturumlu kullanıcı sorabilir (enum/scraping yüzeyini daraltır).
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  -- Format DB CHECK'iyle birebir: 3-30, [a-zA-Z0-9_]. Geçersiz → "uygun değil".
  IF v_norm !~ '^[a-z0-9_]{3,30}$' THEN
    RETURN false;
  END IF;

  -- CITEXT unique olduğu için karşılaştırma zaten case-insensitive; yine de
  -- kendi profilinin username'ini "alınmış" saymayalım (yeniden onboarding).
  RETURN NOT EXISTS (
    SELECT 1 FROM public.social_profiles sp
    WHERE sp.username = v_norm
      AND sp.user_id <> auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_username_available(TEXT) FROM public;
GRANT EXECUTE ON FUNCTION public.check_username_available(TEXT) TO authenticated;

COMMENT ON FUNCTION public.check_username_available(TEXT) IS
  'Onboarding username benzersizlik kontrolü. Yalnız boolean döner; sahibini/veriyi sızdırmaz. Oturum zorunlu.';
