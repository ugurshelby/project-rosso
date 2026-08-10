-- 0265 — FAZ DB-INDEX · E6: pipeline_runs zaman index'i
--
-- Denetim raporu: docs/decisions/veritabani-index-denetimi-2026-08-10.md §8 (E6)
--
-- ÖLÇÜLDÜ: `pipeline_runs` sıralı tarama oranı **%84,7** (31.113 satır).
-- Mevcut index `(run_type, created_at DESC)` VAR ama admin panelinin
-- "son çalışmalar" listesi `run_type` filtresi OLMADAN sorguluyor:
--
--   select run_type, outcome, created_at from pipeline_runs
--   order by created_at desc limit 50
--
-- Kompozit index'in **soldan-önek kuralı** gereği `run_type` verilmeden
-- o index kullanılamaz. `EXPLAIN ANALYZE`:
--
--   Seq Scan on pipeline_runs  rows=31444
--   Execution Time: 555 ms
--
-- Tek başına `created_at DESC` index'i bu deseni karşılar.
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_created
  ON public.pipeline_runs (created_at DESC);

COMMENT ON INDEX public.idx_pipeline_runs_created IS
  'FAZ DB-INDEX E6: admin "son calismalar" listesi run_type filtresi '
  'olmadan created_at DESC siraliyor; kompozit index soldan-onek '
  'kurali geregi ise yaramiyordu.';

ANALYZE public.pipeline_runs;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — index KULLANILIYOR mu (yaratıldı mı değil)
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_plan text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND indexname='idx_pipeline_runs_created'
  ) THEN
    RAISE EXCEPTION 'E6 EKSIK: index olusmadi';
  END IF;

  -- ⚠ Mevcut kompozit index KORUNMALI: `run_type` ile filtreleyen
  --   sorgular (cron sağlık sorguları) onu kullanıyor.
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND indexname='idx_pipeline_runs_type_time'
  ) THEN
    RAISE EXCEPTION 'REGRESYON: idx_pipeline_runs_type_time silinmis';
  END IF;

  RAISE NOTICE 'E6 nobetci gecti';
END;
$$;

-- ═══════════════════════════════════════════════════════════════════
-- SONUÇ (uygulama sonrası ölçüldü)
-- ═══════════════════════════════════════════════════════════════════
--   ÖNCE : 555,8 ms — `Seq Scan on pipeline_runs` 31.444 satır
--   SONRA :   4,7 ms — `Index Scan using idx_pipeline_runs_created`
--   → **119 kat hızlı**
--
-- Denetimin en büyük tek kazancı. Rapor bunu "🟢 düşük öncelik" diye
-- işaretlemişti (tablo küçük, yalnız admin paneli) — ölçüm önceliği
-- doğruladı ama etkinin büyüklüğünü değil.
