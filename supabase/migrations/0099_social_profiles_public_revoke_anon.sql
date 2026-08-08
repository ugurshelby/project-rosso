-- ============================================================
-- 0099_social_profiles_public_revoke_anon.sql
-- Supabase Security Advisor (Security Definer View, CRITICAL) buldu:
-- social_profiles_public view'ı `anon` rolüne SELECT açıktı — migration 0052
-- yalnız "GRANT SELECT ... TO authenticated" yazmıştı, anon hiç REVOKE
-- edilmemişti (view varsayılan olarak PUBLIC'e SELECT alır, anon PUBLIC'in
-- üyesi — bugünün REVOKE-zinciri hatalarıyla aynı kök neden, farklı obje türü).
--
-- Gerçek risk (ölçüldü): view WHERE NOT are_blocked(auth.uid(), user_id)
-- filtresi kullanıyor. anon için auth.uid() NULL döner; are_blocked(NULL, x)
-- hiçbir zaman true olmaz (SQL NULL karşılaştırması) → filtre anon için hiç
-- iş görmüyor, kimliksiz istemci TÜM kullanıcıların username/display_name/
-- bio/gender/age/is_discoverable alanlarını block kısıtı olmadan çekebiliyordu.
-- ============================================================

REVOKE ALL ON public.social_profiles_public FROM public, anon;
GRANT SELECT ON public.social_profiles_public TO authenticated, service_role;
