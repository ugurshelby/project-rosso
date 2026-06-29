-- Migration 0011: export_jobs tablosuna updated_at kolonu ekle
-- G.1 stale job guard için: heartbeat ve stale tespiti bu kolonu kullanır.
-- Worker her 5000 event'te updated_at'i yeniler; idempotency guard bu damgayı okur.

ALTER TABLE public.export_jobs
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Mevcut kayıtlar için updated_at'i started_at veya created_at'ten doldur
UPDATE public.export_jobs
SET updated_at = COALESCE(started_at, created_at)
WHERE updated_at IS NULL;

-- Trigger: her UPDATE'de updated_at otomatik yenilensin
CREATE OR REPLACE FUNCTION public.set_export_jobs_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_export_jobs_updated_at ON public.export_jobs;
CREATE TRIGGER trg_export_jobs_updated_at
  BEFORE UPDATE ON public.export_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_export_jobs_updated_at();
