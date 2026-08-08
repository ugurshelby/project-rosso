-- ============================================================
-- 0225a_match_slots_ham_skor_sutunlari.sql
-- Plan 10 FAZ 4 hazırlığı: ham skorlar tabloya yazılır ki yüzde gösterimi
-- "havuzun en iyisi" değil "gerçekten ne kadar uyumlu" sorusuna cevap versin.
-- ============================================================

ALTER TABLE public.match_daily_slots
  ADD COLUMN IF NOT EXISTS now_raw       REAL NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS evergreen_raw REAL NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rare_raw      REAL NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.match_daily_slots.now_raw IS
  'Plan 10: ham kosinus skoru (normalize EDILMEMIS). now_overlap havuz icinde 0..1e '
  'normalize edilmis siralama degeridir; yuzde gosterimi bu ham degerden turetilir.';
