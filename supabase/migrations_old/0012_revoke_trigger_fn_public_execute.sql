-- ── Security advisor fix: trigger fonksiyonlarından PUBLIC EXECUTE kaldır (2026-06-22) ──
-- Ref: get_advisors WARN — anon/authenticated_security_definer_function_executable
--
-- Kök neden: 0009 yalnızca `FROM anon`/`FROM authenticated` revoke etti, ama Postgres'te
-- fonksiyonlar varsayılan olarak `PUBLIC`'e EXECUTE grant'ler. PUBLIC ⊇ anon + authenticated
-- olduğundan, PUBLIC grant durduğu sürece anon hâlâ /rest/v1/rpc üzerinden çağırabiliyordu.
-- Bu yüzden advisor uyarısı 0009'dan sonra da devam etti.
--
-- Buradaki iki fonksiyon da TRIGGER fonksiyonudur (updated_at damgalama). Supabase
-- trigger'ları bunları sahip (definer/postgres) rolüyle çağırır; doğrudan RPC ile
-- çağrılmaları anlamsız ve gereksiz saldırı yüzeyidir. PUBLIC EXECUTE tamamen kaldırılır.

-- 1) set_export_jobs_updated_at — 0012 (export_jobs.updated_at) ile gelen trigger fn,
--    0009 kapsamında değildi → anon/authenticated/PUBLIC hâlâ açıktı.
REVOKE EXECUTE ON FUNCTION public.set_export_jobs_updated_at() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_export_jobs_updated_at() FROM anon;
REVOKE EXECUTE ON FUNCTION public.set_export_jobs_updated_at() FROM authenticated;

-- 2) update_user_preferences_updated_at — 0009 anon/authenticated revoke etmişti ama
--    PUBLIC grant'i kalmıştı → advisor uyarısı sürüyordu. PUBLIC'i de kaldır.
REVOKE EXECUTE ON FUNCTION public.update_user_preferences_updated_at() FROM PUBLIC;

-- NOT: get_top_tracks_for_rule + rls_auto_enable BİLİNÇLİ olarak bu migration dışında.
--   - get_top_tracks_for_rule: app/worker authenticated/service_role ile çağırabiliyor;
--     authenticated revoke'u uygulamayı kırma riski taşır → ayrı değerlendirme gerekir.
--   - rls_auto_enable: Supabase iç mekanizmasıyla ilişkili olabilir → dokunulmadı (0009 notu).
