-- ============================================================
-- 0109 — Önleyicinin DOĞRU formu: GLOBAL default privilege.
--
-- Ölçümle kanıtlandı (canlı probe, 2026-07-18 gece oturumu): şema-hedefli
--   ALTER DEFAULT PRIVILEGES ... IN SCHEMA public REVOKE ... FROM PUBLIC  (0107)
-- yerleşik (built-in) PUBLIC EXECUTE varsayılanını KALDIRAMAZ. Postgres
-- semantiği: şema-hedefli default-privilege girişleri yerleşik varsayılanın
-- ÜSTÜNE EKLENİR; yerleşik "her yeni fonksiyon PUBLIC'e açık" davranışını
-- yalnız GLOBAL (şemasız) form değiştirebilir.
--
-- Bu üçlünün (0107+0108+0109) toplam sonucu — probe ile doğrulandı:
--   yeni fonksiyon ACL'i = {postgres, authenticated, service_role}
--   anon_exec = false, PUBLIC girişi yok.
-- REVOKE-FROM-PUBLIC unutma sınıfı (en az 7 vaka: 0052, 0095, 0096→0097,
-- 0098, 0099, 0106×7) yapısal olarak kapandı: unutulan şey artık güvenli
-- varsayılan. anon'a bilinçli açılacak fonksiyon açıkça GRANT yazar.
-- ============================================================
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
