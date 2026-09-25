-- 0352 — tracks üzerindeki birebir aynı indeksin kopyası kaldırılır (2026-09-25).
--
-- Supabase performans danışmanı (duplicate_index):
--   tracks_catalog_backfill_queue_idx  (0072) — idx_scan 13.690, 312 kB
--   tracks_katalog_dolgu_bekleyen_idx  (0342) — idx_scan 0,      16 kB
-- İki tanım BİREBİR aynı:
--   btree (created_at) WHERE catalog_backfill_at IS NULL AND spotify_id IS NOT NULL
--                        AND (isrc IS NULL OR duration_ms IS NULL)
-- 0342 (kayan kullanıcı sırası) aday aramasını hızlandırmak için 0072'dekinin
-- farkında olmadan aynısını yeniden oluşturdu. Planner her zaman eskisini seçiyor;
-- kopya yalnız her tracks yazımında (INSERT/UPDATE) bakım maliyeti ekliyor.
--
-- Veri kaybı YOK (indeks, tablo değil). Geri almak gerekirse 0342'deki
-- CREATE INDEX aynen çalıştırılır. Efendim onayı: 2026-09-25 ("tam yetki").

DROP INDEX IF EXISTS public.tracks_katalog_dolgu_bekleyen_idx;
