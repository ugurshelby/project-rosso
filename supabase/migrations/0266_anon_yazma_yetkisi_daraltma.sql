-- 0266 — FAZ SQLI-SERTLEŞTİRME · S1: `anon` rolünden yazma yetkisi çekilir
--
-- Denetim raporu: docs/decisions/sql-injection-denetimi-2026-08-10.md §4
--
-- ÖLÇÜLDÜ: `anon` (giriş yapmamış ziyaretçi) **64 tabloda** DELETE ·
-- INSERT · UPDATE · TRUNCATE · REFERENCES · TRIGGER yetkilerine sahipti.
--
-- ⚠ Bugün sömürülebilir DEĞİLDİ — RLS 66/66 tabloda açık. Ama bu
--   **tek katmanlı savunma**: bir gün biri yeni tablo eklerken policy
--   yazmayı unutursa ya da bir policy yanlış kurulursa, `anon` doğrudan
--   `TRUNCATE` çekebilirdi.
--
-- ═══════════════════════════════════════════════════════════════════
-- ÖNCE ÖLÇÜLDÜ: "anon'un yazdığı bir akış var mı?"
-- ═══════════════════════════════════════════════════════════════════
-- Raporun şartı buydu (kayıt öncesi form, çerez tercihi vb. kırılabilirdi).
-- Cevap ölçüldü:
--
--   `anon`/`public` rolüne açık YAZMA policy'si   : 45
--   Bunlardan `auth.uid()` GEREKTİREN             : 45   ← hepsi
--   `auth.uid()` gerektirmeyen                    :  0
--
-- `anon` oturumsuzdur → `auth.uid()` NULL → hiçbir policy'den geçemez.
-- Yani bu yetkiler **fiilen zaten kullanılamıyordu**; çekilmeleri
-- hiçbir akışı kırmaz. Ölçüm olmadan uygulansaydı bu bilinmezdi.
--
-- 🚫 `SELECT` KORUNUYOR: landing sayfası, public profil (`/u/…`) ve
--    çerez bandı gibi oturumsuz OKUMA yolları var.
-- 🚫 `authenticated` ve `service_role` DOKUNULMUYOR.

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format(
      'REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER '
      'ON public.%I FROM anon',
      r.tablename
    );
  END LOOP;
END;
$$;

-- Bundan sonra oluşacak tablolarda da aynı daraltma geçerli olsun.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM anon;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — hem daraltma hem KORUNMASI gerekenler
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_anon_yazma int;
  v_anon_select int;
  v_auth_yazma int;
BEGIN
  -- 1) anon'da yazma yetkisi KALMAMALI
  SELECT count(*) INTO v_anon_yazma
  FROM information_schema.role_table_grants
  WHERE table_schema='public' AND grantee='anon'
    AND privilege_type IN ('INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER');

  IF v_anon_yazma > 0 THEN
    RAISE EXCEPTION 'S1 EKSIK: anon hala % yazma yetkisi tasiyor', v_anon_yazma;
  END IF;

  -- 2) 🔴 anon SELECT DURMALI — landing/public profil bunu kullanıyor
  SELECT count(*) INTO v_anon_select
  FROM information_schema.role_table_grants
  WHERE table_schema='public' AND grantee='anon' AND privilege_type='SELECT';

  IF v_anon_select = 0 THEN
    RAISE EXCEPTION 'FAZLA DARALTILDI: anon SELECT yetkisi de gitti (public profil kirilir)';
  END IF;

  -- 3) 🔴 authenticated BOZULMAMALI — asil kullanici yolu
  SELECT count(*) INTO v_auth_yazma
  FROM information_schema.role_table_grants
  WHERE table_schema='public' AND grantee='authenticated'
    AND privilege_type IN ('INSERT','UPDATE','DELETE');

  IF v_auth_yazma = 0 THEN
    RAISE EXCEPTION 'REGRESYON: authenticated yazma yetkisi gitmis';
  END IF;

  RAISE NOTICE 'S1 nobetci gecti: anon yazma 0, anon SELECT %, authenticated yazma %',
    v_anon_select, v_auth_yazma;
END;
$$;
