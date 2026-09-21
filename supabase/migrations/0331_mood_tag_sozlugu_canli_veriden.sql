-- ═══════════════════════════════════════════════════════════════════════════
-- 0331 — Kanonik etiket sözlüğünü CANLI VERİDEN büyüt
--
-- 0325 sözlüğü tasarım masasında yazıldı. Canlı `catalog_ai_enrichment`
-- taranınca (860 satır, 2026-09-20) sözlükte KARŞILIĞI OLMAYAN ve bu yüzden
-- eşleştirmede sessizce ATILAN etiketler çıktı:
--
--   SELECT lower(btrim(tok)) t, count(*) FROM (
--     SELECT unnest(moods) tok FROM catalog_ai_enrichment
--     UNION ALL SELECT unnest(vibe) FROM catalog_ai_enrichment) x
--   WHERE NOT EXISTS (SELECT 1 FROM mood_tag_sozlugu s WHERE s.ham = lower(btrim(x.tok)))
--   GROUP BY 1 ORDER BY 2 DESC;
--
-- 🔴 SEÇİCİ DAVRANILDI, bilinçli. Eşlenmeyenlerin çoğu (`modern` 36,
-- `mainstream` 16, `sophisticated` 10, `trendy`, `commercial`,
-- `radio-friendly`) bir DUYGU EKSENİ değil, stil/pazar tarifi — `vibe`
-- alanının işi bu ve eşleştirmeye girmemeleri DOĞRU. Yalnız bir mood'un
-- kimliğini gerçekten taşıyan etiketler eklendi.
--
-- 🔴 AÇIKÇA EKLENMEYENLER — eşlemesi tartışmalı, yanlış eşleme atmaktan kötü:
--   `passionate` (27) — yoğunluk mu duygu mu? `agresif` demek Closer'dan
--       tutkulu bir parçayı atardı; `melankoli` demek Full Throttle'a
--       yanlış puan verirdi.
--   `sincere`, `artistic`, `experimental`, `quirky` — eksen değil nitelik.
--   `youthful`, `cool`, `slick`, `stylish` — pazarlama dili.
-- Bunlar bilinmeyen kalır ve eşleştirmede atılır. Sözlüğün boyutu değil
-- AYIRT EDİCİLİĞİ değerlidir.
--
-- Geri alınabilirlik: yalnız INSERT ... ON CONFLICT. Veri silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO public.mood_tag_sozlugu (ham, kanonik) VALUES
  -- gece — `nocturne`/`gece_217` kimliğinin tam merkezi, 20+ satırda vardı
  ('late night','gece'),('late night drive','gece'),('late night thoughts','gece'),
  ('urban night','gece'),('noir','gece'),('after hours','gece'),('3am','gece'),
  -- parti — kulüp/festival bağlamı
  ('rave','parti'),('clubby','parti'),('club banger','parti'),
  ('underground club','parti'),('summer party','parti'),('poolside','parti'),
  ('dancefloor','parti'),
  -- enerjik — fiziksel itki (`no_limit`/`full_throttle` için kritik)
  ('mosh pit','enerjik'),('stadium rock','enerjik'),('dynamic','enerjik'),
  ('workout','enerjik'),('adrenaline','enerjik'),('banger','enerjik'),
  -- agresif
  ('chaotic','agresif'),('tough','agresif'),('abrasive','agresif'),
  ('confrontational','agresif'),
  -- melankoli — `mournful`/`depressive` gece_217 çıktısında görüldü
  ('mournful','melankoli'),('depressive','melankoli'),('vulnerable','melankoli'),
  ('regretful','melankoli'),('lonely','melankoli'),('lovelorn','melankoli'),
  -- atmosferik — `miles_away`'in kimliği ("yol", "manzara")
  ('road trip','atmosferik'),('driving at night','atmosferik'),
  ('widescreen','atmosferik'),('soundtrack','atmosferik'),('panoramic','atmosferik'),
  -- sakin — bağlam etiketleri ("yağmurlu gün", "kahve dükkânı")
  ('rainy day','sakin'),('coffee shop','sakin'),('rainy-window','sakin'),
  ('study','sakin'),('background','sakin'),('unhurried','sakin'),
  -- karanlik
  ('fantasy','karanlik'),('dark academia','karanlik'),('gothic','karanlik'),
  ('occult','karanlik'),
  -- icedonuk
  ('expressive','icedonuk'),('confessional','icedonuk'),('narrative','icedonuk'),
  -- umutlu
  ('positive','umutlu'),('triumph','umutlu'),('warm-hearted','umutlu')
ON CONFLICT (ham) DO UPDATE SET kanonik = excluded.kanonik;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — eklemeler GERÇEKTEN eşleşme üretiyor mu, ve sözlük
-- 0325'in eksenlerinden SAPMADI mı?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_eksen text;
  v_gecerli text[] := ARRAY['sakin','melankoli','ruya','icedonuk','atmosferik',
    'romantik','karanlik','agresif','enerjik','ozguven','parti','nostalji',
    'epik','sert','gece','umutlu'];
  v_eslesen int;
  v_onceki int;
BEGIN
  -- 1) Hiçbir satır tanımsız bir eksene işaret etmesin.
  SELECT s.kanonik INTO v_eksen
  FROM public.mood_tag_sozlugu s
  WHERE NOT (s.kanonik = ANY(v_gecerli))
  LIMIT 1;

  IF v_eksen IS NOT NULL THEN
    RAISE EXCEPTION '0331 KIRIK: sozlukte tanimsiz eksen var: %', v_eksen;
  END IF;

  -- 2) Eklenen etiketler canlı veride gerçekten eşleşiyor mu?
  SELECT count(*) INTO v_eslesen
  FROM public.catalog_ai_enrichment e
  WHERE public.mood_kanonik_etiketler(
          coalesce(e.moods,'{}') || coalesce(e.vibe,'{}')) && ARRAY['gece'];

  IF v_eslesen = 0 THEN
    RAISE EXCEPTION '0331 KIRIK: "gece" ekseni canli veride HIC eslesmiyor — '
                    'sozluk anahtarlari kucuk harf/btrim kuralina uymuyor olabilir';
  END IF;

  -- 3) Her satırın en az bir kanonik ekseni olan parça oranı (gozlem).
  SELECT count(*) INTO v_onceki FROM public.catalog_ai_enrichment;
  SELECT count(*) INTO v_eslesen
  FROM public.catalog_ai_enrichment e
  WHERE array_length(public.mood_kanonik_etiketler(
          coalesce(e.moods,'{}') || coalesce(e.vibe,'{}')), 1) > 0;

  RAISE NOTICE '0331 nobetci gecti: %/% enrichment satiri en az bir kanonik eksene dusuyor (%%%)',
    v_eslesen, v_onceki, round(100.0 * v_eslesen / greatest(v_onceki,1));
END;
$$;
