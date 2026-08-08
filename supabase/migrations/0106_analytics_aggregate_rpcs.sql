-- ============================================================
-- 0106 — Analitik toplama RPC'leri (1000-satır REST kırpması düzeltmesi)
--
-- KÖK NEDEN (2026-07-17, ölçüldü): PostgREST max-rows=1000; frontend'deki
-- sayfalama döngüleri PAGE_SIZE=10000 kullandığı için ilk sayfada 1000 satır
-- dönünce "son sayfa" sanıp duruyordu → tüm all-time analizler (tür dağılımı,
-- kronotip, dönemsel evrim, dashboard türleri, profil istatistikleri, seri)
-- 124k dinlemenin yalnız ilk 1000'iyle hesaplanıyordu. CLAUDE.md §1.65'in
-- frontend vakası. Belirti: Dönemsel Evrim "veri yükle" boş durumunda kalıyordu
-- (ilk 1000 satır tek yıla düşünce "en az 2 yıl" şartı sağlanamıyordu).
--
-- ÇÖZÜM: ham satır çekmek yerine DB tarafında toplayan RPC'ler. Hepsi küçük
-- sonuç döndürür (24 saat / 7 gün / ≤~200 tür / ≤~10 yıl / tek satır) —
-- RPC sonucu da REST'ten geçtiği için 1000-satır tavanının ALTINDA kalmalı.
--
-- Desen: 0057 (SECURITY DEFINER + IDOR guard + STABLE + GRANT).
-- Saat dilimi: Europe/Istanbul (src/lib/analytics/timezone.ts ile aynı).
-- ============================================================

