-- 0259 — FAZ EŞLEŞME-V2 · FAZ 4+5: parti sadeleştirme + slot yaşam döngüsü
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md (FAZ 4, FAZ 5)
--
-- Efendim'in kaldırılmasını istedikleri:
--   üç kulvar + kota · soğutma cezası · pas cezası ·
--   "istek gönderilmiş/alınmış" filtresi
-- Kalanlar (bilinçli):
--   engellenmiş · silinmiş · keşfedilemez · KULLANICININ KENDİ reddettiği
--   · müzik verisi olmayan · cinsiyet/yaş/şehir/ilgi filtreleri

-- ═══════════════════════════════════════════════════════════════════
-- 1. ŞEMA ÖN KOŞULU — ölçümle yakalandı
-- ═══════════════════════════════════════════════════════════════════
-- 🔴 `match_type` CHECK kısıtı yalnız ('now','evergreen','rare') kabul
--    ediyordu. Plan 'score' yazacaktı → INSERT **REDDEDİLİRDİ**.
--    Kısıt genişletiliyor (eski değerler korunuyor: geçmiş 2.477 satır
--    hâlâ geçerli olmalı).
ALTER TABLE public.match_daily_slots
  DROP CONSTRAINT IF EXISTS match_daily_slots_match_type_check;
ALTER TABLE public.match_daily_slots
  ADD CONSTRAINT match_daily_slots_match_type_check
  CHECK (match_type = ANY (ARRAY['now','evergreen','rare','score']));

-- 🔴 FAZ 5 ön koşulu: `state` kısıtında 'expired' YOKTU.
--    Ölçüldü: 2.466 slot 'active', 0 'expired' — eskitme hiç işlememiş.
ALTER TABLE public.match_daily_slots
  DROP CONSTRAINT IF EXISTS match_daily_slots_state_check;
ALTER TABLE public.match_daily_slots
  ADD CONSTRAINT match_daily_slots_state_check
  CHECK (state = ANY (ARRAY['active','requested','rejected','matched','expired']));

