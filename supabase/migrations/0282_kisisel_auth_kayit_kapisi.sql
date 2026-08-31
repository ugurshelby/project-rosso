-- Kişisel Rosso — auth.users'a yalnız sahip e-postası eklenebilir.
-- Supabase Auth panelinde "disable signups" ile aynı amaç; DB katmanı yedek.

CREATE OR REPLACE FUNCTION public.kisisel_auth_users_insert_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, public
AS $$
BEGIN
  IF NEW.email IS NULL OR lower(trim(NEW.email)) <> 'holocraftai@gmail.com' THEN
    RAISE EXCEPTION 'kayit_kapali'
      USING HINT = 'Kişisel Rosso — yalnız sahip hesabı.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS kisisel_auth_users_insert_guard ON auth.users;
CREATE TRIGGER kisisel_auth_users_insert_guard
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.kisisel_auth_users_insert_guard();
