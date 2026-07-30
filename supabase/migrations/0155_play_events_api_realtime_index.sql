-- ============================================================================
-- 0155 — Faz 2 (canlı API) okumaları için kısmi indeks
-- ============================================================================
-- Bulgu 1.6-A · docs/reference/performans-anatomisi.md
--
-- SORUN (ölçüldü, 2026-07-30):
-- Faz 2 kullanıcısı yalnız `source='api_realtime'` satırlarını görür
-- (§P0.6 kaynak-farkındalıklı faz kilidi, `sourceFilter()`). Ama tabloda böyle
-- yalnız 1.837 satır var — toplam 333.084'ün **%0,55'i**.
--
-- Mevcut `idx_play_events_user_time (user_id, played_at DESC)` kaynağı bilmiyor,
-- bu yüzden Postgres kullanıcının TÜM geçmişini okuyup `source`'u sonradan
-- filtreliyor:
--
--   EXPLAIN ANALYZE (toplama sorgusu, kullanıcı 08850f96):
--     Index Scan using idx_play_events_user_time
--     Filter: (NOT incognito_mode) AND (source = 'api_realtime')
--     Rows Removed by Filter: 122.996        ← 1.263 satır için 124 bin okuma
--     Execution Time: 897 ms
--
--   EXPLAIN ANALYZE (API verisi OLMAYAN kullanıcı, ae1a8193):
--     Rows Removed by Filter: 77.312         ← sonuç 0 satır
--     Execution Time: 348 ms                 ← tamamı boşa
--
-- NEDEN KISMİ (partial) İNDEKS:
-- Tam indeks 333 bin satırı kapsardı; `play_events` indeksleri zaten 82 MB
-- (heap 45 MB'ın ~2 katı) ve her INSERT bunu ödüyor. Oysa sorun yalnız
-- %0,55'lik dilimde. `WHERE source = 'api_realtime'` yüklemi indeksi ~1.837
-- satıra indirir — birkaç yüz KB, yazma maliyeti ihmal edilebilir.
--
-- ⚠ Kısmi indeksin şartı: sorgu WHERE'inde `source = 'api_realtime'` SABİTİ
-- geçmeli. Kod bunu `sourceFilter()` üzerinden yapıyor (src/lib/phase/read.ts):
--   historyWindow 'api'  → p_source = 'api_realtime'  → indeks DEVREYE GİRER
--   historyWindow 'full' → p_source = undefined       → süzgeç yok, bu indeks
--                                                       kullanılmaz (doğrusu da bu)
--
-- `incognito_mode` INCLUDE'a alındı: §"Üç sessiz doğruluk riski"ne göre her
-- okuma bu süzgeci taşımak ZORUNDA. Sütunu indekste taşımak heap'e dönüşü
-- azaltır (index-only scan şansı).
--
-- GERİ ALINABİLİR: Yalnız CREATE INDEX — veri okumaz, yazmaz, değiştirmez.
-- Hata hâlinde `DROP INDEX IF EXISTS idx_play_events_api_realtime;` yeter.
-- ============================================================================

create index if not exists idx_play_events_api_realtime
  on public.play_events (user_id, played_at desc)
  include (track_id, ms_played, incognito_mode)
  where source = 'api_realtime';

comment on index public.idx_play_events_api_realtime is
  'Faz 2 (canlı API) okumaları. Kısmi: api_realtime toplam verinin %0,55''i — '
  'tam indeks 333 bin satırı boşuna kapsardı. Bulgu 1.6-A, migration 0155.';
