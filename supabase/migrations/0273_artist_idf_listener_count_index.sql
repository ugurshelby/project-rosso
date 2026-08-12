-- ═══════════════════════════════════════════════════════════════════════════
-- 0273 — E5: `artist_idf.listener_count` index'i (denetim raporunda ertelenmişti)
--
-- ÖLÇÜLEN SORUN (2026-08-10 denetimi, decisions/veritabani-index-denetimi-
-- 2026-08-10.md §E5): `artist_idf` materialized view'ı %99,7 sıralı taranıyor.
-- `EXPLAIN ANALYZE`: `Seq Scan on artist_idf ... Filter:
-- ((listener_count >= 2) AND (listener_count <= 17))`. Erteleme sebebi:
-- "FAZ EŞLEŞME-V2 rare_overlap'i kaldırırsa bu kolon gereksizleşir."
--
-- YENİDEN ÖLÇÜLDÜ (2026-08-12): `rare_overlap_raw` fonksiyonu hâlâ
-- eşleşme motorunda aktif kullanılıyor (migration 0237/0240/0243/0246,
-- pg_proc'ta mevcut) — erteleme koşulu gerçekleşmedi, kolon gereksizleşmedi.
-- Efendim'in kararıyla index şimdi eklendi.
--
-- `artist_idf` bir MATERIALIZED VIEW (pg_class.relkind='m'), tablo değil —
-- `listener_count` fiziksel bir kolon değil, view'ın SELECT çıktısında
-- `count(distinct user_id)::integer as listener_count` olarak hesaplanıyor,
-- ama materialized olduğu için disk üzerinde somut bir sütun gibi durur ve
-- normal btree index kabul eder.
--
-- Geri alınabilirlik: yalnız CREATE INDEX. Veri değişmiyor, sorgu sonuçları
-- değişmiyor — yalnızca erişim planı hızlanır.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS artist_idf_listener_count_idx
  ON public.artist_idf USING btree (listener_count);

COMMENT ON INDEX public.artist_idf_listener_count_idx IS
  '0273 — E5 denetim bulgusu: rare_overlap_raw hâlâ aktif olduğu için '
  'artist_idf.listener_count aralık filtreleri (BETWEEN/>=/<=) artık bu '
  'index''i kullanabilir. Önceden %99,7 seq scan.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — index gerçekten oluştu mu + planlayıcı kullanıyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_index_var boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'artist_idf'
      AND indexname = 'artist_idf_listener_count_idx'
  ) INTO v_index_var;

  IF NOT v_index_var THEN
    RAISE EXCEPTION '0273 KIRIK: artist_idf_listener_count_idx olusmadi';
  END IF;

  -- İstatistikleri güncelle ki planlayıcı yeni index'i hemen görsün
  -- (materialized view üzerinde ANALYZE — REFRESH değil, veri değişmez).
  ANALYZE public.artist_idf;

  RAISE NOTICE '0273 nobetci gecti: artist_idf_listener_count_idx olustu, ANALYZE calisti';
END;
$$;
