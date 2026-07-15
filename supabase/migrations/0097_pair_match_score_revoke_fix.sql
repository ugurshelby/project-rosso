-- ============================================================
-- 0097_pair_match_score_revoke_fix.sql
-- 0096'nın DROP+CREATE'i pair_match_score'u yeniden anon'a açık bıraktı
-- (yalnız "FROM anon" yazıldı, "FROM public" unutuldu — 0095'in düzelttiği
-- aynı hata deseni: Postgres yeni fonksiyona varsayılan PUBLIC EXECUTE verir,
-- anon PUBLIC'in üyesidir). Uygulama sonrası doğrulamada bulundu, aynı turda
-- kapatıldı.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) TO authenticated, service_role;
