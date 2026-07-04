-- ============================================================
-- 0027_revoke_rls_auto_enable_exec.sql
-- Güvenlik hijyeni (Fable 5 denetimi 2026-07-04):
-- rls_auto_enable() bir EVENT TRIGGER fonksiyonudur (DDL sonrası otomatik RLS
-- açar). SECURITY DEFINER + anon/authenticated EXECUTE yetkisi yüzünden
-- /rest/v1/rpc/rls_auto_enable ile kimliksiz çağrılabiliyordu (Supabase advisor
-- 0028/0029 WARN). Gerçek istismar düşük (pg_event_trigger_ddl_commands() yalnız
-- trigger bağlamında çalışır), ama API şemasında anon'a açık SECURITY DEFINER
-- fonksiyon bulundurmak yanlış hijyen.
--
-- Bu REVOKE, event trigger'ın kendisini BOZMAZ: event trigger fonksiyonu sistem
-- tarafından owner bağlamında çalıştırılır, EXECUTE grant'ından bağımsızdır.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon, authenticated, PUBLIC;