-- ═══════════════════════════════════════════════════════════════════
-- 2. build_match_batch — TEK SKOR
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ `p_date DEFAULT rosso_bugun()` KORUNMALI — ölçüldü:
--   `worker/app/pipeline/match_batch_runner.py:61` bu RPC'yi
--   `{"p_user_id": uid}` ile, yani p_date GÖNDERMEDEN çağırıyor.
--   Varsayılan kaldırılsaydı gece cron'u kırılırdı.
--   (Postgres `CREATE OR REPLACE` ile varsayılan kaldırmaya izin
--    vermiyor; bu hata zaten uygulamada yakalandı.)
CREATE OR REPLACE FUNCTION public.build_match_batch(
  p_user_id uuid,
  p_date date DEFAULT public.rosso_bugun()
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inserted INTEGER := 0;
  v_gender   TEXT;
  v_pref     TEXT[];
  v_my_city  TEXT;
  v_age_min  SMALLINT;
  v_age_max  SMALLINT;
  v_same_city BOOLEAN;
  v_interests TEXT[];
  v_desired   TEXT[];
  v_kalan    INT;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref, city INTO v_gender, v_pref, v_my_city
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN 0; END IF;

  SELECT age_min, age_max, same_city_only, interest_keys, desired_partner_interests
  INTO v_age_min, v_age_max, v_same_city, v_interests, v_desired
  FROM public.user_match_filters WHERE user_id = p_user_id;
  v_same_city := COALESCE(v_same_city, false);
  v_interests := COALESCE(v_interests, '{}');
  v_desired   := COALESCE(v_desired, '{}');

  -- ─── FAZ 5: ESKİTME ───────────────────────────────────────────────
  -- 🔴 Ölçüldü (2026-08-10): 2.466 slot 'active', 0 'expired'.
  --    Eskitme hiç işlememiş; kartlar sonsuza dek birikiyordu.
  --    Efendim soğutma cezasını kaldırdığı için bu DAHA da önemli:
  --    "günlük 5 kişi" vaadi ancak dünün kartı düşerse anlam taşır.
  -- ⚠ 'requested'/'matched' DOKUNULMAZ — onlar kullanıcının verdiği
  --    tepki, sistemin ürettiği öneri değil.
  UPDATE public.match_daily_slots
  SET state = 'expired'
  WHERE user_id = p_user_id AND batch_date < p_date AND state = 'active';

  DELETE FROM public.match_daily_slots
  WHERE user_id = p_user_id AND batch_date = p_date AND state = 'active';

  SELECT 5 - count(*) INTO v_kalan
  FROM public.match_daily_slots
  WHERE user_id = p_user_id AND batch_date = p_date;
  IF v_kalan <= 0 THEN RETURN 0; END IF;

  WITH candidates AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.deleted_at IS NULL
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      -- ✅ KALIYOR: kullanıcının KENDİ eliyle reddettiği.
      --    Efendim: "kullanıcılardan biri kendi eliyle eşleşmeyi
      --    reddetmedikçe eşleşme havuzundan çıkmasın."
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp
                      WHERE mp.user_id = p_user_id AND mp.passed_id = sp.user_id)
      -- 🚫 KALDIRILDI: "istek gönderilmiş/alınmış" filtresi.
      --    Efendim: "daha önce istek gönderdiğim veya bana istek
      --    gönderen birinin çıkmaması iyi değil."
      --    (Ölçülmüştü: bu filtre 13 adayı 6'ya düşürüyordu.)
      -- 🚫 KALDIRILDI: comments (tanışma) filtresi — aynı gerekçe.
      AND EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id = sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id = p_user_id AND ms.candidate_id = sp.user_id
                        AND ms.batch_date = p_date)
      AND (v_age_min IS NULL OR date_part('year', age(sp.birth_date)) >= v_age_min)
      AND (v_age_max IS NULL OR date_part('year', age(sp.birth_date)) <= v_age_max)
      AND (NOT v_same_city OR sp.city = v_my_city)
      AND (v_interests = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_interests)))
      AND (v_desired = '{}' OR EXISTS (
            SELECT 1 FROM public.profile_interests pi
            WHERE pi.user_id = sp.user_id AND pi.interest_key = ANY(v_desired)))
  ),
  skorlu AS (
    SELECT c.cand, s.score, s.shared_tracks, s.shared_artists
    FROM candidates c
    CROSS JOIN LATERAL public.pair_score_v2(p_user_id, c.cand) s
    -- 🔴 KIRMIZI ÇİZGİ: ortak noktası olmayan aday listeye GİRMEZ.
    --    pair_score_v2 zaten 0 döndürüyor; burada da eleniyor ki
    --    "5 slot doldurmak için" gürültü çekilmesin.
    WHERE s.score > 0
  )
  -- 🚫 KALDIRILDI: üç kulvar (now/evergreen/rare) + kulvar kotası.
  -- 🚫 KALDIRILDI: soğutma çarpanı (dün gösterileni cezalandırma).
  -- 🚫 KALDIRILDI: pas cezası (reddedilene davranışça benzeyeni cezalandırma).
  --    Efendim: "müzik zevkimiz uyuşsa bile ben birini dış görünüşü
  --    yüzünden beğenmemiş olabilirim" — yanlış çıkarımdı.
  INSERT INTO public.match_daily_slots
    (user_id, candidate_id, batch_date, raw_score, match_type, state,
     now_overlap, evergreen_overlap, shared_rare)
  SELECT p_user_id, s.cand, p_date, s.score, 'score', 'active',
         s.shared_tracks, s.shared_artists, '[]'::jsonb
  FROM (SELECT * FROM skorlu ORDER BY score DESC LIMIT v_kalan) s
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

COMMENT ON FUNCTION public.build_match_batch(uuid, date) IS
  'FAZ ESLESME-V2: tek skor siralamasi. Uc kulvar, sogutma, pas cezasi ve '
  '"istek gonderilmis" filtresi KALDIRILDI. ortak=0 aday listeye girmez.';

-- ═══════════════════════════════════════════════════════════════════
-- 3. NÖBETÇİ — sonuca bakar
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_uid uuid;
  v_n int;
  v_sifir int;
  v_bugun date;
BEGIN
  SELECT public.rosso_bugun() INTO v_bugun;
  SELECT user_id INTO v_uid FROM public.social_profiles WHERE username = 'ugur';

  PERFORM public.build_match_batch(v_uid, v_bugun);

  SELECT count(*) INTO v_n
  FROM public.match_daily_slots
  WHERE user_id = v_uid AND batch_date = v_bugun AND state = 'active';

  -- Üretilen her slotun GERÇEKTEN ortak noktası olmalı
  SELECT count(*) INTO v_sifir
  FROM public.match_daily_slots ms
  CROSS JOIN LATERAL public.pair_score_v2(ms.user_id, ms.candidate_id) s
  WHERE ms.user_id = v_uid AND ms.batch_date = v_bugun AND ms.state = 'active'
    AND s.shared_tracks + s.shared_artists = 0;

  IF v_sifir > 0 THEN
    RAISE EXCEPTION 'KIRMIZI CIZGI: % slot ortak noktasi olmayan adayla uretildi', v_sifir;
  END IF;

  RAISE NOTICE 'FAZ 4 nobetci gecti: % aktif slot, hepsinin ortak noktasi var', v_n;
END;
$$;
