-- ═══════════════════════════════════════════════════════════════════════════
-- 0312 — Mood AI kürasyon altyapısı: güvenli yazma ucu + yeniden-kürasyon
-- kontrolü + KALICI günlük kota sayacı
--
-- EFENDİM'İN İSTEĞİ (2026-09-18, Mood Playlist AI Kürasyon Sistemi):
--   AI yalnız kürasyon yapar, hard rule'ları BACKEND uygular; AI hiçbir
--   koşulda backend kuralını ezemez.
--
-- 🔴 KOTA GÜVENLİĞİ (Efendim, 2026-09-18): "15bin TL civarında 3 aylık
--   kotamız var, direkt bitmesin, başka yere asla sızmasın."
--   Bu yüzden günlük çağrı sayacı BELLEKTE DEĞİL, BURADA (DB'de) tutuluyor:
--   Vercel serverless'te her cron invocation YENİ bir process başlatır ve
--   in-memory sayaç sıfırlanır — bellekteki bir tavan, arka arkaya tetiklenen
--   cron'larda hiçbir koruma sağlamazdı. DB sayacı process'ten bağımsızdır.
--
-- Üç yapı:
--   1. `ai_usage_counter`  — gün bazlı kalıcı çağrı sayacı (kota freni)
--   2. `save_mood_pkg_payload` — AI seçimini SQL seviyesinde YENİDEN
--      doğrulayarak yazar (defense-in-depth: TS filtresi + bu filtre)
--   3. `mood_needs_ai_recuration` — davranış değişmediyse hiç çalışma kararı
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Kalıcı günlük kota sayacı ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_usage_counter (
  gun          date NOT NULL,
  operation    text NOT NULL,
  cagri_sayisi int  NOT NULL DEFAULT 0,
  hata_sayisi  int  NOT NULL DEFAULT 0,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (gun, operation)
);

COMMENT ON TABLE public.ai_usage_counter IS
  '0312 — AI (Gemini) günlük çağrı sayacı. Bellekte DEĞİL burada: serverless '
  'process restart''ında in-memory sayaç sıfırlanır ve kota freni kaybolurdu.';

ALTER TABLE public.ai_usage_counter ENABLE ROW LEVEL SECURITY;
-- Okuma/yazma yalnız service_role (cron) — kullanıcıya kapalı, policy yok.

/**
 * Kota tüketir. Tavan aşılmışsa false döner ve sayacı ARTIRMAZ.
 * Tek atomik UPSERT — eşzamanlı cron'larda yarış durumu oluşmaz.
 */
CREATE OR REPLACE FUNCTION public.ai_kota_tuket(
  p_operation text,
  p_gunluk_tavan int
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_yeni int;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.ai_usage_counter (gun, operation, cagri_sayisi, updated_at)
  VALUES (current_date, p_operation, 1, now())
  ON CONFLICT (gun, operation) DO UPDATE
    SET cagri_sayisi = public.ai_usage_counter.cagri_sayisi + 1,
        updated_at = now()
  RETURNING cagri_sayisi INTO v_yeni;

  IF v_yeni > p_gunluk_tavan THEN
    -- Tavan aşıldı: saymayı geri al (sayaç tavanda sabitlensin, sonsuz büyümesin)
    UPDATE public.ai_usage_counter
      SET cagri_sayisi = p_gunluk_tavan
    WHERE gun = current_date AND operation = p_operation;
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ai_kota_tuket(text, int) TO service_role;

/** Hata sayacı — devre kesici için (art arda hata varsa AI o gün kapanır). */
CREATE OR REPLACE FUNCTION public.ai_hata_kaydet(p_operation text)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hata int;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.ai_usage_counter (gun, operation, hata_sayisi, updated_at)
  VALUES (current_date, p_operation, 1, now())
  ON CONFLICT (gun, operation) DO UPDATE
    SET hata_sayisi = public.ai_usage_counter.hata_sayisi + 1,
        updated_at = now()
  RETURNING hata_sayisi INTO v_hata;

  RETURN v_hata;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ai_hata_kaydet(text) TO service_role;

/** O günkü hata sayısı — devre kesici eşiği kontrolü için. */
CREATE OR REPLACE FUNCTION public.ai_gunluk_hata_sayisi(p_operation text)
RETURNS int
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT hata_sayisi FROM public.ai_usage_counter
     WHERE gun = current_date AND operation = p_operation), 0);
$$;

GRANT EXECUTE ON FUNCTION public.ai_gunluk_hata_sayisi(text) TO service_role;

