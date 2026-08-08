-- ============================================================
-- 0098_genre_contrast_raw_revoke_fix.sql
-- Genel tarama (2026-07-15) buldu: 0094'te genre_contrast_raw yalnız
-- "FROM anon" ile revoke edilmişti, "FROM public" unutulmuştu — 0095/0097
-- ile aynı hata deseni (Postgres yeni fonksiyona varsayılan PUBLIC EXECUTE
-- verir, anon PUBLIC'in üyesi).
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.genre_contrast_raw(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.genre_contrast_raw(uuid, uuid) TO authenticated, service_role;
