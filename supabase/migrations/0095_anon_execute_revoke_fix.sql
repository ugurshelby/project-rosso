-- ============================================================
-- 0095_anon_execute_revoke_fix.sql
-- Sağlık taraması (2026-07-15) buldu: 5 SECURITY DEFINER fonksiyon `anon`
-- rolüne EXECUTE izniyle açık kalmıştı — `pg_proc`'tan doğrudan ölçüldü
-- (has_function_privilege('anon', oid, 'EXECUTE') = true).
--
-- Kök neden: Postgres'te yeni oluşturulan fonksiyonlar varsayılan olarak
-- PUBLIC psödo-rolüne EXECUTE izniyle gelir; `anon` PUBLIC'in üyesidir.
-- `REVOKE ... FROM anon` yeterli değildir — `FROM public` da gerekir, aksi
-- halde anon PUBLIC üzerinden dolaylı yetkiyi korur. Bazı önceki
-- migration'larda (0080, 0085→0087 zinciri) `DROP FUNCTION` sonrası yeniden
-- `CREATE`/`CREATE OR REPLACE` edilen fonksiyonlarda bu ikinci revoke
-- unutulmuş.
--
-- Etkilenen 5 fonksiyon:
--   get_journey_lock_status, get_match_slots, get_ritual_state,
--   get_social_circle_candidates, get_suggestions
--
-- Risk değerlendirmesi: fonksiyonların hepsi `auth.uid()` guard'lı — anon
-- için auth.uid() NULL döner, bu yüzden çoğu satır boş dönmesi beklenir.
-- Ama önceki bir olayda (2026-07-12, anon_rpc_hole_fix) tam bu türden bir
-- açığın gerçekten sömürülüp kimliksiz istemcinin gerçek kullanıcı verisi
-- (mesafe/engel durumu) görebildiği kanıtlanmıştı — bu yüzden "muhtemelen
-- zararsız" güvencesine güvenilmez, savunma derinliği ilkesiyle kapatılır.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.get_journey_lock_status(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_ritual_state(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_social_circle_candidates(uuid, int) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_suggestions(uuid, int) FROM public, anon;

GRANT EXECUTE ON FUNCTION public.get_journey_lock_status(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_match_slots(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_ritual_state(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_social_circle_candidates(uuid, int) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_suggestions(uuid, int) TO authenticated, service_role;

-- ── Aynı hatanın tekrarlanmasına karşı: mevcut tüm SECURITY DEFINER
-- fonksiyonları tara, hâlâ anon/public'e açık kalan olursa (bu migration'ın
-- kapsadığı 5 dışında) bir uyarı fırlat — CI/manuel kontrol için erken uyarı.
DO $$
DECLARE
  v_leftover TEXT;
BEGIN
  SELECT string_agg(p.proname, ', ')
  INTO v_leftover
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND has_function_privilege('anon', p.oid, 'EXECUTE');

  IF v_leftover IS NOT NULL THEN
    RAISE WARNING 'anon hâlâ şu SECURITY DEFINER fonksiyonlara erişebiliyor: %', v_leftover;
  END IF;
END $$;
