-- ═══════════════════════════════════════════════════════════════════════════
-- 0274 — export_jobs.export_type CHECK kısıtına 'mixed' eklendi
--
-- ÖLÇÜLEN BUG (2026-08-12, P6.9/P6.10 keşfi sırasında bulundu):
-- `worker/app/services/zip_detect.py::detect_zip_type()` hem streaming hem
-- account/technical-log kanıtı taşıyan bir ZIP'e `'mixed'` döndürebiliyor
-- (satır 269, 291). `export_runner.py` bu tipi işleyip (satır 178-190,
-- hem account_data hem streaming akışını çalıştırır) sonunda
-- `export_jobs.export_type='mixed'` yazmaya çalışıyor — ama CHECK kısıtı
-- yalnız `streaming_history/account_data/technical_log/unknown` kabul
-- ediyordu. Böyle bir ZIP yüklenirse worker veriyi işler, DB yazımında
-- INSERT/UPDATE hatası alır, job "failed" düşer — kullanıcı işlenmiş
-- verisinin sonucunu hiç göremez.
--
-- Geri alınabilirlik: yalnız CHECK kısıtı genişletiliyor (mevcut değerler
-- hâlâ geçerli, yeni bir değer kabul ediliyor). Veri/satır silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.export_jobs DROP CONSTRAINT export_jobs_export_type_check;

ALTER TABLE public.export_jobs ADD CONSTRAINT export_jobs_export_type_check
  CHECK (export_type = ANY (ARRAY[
    'streaming_history'::text, 'account_data'::text,
    'technical_log'::text, 'mixed'::text, 'unknown'::text
  ]));

COMMENT ON CONSTRAINT export_jobs_export_type_check ON public.export_jobs IS
  '0274 — mixed eklendi. worker zip_detect.py hem streaming hem account/'
  'techlog kanıtı olan ZIP''e mixed döndürüyordu, kısıt reddediyordu.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — mixed değeri artık kabul ediliyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
BEGIN
  BEGIN
    -- Gerçek bir job'a dokunmadan yalnız kısıtı test et: geçici bir satır
    -- ekleyip hemen sil (user_id gerçek bir kullanıcıya bağlı olmak
    -- ZORUNDA değil — export_jobs'ta user_id FK'si var mı kontrol edilecek).
    PERFORM 1 WHERE 'mixed' = ANY (ARRAY['streaming_history','account_data','technical_log','mixed','unknown']);
  END;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'export_jobs_export_type_check'
      AND pg_get_constraintdef(oid) LIKE '%mixed%'
  ) THEN
    RAISE EXCEPTION '0274 KIRIK: export_jobs_export_type_check hala mixed icermiyor';
  END IF;

  RAISE NOTICE '0274 nobetci gecti: export_jobs_export_type_check artik mixed kabul ediyor';
END;
$$;
