-- ── Security advisor fixes (2026-06-22) ──────────────────────────────────────
-- Ref: get_advisors WARN — anon_security_definer_function_executable
--
-- 1) get_top_tracks_for_rule: worker service-role ile çağırır, anon erişmemeli
REVOKE EXECUTE ON FUNCTION public.get_top_tracks_for_rule(
  uuid, timestamptz, timestamptz, boolean, integer, integer, integer, integer
) FROM anon;

-- 2) update_user_preferences_updated_at: trigger fonksiyonu, direkt RPC gereksiz
--    Supabase trigger'lar bu fonksiyonu postgres role ile çağırır, anon/authenticated EXECUTE gereksiz
REVOKE EXECUTE ON FUNCTION public.update_user_preferences_updated_at() FROM anon;
REVOKE EXECUTE ON FUNCTION public.update_user_preferences_updated_at() FROM authenticated;

-- NOT: rls_auto_enable() Supabase iç fonksiyonu — doğrudan müdahale edilmez.
-- NOT: export_queue_send authenticated erişimi kasıtlı (kullanıcı kendi jobını kuyruğa alır).
-- NOT: daily_listening_stats MV verisi user_id filtreli, anon erişimi RLS ile korunuyor.
-- NOT: pg_trgm public schema'da — FAZ G.2 fuzzy match için gerekli, bilinçli borç.
