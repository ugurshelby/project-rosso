-- 0322_editorial_katman_d_genisleme.sql
-- Katman D genişlemesi (rosso-ai-integration.md §6): Taste kimlik yorumları, Recap
-- kapak etiketleri (paylaşılan etiket havuzu), Journey yıl hikâyeleri ve kapanış metni.
--
-- Üç parça:
--  1. editorial_notes.kind CHECK genişler (taste_identity, journey_finale).
--  2. editorial_tag_pool — AI'ın BİR KEZ ürettiği, TR+EN, kategorili etiket havuzu.
--     Tüm kullanıcılar aynı havuzu paylaşır; her recap için AI havuzdan SEÇER.
--     Kişisel veri içermez → giriş yapmış herkes okuyabilir; yazma yalnız service_role.
--  3. journey_year_facts(uuid) — yıl başına GERÇEK dinleme olguları (gece payı, tepe
--     saat, sütun/kuyruklu yıldız parça). Journey'deki "Circadian rhythm / Orbital
--     obsession / A shelter in time" satırlarının AI yorumları YALNIZ bunun üzerine kurulur.
--
-- 🔴 NEDEN 3: canlıda journey_year_pkg satırlarında `latent` HİÇ yok; arayüz
-- `getYearLatent()` ile sin-dalgasından ÜRETİLMİŞ sahte saat dağılımı gösteriyordu
-- (sabit tablo + %40 gece payı). AI bu uydurma sayıları yorumlamamalı.

ALTER TABLE public.editorial_notes DROP CONSTRAINT IF EXISTS editorial_notes_kind_check;
ALTER TABLE public.editorial_notes
  ADD CONSTRAINT editorial_notes_kind_check
  CHECK (kind IN ('recap_character', 'journey_years', 'liner_note', 'taste_identity', 'journey_finale'));

-- ── Etiket havuzu ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.editorial_tag_pool (
  slug           text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 40),
  category       text NOT NULL CHECK (category IN ('genre', 'mood', 'tempo', 'character', 'period')),
  label_tr       text NOT NULL CHECK (char_length(label_tr) BETWEEN 2 AND 28),
  label_en       text NOT NULL CHECK (char_length(label_en) BETWEEN 2 AND 28),
  model          text NOT NULL,
  prompt_version text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.editorial_tag_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS editorial_tag_pool_okuma ON public.editorial_tag_pool;
CREATE POLICY editorial_tag_pool_okuma ON public.editorial_tag_pool
  FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.editorial_tag_pool FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.editorial_tag_pool TO authenticated;
GRANT ALL ON public.editorial_tag_pool TO service_role;

-- ── Yıl olguları ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.journey_year_facts(p_user_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH pe AS (
    SELECT e.track_id,
           e.played_at,
           extract(year  FROM e.played_at AT TIME ZONE 'Europe/Istanbul')::int AS yr,
           extract(hour  FROM e.played_at AT TIME ZONE 'Europe/Istanbul')::int AS hr,
           date_trunc('month', e.played_at AT TIME ZONE 'Europe/Istanbul')     AS mon
    FROM public.play_events e
    WHERE e.user_id = p_user_id
      AND e.incognito_mode = false
      AND e.track_id IS NOT NULL
  ),
  yil AS (
    SELECT yr,
           count(*)::int AS plays,
           count(*) FILTER (WHERE hr >= 23 OR hr < 5)::int AS night_plays
    FROM pe GROUP BY yr HAVING count(*) >= 200
  ),
  tepe AS (
    SELECT DISTINCT ON (yr) yr, hr AS peak_hour
    FROM (SELECT yr, hr, count(*) AS n FROM pe GROUP BY yr, hr) s
    ORDER BY yr, n DESC, hr
  ),
  izler AS (
    SELECT yr, track_id,
           count(*)::int AS plays,
           count(DISTINCT mon)::int AS months,
           (max(played_at)::date - min(played_at)::date)::int AS span_days
    FROM pe GROUP BY yr, track_id
  ),
  sutun AS (
    SELECT DISTINCT ON (yr) yr, track_id, plays, months
    FROM izler
    WHERE plays >= 8 AND months >= 5
    ORDER BY yr, months DESC, plays DESC
  ),
  kuyruklu AS (
    SELECT DISTINCT ON (yr) yr, track_id, plays, span_days
    FROM izler
    WHERE plays >= 15 AND span_days <= 30
    ORDER BY yr, plays DESC
  )
  SELECT coalesce(jsonb_agg(
    jsonb_strip_nulls(jsonb_build_object(
      'year', y.yr,
      'plays', y.plays,
      'night_pct', round(100.0 * y.night_plays / y.plays)::int,
      'peak_hour', t.peak_hour,
      'pillar', CASE WHEN s.track_id IS NULL THEN NULL ELSE jsonb_build_object(
          'title', ts.title, 'artist', ts.artists[1], 'plays', s.plays, 'active_months', s.months) END,
      'comet', CASE WHEN k.track_id IS NULL THEN NULL ELSE jsonb_build_object(
          'title', tk.title, 'artist', tk.artists[1], 'plays', k.plays, 'span_days', k.span_days) END
    )) ORDER BY y.yr), '[]'::jsonb)
  FROM yil y
  LEFT JOIN tepe t ON t.yr = y.yr
  LEFT JOIN sutun s ON s.yr = y.yr
  LEFT JOIN public.tracks ts ON ts.id = s.track_id
  LEFT JOIN kuyruklu k ON k.yr = y.yr
  LEFT JOIN public.tracks tk ON tk.id = k.track_id;
$$;

-- Ders 16: SECURITY DEFINER → önce PUBLIC/istemci rollerinden al, sonra yalnız cron'a ver.
REVOKE ALL ON FUNCTION public.journey_year_facts(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.journey_year_facts(uuid) TO service_role;

DO $$
BEGIN
  IF has_function_privilege('authenticated', 'public.journey_year_facts(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.journey_year_facts(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION '0322: journey_year_facts istemci rollerine açık';
  END IF;
  IF has_table_privilege('authenticated', 'public.editorial_tag_pool', 'INSERT')
     OR has_table_privilege('anon', 'public.editorial_tag_pool', 'SELECT') THEN
    RAISE EXCEPTION '0322: editorial_tag_pool yetkileri fazla geniş';
  END IF;
END $$;