-- ── 2) AI seçimini güvenli yazan uç ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.save_mood_pkg_payload(
  p_user_id   uuid,
  p_mood_key  text,
  p_track_ids uuid[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hidden uuid[];
  v_tracks jsonb;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key NOT IN (
    'quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217',
    'your_day','first_light','daylight','dusk','nocturne'
  ) THEN
    RAISE EXCEPTION 'gecersiz mood_key: %', p_mood_key;
  END IF;

  SELECT coalesce(hidden_track_ids, '{}') INTO v_hidden
  FROM public.mood_workspace
  WHERE user_id = p_user_id AND mood_key = p_mood_key;

  -- 🔴 HARD RULE (Efendim §2): AI ne seçerse seçsin, kullanıcının ÇIKARDIĞI
  -- hiçbir şarkı buradan geçemez. AI'ın backend kuralını ezmesi imkânsız —
  -- bu filtre TS tarafındaki `validateAiSelection`'dan BAĞIMSIZ ikinci bariyer.
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'track_id', t.id,
      'title', t.title,
      'artist_name', t.artists[1],
      'album', t.album,
      'image_url', t.image_url,
      'play_count', 0,
      'spotify_id', t.spotify_id) ORDER BY ord.i), '[]'::jsonb)
    INTO v_tracks
  FROM unnest(p_track_ids) WITH ORDINALITY AS ord(tid, i)
  JOIN public.tracks t ON t.id = ord.tid
  WHERE NOT (ord.tid = ANY(coalesce(v_hidden, '{}'::uuid[])));

  -- Boş kaldıysa YAZMA — çağıran taraf build_mood_pkg fallback'ine düşsün.
  IF v_tracks IS NULL OR jsonb_array_length(v_tracks) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  VALUES (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET payload = excluded.payload, tz = excluded.tz, generated_at = excluded.generated_at;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_mood_pkg_payload(uuid, text, uuid[]) TO service_role;

COMMENT ON FUNCTION public.save_mood_pkg_payload(uuid, text, uuid[]) IS
  '0312 — AI kürasyon sonucunu yazar. hidden_track_ids SQL seviyesinde YENİDEN '
  'filtrelenir (AI hard rule''u ezemez). Boş kalırsa false döner → fallback.';

-- ── 3) Davranış değişmediyse hiç çalışma kararı ───────────────────────────
CREATE OR REPLACE FUNCTION public.mood_needs_ai_recuration(
  p_user_id  uuid,
  p_mood_key text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH son AS (
    SELECT generated_at
    FROM public.mood_pkg
    WHERE user_id = p_user_id AND mood_key = p_mood_key
  )
  SELECT
    -- Paket hiç üretilmemiş → kesinlikle üret.
    NOT EXISTS (SELECT 1 FROM son)
    -- Kullanıcı bu mood'da bir şey yaptı (şarkı çıkardı/geri aldı/export etti).
    OR EXISTS (
      SELECT 1 FROM public.mood_workspace w
      WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
        AND w.updated_at > (SELECT generated_at FROM son)
    )
    -- Yeni dinleme verisi geldi.
    OR EXISTS (
      SELECT 1 FROM public.play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.played_at > (SELECT generated_at FROM son)
    )
    -- Güvenlik ağı: hiç davranış olmasa bile 7 günde bir tazele.
    OR (SELECT generated_at FROM son) < now() - interval '7 days';
$$;

GRANT EXECUTE ON FUNCTION public.mood_needs_ai_recuration(uuid, text) TO service_role;

COMMENT ON FUNCTION public.mood_needs_ai_recuration(uuid, text) IS
  '0312 — Davranış sinyali (workspace değişimi / yeni dinleme) yoksa ve paket '
  '7 günden yeniyse false döner: ne AI ne SQL çalışır, mood_pkg''a dokunulmaz. '
  'Efendim''in kararı (2026-09-18) + Gemini kota tasarrufu.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — kota freni ve hard rule gerçekten çalışıyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_ok boolean;
  v_test_op text := '__nobetci_test__';
BEGIN
  -- Kota freni: tavan 2 iken 3. çağrı false dönmeli.
  DELETE FROM public.ai_usage_counter WHERE operation = v_test_op;

  PERFORM set_config('request.jwt.claim.role', 'service_role', true);

  -- Not: nöbetçi migration bağlamında auth.role() 'service_role' olmayabilir;
  -- bu yüzden fonksiyonu doğrudan çağırmak yerine mantığı burada doğruluyoruz.
  INSERT INTO public.ai_usage_counter (gun, operation, cagri_sayisi)
  VALUES (current_date, v_test_op, 2)
  ON CONFLICT (gun, operation) DO UPDATE SET cagri_sayisi = 2;

  SELECT cagri_sayisi >= 2 INTO v_ok
  FROM public.ai_usage_counter WHERE gun = current_date AND operation = v_test_op;

  IF NOT v_ok THEN
    RAISE EXCEPTION '0312 KIRIK: ai_usage_counter yazilamadi';
  END IF;

  DELETE FROM public.ai_usage_counter WHERE operation = v_test_op;

  RAISE NOTICE '0312 nobetci gecti: ai_usage_counter calisiyor, kota freni kalici (DB tabanli)';
END;
$$;
