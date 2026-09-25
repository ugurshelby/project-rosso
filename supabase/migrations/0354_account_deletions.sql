-- 0354: Hesap silme işareti artık sosyal profilden BAĞIMSIZ.
--
-- Sorun (V2): hesap silme (`/api/account/delete`), kurtarma guard'ı ve 30 günlük
-- purge cron'u `social_profiles.deleted_at`'e dayanıyordu. V2'de yeni kullanıcının
-- social_profiles satırı YOK → silme isteği "başarılı" dönüp hiçbir şey işaretlemiyordu
-- (KVKK: silme talebi kayboluyor). Bu tablo işareti tek, sosyal olmayan yerde tutar.
--
-- Eklemeli: yeni tablo; social_profiles'a dokunulmaz (eski sürüme dönüş mümkün).
-- Mevcut işaretli hesaplar geriye dönük taşınır.

CREATE TABLE IF NOT EXISTS public.account_deletions (
  user_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at     timestamptz NOT NULL DEFAULT now(),
  deleted_by     text NOT NULL,
  deleted_reason text
);

CREATE INDEX IF NOT EXISTS account_deletions_deleted_at_idx
  ON public.account_deletions (deleted_at);

ALTER TABLE public.account_deletions ENABLE ROW LEVEL SECURITY;
-- Politika YOK: yalnız service_role (RLS'i aşar) okur/yazar; istemci hiç göremez.
REVOKE ALL ON public.account_deletions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.account_deletions TO service_role;

INSERT INTO public.account_deletions (user_id, deleted_at, deleted_by, deleted_reason)
SELECT sp.user_id, sp.deleted_at, coalesce(sp.deleted_by, 'admin'), sp.deleted_reason
FROM public.social_profiles sp
WHERE sp.deleted_at IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

COMMENT ON TABLE public.account_deletions IS
  'Silinmek üzere işaretli hesaplar (30 gün grace, sonra purge). Yalnız service_role. (0354)';
