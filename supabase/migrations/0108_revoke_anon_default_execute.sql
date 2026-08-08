-- ============================================================
-- 0108 — Önleyicinin 2. katmanı: Supabase bootstrap'inin anon'a verdiği
-- VARSAYILAN EXECUTE'u kaldır.
--
-- 0107'deki şema-hedefli PUBLIC revoke'u gerekli ama yetersizdi — canlı probe
-- ile ölçüldü (§1.5): 0107 sonrası yeni oluşturulan fonksiyon HÂLÂ anon
-- tarafından çalıştırılabiliyordu. pg_default_acl'de postgres/public/functions
-- girişi anon'a DOĞRUDAN grant içeriyordu: {anon=X/postgres}.
--
-- authenticated/service_role varsayılanları bilinçli olarak korunur:
-- fonksiyonlarımızın hedef kitlesi zaten onlar (RLS + IDOR guard'lar ayrıca
-- korur); anon'a açılacak nadir bir fonksiyon açıkça GRANT alır.
-- ============================================================
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon;
