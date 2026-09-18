-- ═══════════════════════════════════════════════════════════════════════════
-- 0310 — Your Years: kullanıcının tamamlanmış her takvim yılı için statik
-- Top 100 arşiv playlist'i.
--
-- EFENDİM'İN İSTEĞİ (2026-09-18): "Your Years" — o yılın Top 100'ü, yalnızca
-- tamamlanmış yıllar, isim sadece yıl sayısı, BİR KEZ ÜRETİLİP SONSUZA DEK
-- DONAR (periyodik yeniden hesaplama YOK).
--
-- TASARIM KARARI — neden `mood_pkg`'a EKLENMEDİ, ayrı `year_pkg` tablosu:
--   `mood_pkg` cron'un her turunda `payload`'ı YENİDEN YAZAR (ON CONFLICT DO
--   UPDATE). Your Years tam tersini istiyor: bir kez yaz, bir daha dokunma.
--   Aynı tabloda iki farklı yazma davranışı çelişir — ayrı tablo, ayrı RPC.
--
-- `year_pkg` INSERT'i `ON CONFLICT DO NOTHING` YERİNE `build_year_pkg`
-- içinde açık `IF EXISTS THEN RETURN false` kontrolü ile yapılıyor — bu daha
-- okunabilir ve "zaten var, dokunmadım" ile "veri yok, üretemedim" arasını
-- net ayırıyor (ikisi de false dönerdi, ama üretim yorumlarında bu farkı
-- öngörmek çağıran tarafı yanıltmasın diye).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) yearly_top_tracks — bir kullanıcının bir yıldaki Top 100'ü ──────────
CREATE OR REPLACE FUNCTION public.yearly_top_tracks(p_user_id uuid, p_year int)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  album       text,
  image_url   text,
  play_count  bigint,
  spotify_id  text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH yil_calmalari AS (
    SELECT pe.track_id, count(*)::bigint AS calma
    FROM play_events pe
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      AND pe.played_at >= make_timestamptz(p_year, 1, 1, 0, 0, 0, 'Europe/Istanbul')
      AND pe.played_at <  make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'Europe/Istanbul')
    GROUP BY pe.track_id
  ),
  puanli AS (
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, yc.calma,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY yc.calma DESC) AS artist_rn
    FROM yil_calmalari yc JOIN tracks t ON t.id = yc.track_id
    WHERE array_length(t.artists, 1) > 0
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.spotify_id
  FROM puanli p
  WHERE p.artist_rn <= 3  -- sanatçı yoğunlaşması dengeleme (ürün kararı, Efendim onaylı eşik)
  ORDER BY p.calma DESC
  LIMIT 100
$$;

GRANT EXECUTE ON FUNCTION public.yearly_top_tracks(uuid, int) TO authenticated, service_role;

COMMENT ON FUNCTION public.yearly_top_tracks(uuid, int) IS
  '0310 — Bir kullanıcının bir takvim yılındaki Top 100 track''i. Sanatçı '
  'yoğunlaşması artist_rn<=3 ile dengeleniyor. Europe/Istanbul takvim yılı sınırı.';

-- ── 2) completed_years_for_user — tamamlanmış yılları listele ──────────────
CREATE OR REPLACE FUNCTION public.completed_years_for_user(p_user_id uuid)
RETURNS int[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(DISTINCT yil ORDER BY yil), '{}')
  FROM (
    SELECT extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS yil
    FROM play_events pe
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
  ) y
  WHERE yil < extract(year FROM now() AT TIME ZONE 'Europe/Istanbul')::int
$$;

GRANT EXECUTE ON FUNCTION public.completed_years_for_user(uuid) TO authenticated, service_role;

COMMENT ON FUNCTION public.completed_years_for_user(uuid) IS
  '0310 — İçinde bulunulan yıl HARİÇ, kullanıcının dinleme verisi olan tüm '
  'takvim yılları. Cron her gün çalıştığı için 1 Ocak''ta en geç 1 gün '
  'gecikmeyle bir önceki yıl "tamamlanmış" sayılır.';

-- ── 3) year_pkg tablosu ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.year_pkg (
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year         int  NOT NULL,
  payload      jsonb NOT NULL,
  cover_url    text,
  generated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, year)
);

