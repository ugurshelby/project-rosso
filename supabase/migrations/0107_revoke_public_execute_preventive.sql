-- ============================================================
-- 0107 — REVOKE-FROM-PUBLIC sınıf hatasının KALICI çözümü
--
-- Desen en az 7 kez tekrarladı: 0052, 0095, 0096→0097, 0098, 0099 ve bu gece
-- 0106'nın 7 RPC'si (user_era_shift, user_genre_all_counts,
-- user_genre_primary_counts, user_hourly_play_counts, user_listening_stats,
-- user_streaks, user_weekday_pattern). Kök neden hep aynı: Postgres, CREATE
-- FUNCTION sonrası PUBLIC'e varsayılan EXECUTE verir; anon PUBLIC'in üyesi
-- olduğu için "GRANT ... TO authenticated, service_role" yazmak yetmez —
-- PUBLIC'ten açıkça REVOKE edilmediği sürece anon da çalıştırabilir.
-- (0106 fonksiyonlarında IDOR guard içeride olduğu için veri sızmadı; bu
-- yine de savunma-derinliği ihlali.)
--
-- ⚠ DEVAMI VAR: buradaki şema-hedefli ALTER DEFAULT PRIVILEGES tek başına
-- YETERSİZ çıktı (canlı probe ile ölçüldü) — tam çözüm 0108 (anon'un doğrudan
-- varsayılan grant'ı) + 0109 (yerleşik PUBLIC varsayılanını ezen GLOBAL form)
-- ile tamamlandı. Üçü birlikte sınıfı kapatır.
--
-- Bu migration üç şey yapar:
--  1) DÜZELTME: bu gece açık kalan 7 fonksiyondan PUBLIC+anon EXECUTE'u alır.
--  2) ÖNLEYİCİ (sınıfı öldüren adım): ALTER DEFAULT PRIVILEGES ile postgres
--     rolünün public şemasında OLUŞTURACAĞI her yeni fonksiyonda PUBLIC'in
--     varsayılan EXECUTE'u kaldırılır. Bundan sonra bir fonksiyon yalnız
--     açıkça GRANT verilen rollerce çalıştırılabilir — REVOKE unutmak
--     imkânsızlaşır (unutulan şey artık güvenli varsayılandır).
--  3) DENETİM: audit_secdef_anon_exec() — anon'un çalıştırabildiği SECURITY
--     DEFINER fonksiyonları listeler (service_role'e özel). Migration sonunda
--     DO bloğu bu invariant'ı doğrular; ihlal varsa migration FAIL olur.
-- ============================================================

-- ── 1. Düzeltme — 0106'nın 7 RPC'si ────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.user_hourly_play_counts(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_genre_all_counts(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_genre_primary_counts(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_era_shift(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_streaks(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_weekday_pattern(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_listening_stats(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;

-- ── 2. Önleyici — yeni fonksiyonlarda PUBLIC varsayılan EXECUTE'u kapat ─────
-- Migration'lar postgres rolüyle çalışır; postgres'in public şemasında
-- oluşturacağı GELECEKTEKİ fonksiyonlar için geçerlidir. Mevcut fonksiyonlara
-- dokunmaz. Bundan sonra her fonksiyon açık GRANT ister (şablonumuz zaten
-- GRANT EXECUTE ... TO authenticated, service_role yazıyor — artık bu yeterli).
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- ── 3. Denetim fonksiyonu + deploy-anı invariant kontrolü ───────────────────
CREATE OR REPLACE FUNCTION public.audit_secdef_anon_exec()
RETURNS TABLE (function_name text, function_args text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT p.proname::text, pg_get_function_identity_arguments(p.oid)
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND has_function_privilege('anon', p.oid, 'EXECUTE')
    -- Bilinçli istisnalar buraya eklenir (şu an yok):
    AND p.proname NOT IN ('__none__')
  ORDER BY p.proname;
$$;

-- Denetim fonksiyonunun kendisi de sınıf kuralına uyar: yalnız service_role.
REVOKE EXECUTE ON FUNCTION public.audit_secdef_anon_exec() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.audit_secdef_anon_exec() TO service_role;

-- Invariant: bu noktada anon'un çalıştırabildiği hiçbir SECURITY DEFINER
-- fonksiyon kalmamış olmalı. Kalmışsa migration patlar — sessiz sızıntı yok.
DO $$
DECLARE
  offender record;
  offender_list text := '';
BEGIN
  FOR offender IN SELECT * FROM public.audit_secdef_anon_exec() LOOP
    offender_list := offender_list || offender.function_name || '(' || offender.function_args || ') ';
  END LOOP;
  IF offender_list <> '' THEN
    RAISE EXCEPTION 'GÜVENLİK İHLALİ: anon''un çalıştırabildiği SECURITY DEFINER fonksiyonlar var: %', offender_list;
  END IF;
END $$;
