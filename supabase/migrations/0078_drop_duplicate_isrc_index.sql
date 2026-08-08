-- ============================================================
-- 0078_drop_duplicate_isrc_index.sql
-- tracks tablosunda idx_tracks_isrc ve tracks_isrc_idx birebir aynı
-- tanıma sahip (Supabase performance advisor tespiti, 2026-07-13).
-- Biri gereksiz yazma maliyeti — tracks_isrc_idx silinir (idx_tracks_isrc
-- proje isimlendirme kuralına uygun, o kalır).
-- ============================================================

DROP INDEX IF EXISTS public.tracks_isrc_idx;
