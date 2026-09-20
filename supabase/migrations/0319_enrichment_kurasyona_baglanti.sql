-- ═══════════════════════════════════════════════════════════════════════════
-- 0319 — Katman A'yı Katman C'ye bağla: enrichment artık kürasyonda OKUNUYOR
--
-- BOŞLUK: 0314-0316 `catalog_ai_enrichment`'ı DOLDURUYORDU ama hiçbir kod
-- ONU OKUMUYORDU. Spec §2'nin boru hattı diyagramı Katman A'yı (Catalog Intel)
-- Katman C'ye (Curation) besliyor; bizde bu ok eksikti. Sonuç: AI çağrılarına
-- para ödenip üretilen veri hiçbir kararı etkilemiyordu.
--
-- BU FONKSİYON O OKU KURUYOR. Mood kürasyonunun aday havuzundaki parçalar için
-- müzikal etiketleri döndürür; aday listesi modele artık "başlık + sanatçı"
-- yerine "başlık + sanatçı + tür + enerji" olarak gider.
--
-- SANATÇI GERİ DÜŞÜŞÜ (kritik tasarım kararı): parçanın kendi enrichment'ı
-- yoksa SANATÇISININ enrichment'ı kullanılır. Sebep ölçüm: havuz tavanı
-- 200 sanatçı / 800 parça, ama kullanıcının dinlediği 10.352 farklı parça var.
-- Parça bazlı kapsama hep düşük kalacak; sanatçı bazlı kapsama ise aday
-- havuzunun büyük kısmını yakalar (adaylar zaten kullanıcının en çok dinlediği
-- sanatçılardan gelir). Tek satır SQL ile kapsama kat kat artıyor.
--
-- `kaynak` alanı hangisinin kullanıldığını söyler ('track' | 'artist') —
-- ileride kalite ölçümü yapılacaksa bu ayrım gerekir.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.catalog_enrichment_for_tracks(p_track_ids uuid[])
RETURNS TABLE (
  track_id         uuid,
  primary_genre    text,
  energy_character text,
  tempo_character  text,
  moods            text[],
  kaynak           text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.id AS track_id,
    coalesce(pe.primary_genre, ae.primary_genre)       AS primary_genre,
    coalesce(pe.energy_character, ae.energy_character) AS energy_character,
    coalesce(pe.tempo_character, ae.tempo_character)   AS tempo_character,
    coalesce(pe.moods, ae.moods)                       AS moods,
    CASE WHEN pe.item_id IS NOT NULL THEN 'track' ELSE 'artist' END AS kaynak
  FROM unnest(p_track_ids) AS ids(tid)
  JOIN public.tracks t ON t.id = ids.tid
  -- Parçanın kendi etiketi (varsa öncelikli)
  LEFT JOIN public.catalog_ai_enrichment pe
    ON pe.item_type = 'track'
   AND pe.item_id = public.catalog_item_id('track', t.spotify_id)
  -- Sanatçı geri düşüşü
  LEFT JOIN public.catalog_ai_enrichment ae
    ON ae.item_type = 'artist'
   AND array_length(t.artists, 1) > 0
   AND ae.item_id = public.catalog_item_id('artist', t.artists[1])
  WHERE pe.item_id IS NOT NULL OR ae.item_id IS NOT NULL;
$$;

-- 🔴 16. DERS: `GRANT` var olanı geri ALMAZ. Bu fonksiyon SECURITY DEFINER ve
-- katalog verisi döndürüyor; önce REVOKE, sonra GRANT.
REVOKE EXECUTE ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) TO service_role;

COMMENT ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) IS
  '0319 — Aday parçaların müzikal etiketleri (Katman A → Katman C bağlantısı). '
  'Parça etiketi yoksa sanatçınınki kullanılır; kaynak alanı hangisi olduğunu söyler.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — bağlantı gerçekten veri döndürüyor mu, yetki kapalı mı?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_adaylar   uuid[];
  v_kapsanan  int;
  v_toplam    int;
  v_acik      boolean;
BEGIN
  -- Yetki: authenticated/anon kapalı olmalı.
  SELECT has_function_privilege('authenticated', p.oid, 'EXECUTE')
      OR has_function_privilege('anon', p.oid, 'EXECUTE')
    INTO v_acik
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'catalog_enrichment_for_tracks';
  IF v_acik THEN
    RAISE EXCEPTION '0319 KIRIK: fonksiyon authenticated/anon icin acik kalmis';
  END IF;

  -- En çok dinlenen 100 parçayı al ve kapsama oranını ölç.
  SELECT array_agg(x.track_id) INTO v_adaylar
  FROM (
    SELECT pe2.track_id
    FROM public.play_events pe2
    WHERE pe2.incognito_mode = false AND pe2.track_id IS NOT NULL
    GROUP BY pe2.track_id
    ORDER BY count(*) DESC
    LIMIT 100
  ) x;

  IF v_adaylar IS NULL THEN
    RAISE NOTICE '0319 nobetci atlandi: play_events bos';
    RETURN;
  END IF;

  v_toplam := array_length(v_adaylar, 1);
  SELECT count(*) INTO v_kapsanan FROM public.catalog_enrichment_for_tracks(v_adaylar);

  IF v_kapsanan = 0 THEN
    RAISE EXCEPTION '0319 KIRIK: 100 populer parcanin HICBIRI eslesmedi — '
                    'isim uzayi veya join yanlis olabilir';
  END IF;

  RAISE NOTICE '0319 nobetci gecti: %/% populer parca etiketli (%%%)',
    v_kapsanan, v_toplam, round(100.0 * v_kapsanan / v_toplam);
END;
$$;
