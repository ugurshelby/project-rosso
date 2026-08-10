-- 0264 — FAZ DB-INDEX · E3: ölü index temizliği
--
-- Denetim raporu: docs/decisions/veritabani-index-denetimi-2026-08-10.md
--
-- ÖLÇÜLDÜ (80 günlük pg_stat_user_indexes):
--   `idx_tracks_apple_id`  → idx_scan **0**   (kısmi, WHERE apple_id IS NOT NULL)
--   `tracks_apple_id_key`  → idx_scan **201** (UNIQUE, veri bütünlüğü)
--
-- Aynı kolonda iki index var; kısmi olan hiç kullanılmamış ve unique
-- kardeşi zaten hem sorguyu hem bütünlüğü karşılıyor.
--
-- ⚠ NEDEN ÖNEMLİ (boyut değil, YAZMA yükü): `tracks` **15 index**
--   taşıyor ve HOT (Heap-Only Tuple) oranı yalnız **%7,8** — yani
--   173.565 güncellemenin %92'sinde index'lerin TAMAMI yeniden yazılıyor.
--   Karşılaştırma: `play_events` HOT oranı %99,1 (5 index).
--   Bir index eksilmesi her güncellemede kazanç demek.
--
-- 🚫 Diğer "kullanılmayan" 14 index SİLİNMİYOR: hepsi ≤16 KB ve
--    9'u primary key / unique kısıt (silinemez), 4'ü boş tabloda.
--    Toplam kazanç ~24 KB — denetim raporu §5'te "bizde sorun değil"
--    diye ölçüldü. Kontrol listesi bunu büyük kalem gibi anlatıyordu.
DROP INDEX IF EXISTS public.idx_tracks_apple_id;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — silinen gitti, KORUNMASI gereken duruyor
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_index_sayisi int;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND indexname='idx_tracks_apple_id'
  ) THEN
    RAISE EXCEPTION 'E3 EKSIK: idx_tracks_apple_id hala duruyor';
  END IF;

  -- 🔴 Asıl risk: unique kardeşi yanlışlıkla gitmiş olabilir mi?
  --    Giderse apple_id'de ÇİFT KAYIT girebilir.
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND indexname='tracks_apple_id_key'
  ) THEN
    RAISE EXCEPTION 'VERI BUTUNLUGU RISKI: tracks_apple_id_key YOK';
  END IF;

  SELECT count(*) INTO v_index_sayisi
  FROM pg_indexes WHERE schemaname='public' AND tablename='tracks';

  RAISE NOTICE 'E3 nobetci gecti: tracks index sayisi %', v_index_sayisi;
END;
$$;
