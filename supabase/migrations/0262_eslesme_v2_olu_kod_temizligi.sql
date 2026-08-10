-- 0262 — FAZ EŞLEŞME-V2 · FAZ 9: ölü kod temizliği (EN SON)
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md (FAZ 9)
--
-- ⚠ Plan uyarısı: "Silmeden önce ARA — başka yerden çağrılıyor olabilir
--   (20 ölü bileşen dersi: 'hepsi ölü' varsayımı kısmen yanlış çıkmıştı)."
--   Arandı. İyi ki arandı — aşağıya bak.

-- ═══════════════════════════════════════════════════════════════════
-- ÖLÇÜM: ne ölü, ne DEĞİL
-- ═══════════════════════════════════════════════════════════════════
-- DB içi çağrı taraması (pg_proc.prosrc, kelime sınırlı regex) +
-- TS/Python taraması (`.rpc(...)` ve doğrudan çağrı) yapıldı.
--
-- 🔴 SİLİNMEYECEKLER — hâlâ CANLI kullanımda:
--   `behavior_similarity`  → `build_discover_contrast_batch` çağırıyor
--                            (zıt kutup motoru, 0226). Silinseydi
--                            **Öneri sekmesinin zıt kutup yolu kırılırdı.**
--   `strip_overlap`        → `skor_degismez_testi` çağırıyor (regresyon
--   `rare_overlap_raw`        nöbetçisi). Test altyapısı, korunur.
--
-- ✅ SİLİNEBİLİR — sıfır çağrı (DB + TS + Python):
--   `pair_match_score`            (yerine `pair_score_v2`)
--   `inference_genre_overlap`     (yalnız pair_match_score çağırıyordu;
--                                  ayrıca veri yoktu — 1 kullanıcıda
--                                  `inferences`, her çiftte NULL dönüyordu)
--   `get_social_circle_candidates`(yerine `social_circle_degrees`)
--   `genre_contrast_raw`          (0 çağrı — 0261 sonrası öksüz kaldı)
--
-- ⏸ `_affinity_pct` — 0 çağrı ama **BIRAKILIYOR**. Sebep: eski kalibrasyon
--    parametreleri (`affinity_x0`/`affinity_k`) hâlâ `algo_params`'ta ve
--    bir geri dönüş gerekirse tek dokunuşla eski gösterime dönmek mümkün.
--    Bir sonraki temizlik turunda düşer. (Fonksiyon 6 satır, maliyeti yok.)

-- Sıra önemli: önce çağıran, sonra çağrılan.
DROP FUNCTION IF EXISTS public.pair_match_score(uuid, uuid);
DROP FUNCTION IF EXISTS public.inference_genre_overlap(uuid, uuid);
DROP FUNCTION IF EXISTS public.get_social_circle_candidates(uuid, integer);
DROP FUNCTION IF EXISTS public.genre_contrast_raw(uuid, uuid);

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — silinenler gerçekten gitti, kalanlar gerçekten duruyor
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_kalan int;
  v_kirilan int;
BEGIN
  -- 1) Silinmesi gerekenler gitti mi?
  SELECT count(*) INTO v_kalan
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN ('pair_match_score','inference_genre_overlap',
                      'get_social_circle_candidates','genre_contrast_raw');

  IF v_kalan > 0 THEN
    RAISE EXCEPTION 'FAZ 9 EKSIK: % olu fonksiyon hala duruyor', v_kalan;
  END IF;

  -- 2) 🔴 Korunması gerekenler DURUYOR mu? (asil risk bu)
  SELECT count(*) INTO v_kirilan
  FROM (VALUES ('behavior_similarity'),('strip_overlap'),('rare_overlap_raw'),
               ('pair_score_v2'),('behavior_affinity'),('pair_overlap_raw'),
               ('_affinity_pct_v2'),('social_circle_degrees')) t(ad)
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = t.ad
  );

  IF v_kirilan > 0 THEN
    RAISE EXCEPTION 'FAZ 9 FAZLA SILDI: % gerekli fonksiyon YOK', v_kirilan;
  END IF;

  -- 3) Zıt kutup motoru hala ayakta mı? (behavior_similarity ona bagli)
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname='public' AND p.proname='build_discover_contrast_batch'
      AND p.prosrc LIKE '%behavior_similarity%'
  ) THEN
    RAISE EXCEPTION 'ZIT KUTUP KIRILDI: build_discover_contrast_batch bagimliligini kaybetti';
  END IF;

  RAISE NOTICE 'FAZ 9 nobetci gecti: 4 olu fonksiyon silindi, 8 gerekli fonksiyon ayakta';
END;
$$;
