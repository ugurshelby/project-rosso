-- ============================================================
-- 0113 — function_search_path_mutable sertleştirmesi (advisor WARN ×14)
--
-- SECURITY DEFINER + sabitlenmemiş search_path = arama-yolu zehirlemesiyle
-- yetki yükseltme vektörü (saldırgan kendi şemasına aynı adlı nesne koyup
-- fonksiyonun onu çözmesini sağlayabilir). Şablonumuz `SET search_path=public`
-- yazıyor ama 14 eski/yardımcı fonksiyon bunu atlamıştı: genre_cosine,
-- enforce_deleted_not_discoverable, strip_overlap, _ordered_pair,
-- behavior_similarity, _affinity_pct, reactivate_small_artist_pending,
-- zodiac_sign, plan_daily_migration_limit, recap_user_ids, rare_overlap_raw,
-- recap_wide_archetype, genre_contrast_raw, pair_match_score.
--
-- Doğrulama (2026-07-18): uygulamadan sonra public şemada uzantı-dışı,
-- search_path'siz fonksiyon sayısı = 0.
-- ============================================================
DO $$
DECLARE
  fn record;
  pinned int := 0;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'genre_cosine','enforce_deleted_not_discoverable','strip_overlap',
        '_ordered_pair','behavior_similarity','_affinity_pct',
        'reactivate_small_artist_pending','zodiac_sign','plan_daily_migration_limit',
        'recap_user_ids','rare_overlap_raw','recap_wide_archetype',
        'genre_contrast_raw','pair_match_score'
      )
      AND NOT EXISTS (
        SELECT 1 FROM unnest(coalesce(p.proconfig, ARRAY[]::text[])) c
        WHERE c LIKE 'search_path=%'
      )
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public', fn.sig);
    pinned := pinned + 1;
  END LOOP;
  RAISE NOTICE 'search_path sabitlendi: % fonksiyon', pinned;
END $$;
