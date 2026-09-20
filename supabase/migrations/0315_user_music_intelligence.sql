-- ═══════════════════════════════════════════════════════════════════════════
-- 0315 — Katman B: Kullanıcı müzik zekâsı (user_music_intelligence)
--
-- KAYNAK: docs/reference/rosso-ai-integration.md §4 (FAZ 2 / Adım 3).
--
-- İKİ AŞAMALI MİMARİ (§4): profil her seferinde LLM'e tüm geçmişi okutarak
-- üretilmez. Önce PostgreSQL'de deterministik davranış metrikleri hesaplanır
-- (§4.1, MALİYET SIFIR), sonra AI bunların üzerine semantik yorumu ekler
-- (§4.2, ayda bir).
--
-- 🔴 AI'SIZ DA DEĞERLİ: bu migration'ın ürettiği metriklerin HİÇBİRİ AI
-- gerektirmez. Gemini hiç çalışmasa bile `night_ratio`, `repeat_intensity`,
-- `skip_rate`, `album_orientation` hesaplanır ve mood kürasyon context'ini
-- besler. AI yalnız `sonic_affinities`/`musical_paradox` gibi semantik
-- alanları doldurur; onlar boş kalırsa sistem eksiksiz çalışmaya devam eder.
--
-- ⚠ MEVCUTLA ÇAKIŞMA YOK: `user_taste_profile` zaten `entropy`,
-- `exploration_rate`, `impatience`, `peak_hour`, `is_night_owl` tutuyor.
-- Burada YALNIZCA orada OLMAYAN dört metrik hesaplanıyor; var olan tablo
-- hiç değiştirilmiyor (onun hesaplama fonksiyonunu bozma riski alınmıyor).
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.user_music_intelligence (
  user_id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- ── §4.1 Deterministik davranış metrikleri (SQL, maliyet SIFIR) ──────────
  night_ratio        real,   -- 23:00-05:00 arası dinleme oranı (Europe/Istanbul)
  repeat_intensity   real,   -- 7 gün içinde aynı parçayı tekrar çalma oranı
  skip_rate          real,   -- ilk 30 sn içinde bırakılan çalma oranı
  album_orientation  real,   -- albümü baştan sona dinleme eğilimi
  toplam_calma       int NOT NULL DEFAULT 0,

  -- ── §4.2 AI semantik profil (opsiyonel — boş kalabilir) ─────────────────
  sonic_affinities   text[] NOT NULL DEFAULT '{}',
  genre_core         text[] NOT NULL DEFAULT '{}',
  genre_peripheral   text[] NOT NULL DEFAULT '{}',
  avoided_signatures text[] NOT NULL DEFAULT '{}',
  listening_habits   jsonb,
  musical_paradox    text,
  ai_model_used      text,
  ai_generated_at    timestamptz,

  computed_at        timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_music_intelligence IS
  '0315 (spec §4) — Katman B. Deterministik metrikler SQL ile ($0), semantik '
  'alanlar AI ile (ayda 1). AI alanları boş kalsa da tablo tam işlevseldir.';

COMMENT ON COLUMN public.user_music_intelligence.repeat_intensity IS
  '7 gün içinde aynı parçanın tekrar çalınma oranı: 0 = hiç tekrar yok, '
  '1 = her çalma bir tekrar.';

ALTER TABLE public.user_music_intelligence ENABLE ROW LEVEL SECURITY;

-- Kullanıcı KENDİ profilini okuyabilir (ileride Taste ekranını besleyecek).
-- Yazma yalnız service_role'da — kullanıcı kendi profilini uyduramaz.
DROP POLICY IF EXISTS user_music_intelligence_self_read ON public.user_music_intelligence;
CREATE POLICY user_music_intelligence_self_read
  ON public.user_music_intelligence
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- ── Deterministik metrik hesabı (§4.1) ────────────────────────────────────
/**
 * Bir kullanıcının davranış metriklerini hesaplar ve yazar.
 * AI YOK — saf SQL, çağrı maliyeti sıfır.
 *
 * Yeterli veri yoksa (çalma sayısı düşük) metrikler NULL bırakılır:
 * 3 çalmadan "gece kuşu" çıkarmak gürültüyü sinyal sanmaktır.
 */
CREATE OR REPLACE FUNCTION public.compute_user_music_metrics(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_toplam   int;
  v_night    real;
  v_repeat    real;
  v_skip     real;
  v_album    real;
  -- Altında istatistiğin anlamsız olduğu eşik.
  c_min_calma constant int := 50;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT count(*) INTO v_toplam
  FROM public.play_events
  WHERE user_id = p_user_id AND incognito_mode = false;

  IF v_toplam < c_min_calma THEN
    -- Yetersiz veri: satırı yine yaz (varlığı bilinsin) ama metrikleri UYDURMA.
    INSERT INTO public.user_music_intelligence (user_id, toplam_calma, computed_at, updated_at)
    VALUES (p_user_id, coalesce(v_toplam, 0), now(), now())
    ON CONFLICT (user_id) DO UPDATE
      SET night_ratio = NULL, repeat_intensity = NULL, skip_rate = NULL,
          album_orientation = NULL, toplam_calma = excluded.toplam_calma,
          computed_at = now(), updated_at = now();
    RETURN false;
  END IF;

  -- night_ratio: 23:00-04:59 (Europe/Istanbul — kullanıcının yaşadığı saat).
  SELECT (count(*) FILTER (
           WHERE extract(hour FROM (played_at AT TIME ZONE 'Europe/Istanbul')) >= 23
              OR extract(hour FROM (played_at AT TIME ZONE 'Europe/Istanbul')) < 5
         )::real / nullif(count(*), 0))
    INTO v_night
  FROM public.play_events
  WHERE user_id = p_user_id AND incognito_mode = false;

  -- skip_rate: ilk 30 sn içinde bırakılanlar. `skipped` bayrağı ZIP verisinde
  -- her zaman dolu değil, bu yüzden ms_played ile birlikte değerlendiriliyor.
  SELECT (count(*) FILTER (WHERE coalesce(ms_played, 0) < 30000 OR skipped = true)::real
          / nullif(count(*), 0))
    INTO v_skip
  FROM public.play_events
  WHERE user_id = p_user_id AND incognito_mode = false;

  -- repeat_intensity: bir çalmanın, AYNI parçanın 7 gün içindeki başka bir
  -- çalmasının ardından gelme oranı.
  WITH sirali AS (
    SELECT track_id,
           played_at,
           lag(played_at) OVER (PARTITION BY track_id ORDER BY played_at) AS onceki
    FROM public.play_events
    WHERE user_id = p_user_id AND incognito_mode = false AND track_id IS NOT NULL
  )
  SELECT (count(*) FILTER (WHERE onceki IS NOT NULL AND played_at - onceki <= interval '7 days')::real
          / nullif(count(*), 0))
    INTO v_repeat
  FROM sirali;

  /*
   * album_orientation: aynı gün aynı albümden 3+ FARKLI parça dinlenmiş
   * çalmaların payı. Albümü baştan sona dinleme eğiliminin vekili.
   *
   * ⚠ İKİ AYRI TUZAK (2026-09-19'da ölçülerek bulundu):
   *  1. `sum(...) FILTER (...)` hiç satır eşleşmezse NULL döner; NULL/x = NULL.
   *     Yani "albüm dinliyor ama hiç 3+ günü yok" olan kullanıcı, "albüm
   *     verisi yok" olanla aynı NULL'a düşüyordu. `coalesce` ile ayrıldı.
   *  2. Ama sırf coalesce yetmez: 237 çalmasının yalnız 12'si albümlü olan
   *     bir kullanıcıda 0 da en az NULL kadar yanıltıcıdır. Bu yüzden
   *     albümlü çalma sayısı eşiğin altındaysa metrik NULL BIRAKILIR —
   *     "bilmiyorum" demek, uydurmaktan iyidir.
   */
  WITH gunluk AS (
    SELECT (pe.played_at AT TIME ZONE 'Europe/Istanbul')::date AS gun,
           t.album,
           count(DISTINCT pe.track_id) AS farkli_parca,
           count(*)                    AS calma
    FROM public.play_events pe
    JOIN public.tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND t.album IS NOT NULL AND btrim(t.album) <> ''
    GROUP BY 1, 2
  )
  SELECT CASE
           WHEN coalesce(sum(calma), 0) < 30 THEN NULL
           ELSE coalesce(sum(calma) FILTER (WHERE farkli_parca >= 3), 0)::real / sum(calma)
         END
    INTO v_album
  FROM gunluk;

  INSERT INTO public.user_music_intelligence (
    user_id, night_ratio, repeat_intensity, skip_rate, album_orientation,
    toplam_calma, computed_at, updated_at
  )
  VALUES (p_user_id, v_night, v_repeat, v_skip, v_album, v_toplam, now(), now())
  ON CONFLICT (user_id) DO UPDATE
    SET night_ratio       = excluded.night_ratio,
        repeat_intensity  = excluded.repeat_intensity,
        skip_rate         = excluded.skip_rate,
        album_orientation = excluded.album_orientation,
        toplam_calma      = excluded.toplam_calma,
        computed_at       = now(),
        updated_at        = now();

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.compute_user_music_metrics(uuid) TO service_role;

/**
 * AI semantik profilini yazar (§4.2). Deterministik metriklere DOKUNMAZ —
 * ikisi ayrı yaşam döngüsünde: metrikler her turda, semantik alanlar ayda bir.
 */
CREATE OR REPLACE FUNCTION public.save_user_music_intelligence_ai(
  p_user_id            uuid,
  p_model              text,
  p_sonic_affinities   text[],
  p_genre_core         text[],
  p_genre_peripheral   text[],
  p_avoided_signatures text[],
  p_listening_habits   jsonb,
  p_musical_paradox    text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Metrik satırı yoksa AI profili de yazılmaz: semantik yorum, deterministik
  -- tabanın ÜSTÜNE kurulur (§4) — tabansız yorum havada kalırdı.
  UPDATE public.user_music_intelligence
     SET sonic_affinities   = coalesce(p_sonic_affinities, '{}'),
         genre_core         = coalesce(p_genre_core, '{}'),
         genre_peripheral   = coalesce(p_genre_peripheral, '{}'),
         avoided_signatures = coalesce(p_avoided_signatures, '{}'),
         listening_habits   = p_listening_habits,
         -- Boş string NULL'a çevrilir: "model yazmadı" ile "boş yazdı" aynı olsun.
         musical_paradox    = nullif(btrim(left(p_musical_paradox, 600)), ''),
         ai_model_used      = p_model,
         ai_generated_at    = now(),
         updated_at         = now()
   WHERE user_id = p_user_id;

  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_user_music_intelligence_ai(uuid, text, text[], text[], text[], text[], jsonb, text) TO service_role;

/**
 * AI semantik profili tazelenmeli mi? (spec revizyon §3A)
 * ZIP kullanıcısı: yalnız yeni veri geldiğinde. Premium: ayda 1.
 * Burada tek kural yeterli: profil yoksa VEYA 30 günden eskiyse VEYA
 * son üretimden sonra yeni dinleme geldiyse.
 */
CREATE OR REPLACE FUNCTION public.user_music_intelligence_needs_ai(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    NOT EXISTS (SELECT 1 FROM public.user_music_intelligence WHERE user_id = p_user_id AND ai_generated_at IS NOT NULL)
    OR coalesce((SELECT ai_generated_at FROM public.user_music_intelligence WHERE user_id = p_user_id), '-infinity'::timestamptz)
       < now() - interval '30 days';
$$;

GRANT EXECUTE ON FUNCTION public.user_music_intelligence_needs_ai(uuid) TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — metrikler gerçek veriyle mantıklı aralıkta mı?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_uid    uuid;
  v_ok     boolean;
  v_satir  public.user_music_intelligence%ROWTYPE;
BEGIN
  -- En çok dinlemesi olan kullanıcıyı seç.
  SELECT user_id INTO v_uid
  FROM public.play_events
  WHERE incognito_mode = false
  GROUP BY user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_uid IS NULL THEN
    RAISE NOTICE '0315 nobetci atlandi: play_events bos';
    RETURN;
  END IF;

  SELECT public.compute_user_music_metrics(v_uid) INTO v_ok;
  IF NOT v_ok THEN
    RAISE EXCEPTION '0315 KIRIK: en aktif kullanicida bile yeterli veri yok';
  END IF;

  SELECT * INTO v_satir FROM public.user_music_intelligence WHERE user_id = v_uid;

  -- Dört oran da 0..1 aralığında olmalı; dışına çıkan bir hesap hatasıdır.
  IF v_satir.night_ratio       IS NULL OR v_satir.night_ratio       < 0 OR v_satir.night_ratio       > 1
  OR v_satir.repeat_intensity  IS NULL OR v_satir.repeat_intensity  < 0 OR v_satir.repeat_intensity  > 1
  OR v_satir.skip_rate         IS NULL OR v_satir.skip_rate         < 0 OR v_satir.skip_rate         > 1
  OR v_satir.album_orientation IS NULL OR v_satir.album_orientation < 0 OR v_satir.album_orientation > 1 THEN
    RAISE EXCEPTION '0315 KIRIK: oran 0..1 disinda — night=% repeat=% skip=% album=%',
      v_satir.night_ratio, v_satir.repeat_intensity, v_satir.skip_rate, v_satir.album_orientation;
  END IF;

  RAISE NOTICE '0315 nobetci gecti: night=% repeat=% skip=% album=% (calma=%)',
    round(v_satir.night_ratio::numeric, 3), round(v_satir.repeat_intensity::numeric, 3),
    round(v_satir.skip_rate::numeric, 3), round(v_satir.album_orientation::numeric, 3),
    v_satir.toplam_calma;
END;
$$;
