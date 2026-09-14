-- 0295_revoke_artist_idf_api_access.sql
-- Supabase Security Advisor uyarısı: Materialized view exposed via Data API
-- `artist_idf` materialized view'ı RLS desteklemez ve Data API üzerinden
-- anon / authenticated rollerine açık olmamalıdır.
-- Tüm eşleşme motoru fonksiyonları SECURITY DEFINER çalıştığı için
-- bu izinlerin kaldırılması iç hesaplamaları etkilemez, API riskini tamamen çözer.

REVOKE ALL ON "public"."artist_idf" FROM anon, authenticated, public;
