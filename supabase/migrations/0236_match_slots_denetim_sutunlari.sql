-- ============================================================
-- 0236_match_slots_denetim_sutunlari.sql
-- Plan 10 FAZ 10 hazırlığı — denetim izi sütunları.
--
-- ⚠ Normalize değer HAVUZA BAĞLI olduğu için geriye dönük YENİDEN ÜRETİLEMEZ.
--   0225a'da ham skorlar eklendi; şimdi havuz bağlamı da yazılıyor ki eski bir
--   slotun normalize değeri türetilebilsin ve "bu neden bu kulvarda çıktı"
--   sorusu cevaplanabilsin.
-- ============================================================

ALTER TABLE public.match_daily_slots
  ADD COLUMN IF NOT EXISTS pool_size     SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS now_pool_max  REAL NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ever_pool_max REAL NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rare_pool_max REAL NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.match_daily_slots.pool_size IS
  'Plan 10 FAZ 10: slot uretildigi andaki aday havuzu boyutu. Kuantil '
  'normalizasyonun paydasi — bu deger olmadan eski slot yeniden turetilemez.';
