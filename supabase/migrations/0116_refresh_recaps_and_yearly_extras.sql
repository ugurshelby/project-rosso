-- ============================================================
-- 0116 — Tüm recap'leri güncel veriyle tazele (2026-07-20, Efendim onayı)
--
-- Efendim: "Tüm recapleri tazele güncel veri ile. Benim ve Ferzan'ın recap
-- ve journeyleri doğru ve güncel veri ile tamamen yenilensin."
--
-- 0115 build_recap'i onardı; bu migration donmuş payload'ları tazeler.
-- Veri kaybı yok: build_recap upsert yapar, 'frozen' statüsü korunur.
--
-- ⚠ İKİ ADIM BİR ÇİFTTİR — canlıda öğrenilen ders:
--   build_recap payload'ı jsonb_build_object ile BAŞTAN kurar; yıllık
--   ekstraları (year_extras) SİLER. build_yearly_recap_extras ise onun
--   ÜSTÜNE ekler. Yalnız birincisi çalıştırılırsa "Keşfin" kartının verisi
--   (220 yeni sanatçı vb.) sessizce kaybolur. Bu bir kez yaşandı.
--
-- ⚠ KİMLİK BAĞLAMI — ikinci canlı ders:
--   build_yearly_recap_extras'ın içindeki alt fonksiyonlar bir `guard` CTE
--   taşıyor: (p_user_id = auth.uid() OR auth.role() = 'service_role').
--   Bu kapı eşleşmezse HATA VERMEZ — sessizce sıfır satır döndürür.
--   postgres rolüyle çağrıldığında fonksiyon "başarılı" döner ama SIFIR
--   yazar. Bu yüzden her kullanıcı için request.jwt.claims o kullanıcının
--   kimliğiyle set edilir. set_config(..., true) transaction-local'dir;
--   kalıcı yetki değişikliği YAPMAZ.
--
--   CLAUDE.md §1.5: "success" ≠ doğru sonuç. Yazdıktan sonra ÖLÇ.
-- ============================================================

-- ── 1) Tüm recap'leri yeniden üret ──
DO $refresh$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN
    SELECT user_id, period_type, period_start, period_end, period_label, status
    FROM public.recaps ORDER BY period_start
  LOOP
    PERFORM public.build_recap(
      r.user_id, r.period_type, r.period_start, r.period_end, r.period_label, r.status
    );
    n := n + 1;
  END LOOP;
  RAISE NOTICE 'yeniden uretilen recap: %', n;
END $refresh$;

-- ── 2) Yıllık ekstraları geri yaz (1'in sildiği alan) ──
DO $extras$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN
    SELECT user_id, period_start, period_end, period_label
    FROM public.recaps WHERE period_type = 'year'
    ORDER BY user_id, period_start
  LOOP
    -- guard'ın beklediği kimlik bağlamı (transaction-local).
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', r.user_id::text, 'role', 'authenticated')::text, true);

    PERFORM public.build_yearly_recap_extras(
      r.user_id, r.period_start, r.period_end, r.period_label
    );
    n := n + 1;
  END LOOP;
  RAISE NOTICE 'yillik ekstra yazilan: %', n;
END $extras$;

-- ── 3) DOĞRULAMA — yazdıktan sonra ölç, "success" ile yetinme ──
DO $verify$
DECLARE
  v_supheli int;
  v_extras_bos int;
BEGIN
  -- artist_count hâlâ top-5 uzunluğuna eşit olanlar. Küçük dönemlerde
  -- (≤5 sanatçı) bu MEŞRU — o yüzden yalnız büyük dönemlere bakıyoruz.
  SELECT count(*) INTO v_supheli
  FROM public.recaps
  WHERE (payload->>'artist_count')::int = jsonb_array_length(payload->'top_artists')
    AND (payload->>'track_count')::int > 100;

  IF v_supheli > 0 THEN
    RAISE EXCEPTION 'Tazeleme eksik: % buyuk donemde artist_count hala top-5 uzunlugu', v_supheli;
  END IF;

  -- Dinlemesi olan yıllarda ekstralar dolmalı.
  SELECT count(*) INTO v_extras_bos
  FROM public.recaps
  WHERE period_type = 'year'
    AND (payload->>'track_count')::int > 0
    AND coalesce(jsonb_array_length(payload->'year_extras'->'monthly_genres'), 0) = 0;

  IF v_extras_bos > 0 THEN
    RAISE EXCEPTION 'year_extras eksik: % yillik recap bos kaldi (kimlik baglami kontrol et)', v_extras_bos;
  END IF;

  RAISE NOTICE 'DOGRULAMA GECTI — artist_count ve year_extras tutarli';
END $verify$;
