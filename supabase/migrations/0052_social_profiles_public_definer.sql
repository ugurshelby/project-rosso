-- ============================================================
-- 0052_social_profiles_public_definer.sql
-- KRİTİK bug: social_profiles_public view'ı "public" olmasına rağmen HİÇ KİMSENİN
-- başka kullanıcı profilini okuyamamasına yol açıyordu.
--
-- Neden: view security_invoker=true idi → altındaki social_profiles tablosunun
-- RLS'ini ÇAĞIRAN kullanıcı olarak uygular. social_profiles SELECT policy'si
-- (sp_select_own) yalnız `auth.uid() = user_id` → yani herkes SADECE kendi
-- satırını okuyabiliyor. Sonuç: view başkalarını hiç döndürmüyor →
--   - /u/[username] başkasının profilini açamıyor (404 / boş)
--   - /messages sohbet listesinde karşı taraf "Kullanıcı" görünüyor (isim/foto yok)
--   - /discover profil zenginleştirmesi eksik
--
-- Çözüm: view'ı security_invoker=false (definer) yap. View base tabloyu tanım
-- sahibinin yetkisiyle okur (RLS bypass), AMA güvenlik view'ın KENDİ yapısıyla
-- korunur: gender_pref + ham birth_date KOLONLARI zaten dışarıda (yalnız hesaplı
-- age), ve WHERE ile block filtresi (are_blocked) uygulanır. Yani gizli veri
-- sızmaz; yalnız zaten public olması amaçlanan alanlar görünür.
-- ============================================================

CREATE OR REPLACE VIEW public.social_profiles_public
WITH (security_invoker = false) AS
SELECT
  sp.user_id,
  sp.username,
  sp.display_name,
  sp.bio,
  sp.gender,
  date_part('year', age(sp.birth_date))::int AS age,
  sp.is_discoverable,
  sp.created_at
FROM public.social_profiles sp
WHERE NOT public.are_blocked(auth.uid(), sp.user_id);

GRANT SELECT ON public.social_profiles_public TO authenticated;

COMMENT ON VIEW public.social_profiles_public IS
  'Public profil okuma yüzeyi. security_invoker=false: base tablo RLS''ini bypass eder ama gender_pref + ham birth_date KOLON düzeyinde dışlanır (yalnız hesaplı age) + block filtreli. gizli veri sızmaz.';