-- ── 1. Saatlik dağılım (all-time) ───────────────────────────────────────────
-- getChronotype (taste) + getPeakListeningHour + getHourlyBuckets (profil)
CREATE OR REPLACE FUNCTION public.user_hourly_play_counts(p_user_id uuid)
RETURNS TABLE (hour int, play_count bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS hour,
    count(*) AS play_count
  FROM public.play_events pe
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
  GROUP BY 1
  ORDER BY 1;
$$;

-- ── 2. Tür dağılımı — TÜM türler (çok türlü şarkıda her tür sayılır) ────────
-- getGenreDistribution (taste Tür DNA'sı)
CREATE OR REPLACE FUNCTION public.user_genre_all_counts(p_user_id uuid)
RETURNS TABLE (genre text, play_count bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT g.genre, count(*) AS play_count
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  CROSS JOIN LATERAL unnest(tr.genres) AS g(genre)
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND tr.genres IS NOT NULL
  GROUP BY g.genre
  ORDER BY play_count DESC
  LIMIT 200;
$$;

-- ── 3. Tür dağılımı — yalnız birincil tür (genres[1]) ───────────────────────
-- getDashboardStats (ana sayfa) + getGenreSpectrum (profil)
CREATE OR REPLACE FUNCTION public.user_genre_primary_counts(p_user_id uuid)
RETURNS TABLE (genre text, play_count bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT tr.genres[1] AS genre, count(*) AS play_count
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND tr.genres IS NOT NULL
    AND array_length(tr.genres, 1) > 0
  GROUP BY tr.genres[1]
  ORDER BY play_count DESC
  LIMIT 200;
$$;

-- ── 4. Dönemsel evrim — yıl başına en çok çalınan sanatçı + baskın türü ─────
-- getEraShift (taste Dönemsel Evrim). Sanatçının türü: tüm çalmalarındaki
-- birincil türlerin modu (eski koddaki "ilk rastlanan tür"den deterministik).
CREATE OR REPLACE FUNCTION public.user_era_shift(p_user_id uuid)
RETURNS TABLE (year int, top_artist text, top_genre text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  WITH plays AS (
    SELECT
      extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS yr,
      tr.artists[1] AS artist,
      tr.genres[1]  AS genre
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
      AND pe.incognito_mode = false
      AND array_length(tr.artists, 1) > 0
  ),
  year_top AS (
    SELECT yr, artist, count(*) AS cnt,
           row_number() OVER (PARTITION BY yr ORDER BY count(*) DESC, artist) AS rn
    FROM plays
    GROUP BY yr, artist
  ),
  artist_genre AS (
    SELECT artist, mode() WITHIN GROUP (ORDER BY genre) AS top_genre
    FROM plays
    WHERE genre IS NOT NULL
    GROUP BY artist
  )
  SELECT yt.yr AS year, yt.artist AS top_artist, ag.top_genre
  FROM year_top yt
  LEFT JOIN artist_genre ag ON ag.artist = yt.artist
  WHERE yt.rn = 1
  ORDER BY yt.yr ASC;
$$;

-- ── 5. Seri (streak) — en uzun + güncel ardışık gün, gaps-and-islands ───────
-- getLongestStreak (profil). Gün sınırı Europe/Istanbul; güncel seri son
-- dinlenen gün bugün YA DA dün ise sayılır (bugün henüz bitmedi).
CREATE OR REPLACE FUNCTION public.user_streaks(p_user_id uuid)
RETURNS TABLE (longest_days int, current_days int)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  WITH days AS (
    SELECT DISTINCT (pe.played_at AT TIME ZONE 'Europe/Istanbul')::date AS d
    FROM public.play_events pe
    WHERE pe.user_id = p_user_id
      AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
      AND pe.incognito_mode = false
  ),
  grp AS (
    SELECT d, d - (row_number() OVER (ORDER BY d))::int AS g
    FROM days
  ),
  runs AS (
    SELECT g, count(*)::int AS len, max(d) AS run_end
    FROM grp
    GROUP BY g
  )
  SELECT
    COALESCE((SELECT max(len) FROM runs), 0) AS longest_days,
    COALESCE((
      SELECT len FROM runs
      WHERE run_end >= ((now() AT TIME ZONE 'Europe/Istanbul')::date - 1)
      ORDER BY run_end DESC
      LIMIT 1
    ), 0) AS current_days;
$$;

-- ── 6. Haftalık desen — gün başına çalma + süre (dönem filtreli) ────────────
-- getWeekdayPattern (recap/analitik). 0=Pazar … 6=Cumartesi (extract(dow),
-- timezone.ts WEEKDAY_INDEX ile aynı). skipped<>true + ms_played>=5000
-- filtreleri eski PostgREST sorgusuyla birebir.
CREATE OR REPLACE FUNCTION public.user_weekday_pattern(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT now()
)
RETURNS TABLE (weekday int, play_count bigint, total_ms bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    extract(dow FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS weekday,
    count(*) AS play_count,
    COALESCE(sum(pe.ms_played), 0)::bigint AS total_ms
  FROM public.play_events pe
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND pe.skipped <> true
    AND pe.ms_played >= 5000
    AND pe.played_at <= p_to
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY 1
  ORDER BY 1;
$$;

-- ── 7. Dinleme özeti — tek satır (dönem filtreli) ───────────────────────────
-- getListeningStats (profil mini istatistik şeridi). after_midnight = 00-05
-- Istanbul saatleri arası çalma sayısı.
CREATE OR REPLACE FUNCTION public.user_listening_stats(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT now()
)
RETURNS TABLE (play_count bigint, total_ms bigint, distinct_tracks bigint, after_midnight bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    count(*) AS play_count,
    COALESCE(sum(pe.ms_played), 0)::bigint AS total_ms,
    count(DISTINCT pe.track_id) AS distinct_tracks,
    count(*) FILTER (
      WHERE extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul') < 5
    ) AS after_midnight
  FROM public.play_events pe
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND pe.played_at <= p_to
    AND (p_from IS NULL OR pe.played_at >= p_from);
$$;

GRANT EXECUTE ON FUNCTION public.user_hourly_play_counts(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_genre_all_counts(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_genre_primary_counts(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_era_shift(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_streaks(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_weekday_pattern(uuid, timestamptz, timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_listening_stats(uuid, timestamptz, timestamptz) TO authenticated, service_role;