COMMENT ON TABLE public.year_pkg IS
  '0310 — Your Years: kullanıcı başına, tamamlanmış her yıl için Top 100 '
  'arşivi. BİR KEZ YAZILIR, bir daha güncellenmez (build_year_pkg zaten var '
  'olan yılı atlar) — mood_pkg''in aksine "donmuş" veri.';

COMMENT ON COLUMN public.year_pkg.cover_url IS
  'Build-time sharp composite ile üretilmiş, catalog-images bucket''ına '
  'yüklenmiş statik yıl kapağı URL''i (0084''teki mevcut bucket, ek bucket yok).';

ALTER TABLE public.year_pkg ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS year_pkg_own_read ON public.year_pkg;
CREATE POLICY year_pkg_own_read ON public.year_pkg
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Yazma yalnız service_role (RLS'i zaten bypass eder, netlik için policy yok —
-- mood_pkg tablosuyla aynı desen).

-- ── 4) build_year_pkg — donmuş veri kuralını uygulayan üretici ─────────────
CREATE OR REPLACE FUNCTION public.build_year_pkg(p_user_id uuid, p_year int)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tracks jsonb;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Donmuş veri kuralı: zaten üretilmişse DOKUNMA.
  IF EXISTS (SELECT 1 FROM public.year_pkg WHERE user_id = p_user_id AND year = p_year) THEN
    RETURN false;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'track_id', y.track_id, 'title', y.title, 'artist_name', y.artist_name,
      'album', y.album, 'image_url', y.image_url, 'play_count', y.play_count,
      'spotify_id', y.spotify_id)), '[]'::jsonb)
    INTO v_tracks
  FROM public.yearly_top_tracks(p_user_id, p_year) y;

  IF jsonb_array_length(v_tracks) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.year_pkg (user_id, year, payload, generated_at)
  VALUES (p_user_id, p_year, v_tracks, now());

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.build_year_pkg(uuid, int) TO service_role;

COMMENT ON FUNCTION public.build_year_pkg(uuid, int) IS
  '0310 — Idempotent: yıl zaten üretilmişse false döner ve dokunmaz. Her gün '
  'çağrılsa da güvenli, ekstra maliyeti yalnız EXISTS kontrolü.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — build_year_pkg gerçekten donuyor mu (ikinci çağrı no-op)?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_years int[];
  v_test_year int;
  v_ilk boolean;
  v_ikinci boolean;
  v_onceden_vardi boolean;
BEGIN
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0310 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  SELECT public.completed_years_for_user(v_test_user) INTO v_years;
  IF v_years IS NULL OR array_length(v_years, 1) IS NULL THEN
    RAISE NOTICE '0310 nobetci ATLANDI: test kullanicisinda tamamlanmis yil yok';
    RETURN;
  END IF;

  v_test_year := v_years[1];

  v_onceden_vardi := EXISTS (
    SELECT 1 FROM public.year_pkg WHERE user_id = v_test_user AND year = v_test_year);

  IF v_onceden_vardi THEN
    RAISE NOTICE '0310 nobetci: yil % zaten uretilmisti, sadece donma testi yapiliyor', v_test_year;
    v_ikinci := public.build_year_pkg(v_test_user, v_test_year);
    IF v_ikinci THEN
      RAISE EXCEPTION '0310 KIRIK: var olan yil pakedi build_year_pkg tarafindan TEKRAR yazildi (donma kurali bozuk)';
    END IF;
    RAISE NOTICE '0310 nobetci gecti: var olan yil paketine dokunulmadi';
    RETURN;
  END IF;

  v_ilk := public.build_year_pkg(v_test_user, v_test_year);
  IF NOT v_ilk THEN
    RAISE NOTICE '0310 nobetci ATLANDI: yil % icin yeterli veri yok (build_year_pkg false döndü)', v_test_year;
    RETURN;
  END IF;

  v_ikinci := public.build_year_pkg(v_test_user, v_test_year);
  IF v_ikinci THEN
    RAISE EXCEPTION '0310 KIRIK: ayni yil icin IKINCI build_year_pkg cagrisi true döndü (donma kurali bozuk)';
  END IF;

  RAISE NOTICE '0310 nobetci gecti: yil % uretildi ve dondu, test_user=%', v_test_year, v_test_user;
END;
$$;
