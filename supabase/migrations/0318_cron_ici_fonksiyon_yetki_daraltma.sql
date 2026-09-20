-- ═══════════════════════════════════════════════════════════════════════════
-- 0318 — GÜVENLİK: cron-içi AI fonksiyonlarında en az yetki (0309-0312 mirası)
--
-- 0317 yalnız 0313-0316'da eklenenleri kapattı. Bu migration, ondan ÖNCEKİ
-- turda (0309-0312) eklenmiş ve yalnız cron/worker tarafından çağrılan
-- fonksiyonları da kapatır.
--
-- HANGİLERİ VE NEDEN GÜVENLİ — her biri ölçülerek doğrulandı (2026-09-19):
--   • ai_kota_tuket / ai_hata_kaydet / ai_gunluk_hata_sayisi
--       → tek çağıran `web/src/lib/ai/vertex-core.ts`, service client ile.
--   • mood_needs_ai_recuration / save_mood_pkg_payload
--       → tek çağıran `web/src/lib/services/mood-pkg.ts`, service client ile.
--   • build_mood_pkg
--       → `mood-pkg.ts` (service client) + `worker/app/pipeline/mood_pkg_runner.py`.
--         Worker'ın istemcisi `worker/app/db.py` → `supabase_service_role_key`
--         ile kuruluyor, yani `authenticated` yetkisine ihtiyacı YOK.
--
-- KAPATILAN GERÇEK RİSK: `build_mood_pkg(p_user_id, p_mood_key)` SECURITY
-- DEFINER'dı ve içinde çağıranın kimliğini doğrulayan bir kontrol YOKTU.
-- Giriş yapmış herhangi bir kullanıcı, BAŞKA bir kullanıcının user_id'sini
-- vererek onun mood paketini yeniden ürettirebilirdi (IDOR). Veri okunmuyordu
-- ama başkasının verisi üzerinde yazma tetiklemek yine de sınır ihlalidir.
--
-- ⚠ `mood_playlist` BİLEREK DIŞARIDA BIRAKILDI: `src/lib/analytics/mood.ts`
-- üzerinden kullanıcı oturumundan çağrılıyor (mood sayfası). Revoke etmek
-- uygulamayı kırardı. Onun IDOR koruması ayrı ele alınmalı.
-- ═══════════════════════════════════════════════════════════════════════════

REVOKE EXECUTE ON FUNCTION public.ai_kota_tuket(text, int) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_kota_tuket(text, int) TO service_role;

REVOKE EXECUTE ON FUNCTION public.ai_hata_kaydet(text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_hata_kaydet(text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.ai_gunluk_hata_sayisi(text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.ai_gunluk_hata_sayisi(text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.mood_needs_ai_recuration(uuid, text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.mood_needs_ai_recuration(uuid, text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.save_mood_pkg_payload(uuid, text, uuid[]) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.save_mood_pkg_payload(uuid, text, uuid[]) TO service_role;

REVOKE EXECUTE ON FUNCTION public.build_mood_pkg(uuid, text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.build_mood_pkg(uuid, text) TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — kapandı mı, cron hâlâ çalışabiliyor mu, mood_playlist AÇIK mı?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_sizan text;
  v_kapali text[] := ARRAY[
    'ai_kota_tuket', 'ai_hata_kaydet', 'ai_gunluk_hata_sayisi',
    'mood_needs_ai_recuration', 'save_mood_pkg_payload', 'build_mood_pkg'
  ];
  v_mood_acik boolean;
BEGIN
  SELECT string_agg(p.proname, ', ') INTO v_sizan
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = ANY(v_kapali)
    AND (has_function_privilege('authenticated', p.oid, 'EXECUTE')
      OR has_function_privilege('anon', p.oid, 'EXECUTE'));
  IF v_sizan IS NOT NULL THEN
    RAISE EXCEPTION '0318 KIRIK: hala acik: %', v_sizan;
  END IF;

  SELECT string_agg(p.proname, ', ') INTO v_sizan
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = ANY(v_kapali)
    AND NOT has_function_privilege('service_role', p.oid, 'EXECUTE');
  IF v_sizan IS NOT NULL THEN
    RAISE EXCEPTION '0318 KIRIK: service_role/cron erisimi kayboldu: %', v_sizan;
  END IF;

  -- mood_playlist kullanıcı yüzeyinde; yanlışlıkla kapatılmadığı doğrulanır.
  SELECT bool_or(has_function_privilege('authenticated', p.oid, 'EXECUTE'))
    INTO v_mood_acik
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'mood_playlist';
  IF v_mood_acik IS DISTINCT FROM true THEN
    RAISE EXCEPTION '0318 KIRIK: mood_playlist kapatilmis — mood sayfasi kirilir';
  END IF;

  RAISE NOTICE '0318 nobetci gecti: 6 cron-ici fonksiyon kapali, mood_playlist acik';
END;
$$;
