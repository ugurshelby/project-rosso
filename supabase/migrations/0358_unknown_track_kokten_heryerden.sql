-- 0358 — "Unknown Track" placeholder'ını KÖKTEN, HER YERDEN hariç tut (2026-09-28)
--
-- 0357 yalnız dashboard'un canlı RPC'lerini (recap_top_tracks/recap_top_artists)
-- düzeltmişti. Efendim aynı placeholder'ı Recap dondurulmuş kartlarında
-- (busiest day, obsession, #1 ile geçirilen zaman) VE Geçmiş sayfasında da
-- gördü — bu ikisi FARKLI RPC'ler kullanıyor, 0357 onları kapsamıyordu.
--
-- Bu migration, `tracks` tablosuna GERÇEKTEN dokunan ve kullanıcıya track
-- kimliği (başlık/sanatçı) gösteren HER fonksiyonu tarar ve aynı deseni
-- (spotify_id IS NULL + title = 'Unknown Track') hariç tutar:
--   Recap dondurulmuş kartlar: recap_peak_day, recap_obsession, recap_number_one
--   Geçmiş sayfası:            history_top_tracks, history_top_artists, history_top_albums
--   Journey:                   get_journey_first_played, get_journey_last_played,
--                              get_journey_mining_events, get_journey_pillar_candidates,
--                              journey_car_top_tracks, journey_year_facts, get_journey_years
--
-- ÖNLEM (tekrar oluşmasın diye): `resolve_or_create_track_by_name` (migration
-- 0356) artık title tam olarak 'Unknown Track' olan girdileri hiç işlemiyor —
-- bu satırlar için `tid` hiç üretilmez, worker (export_runner.py) o olayı
-- sessizce atlar (pre-0356 davranışına döner: gerçek adı olmayan/tanınmayan
-- parça play_events'e hiç yazılmaz). Yeni bir ZIP import'unda bu placeholder
-- BİR DAHA asla oluşmaz.
--
-- NOT: Zaten var olan 910 play_events satırı + 1 track satırı (kullanıcı
-- 08850f96-…) bu migration'la SİLİNMEDİ — kalıcı silme "dur ve sor" kuralına
-- girer, Efendim'in onayı bekleniyor. Bu migration onları GİZLER (tüm okuma
-- yollarında), silme ayrı bir adım.
--
-- KURAL DOSYASI: Bu desenin gelecekte tekrar yazılması gerekirse
-- `docs/reference/kural-veritabani-islemleri.md`'ye eklenen not izlenmeli
-- (bkz. o dosyanın "Placeholder track'ler" bölümü).

-- ── Önlem: yeni "Unknown Track" bir daha oluşmasın ──────────────────────────
CREATE OR REPLACE FUNCTION public.resolve_or_create_track_by_name(p_tracks jsonb)
 RETURNS TABLE(idx integer, track_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH girdi AS (
    SELECT
      (t->>'idx')::int AS idx,
      trim((t->>'title')::text) AS title,
      NULLIF(trim((t->>'artist')::text), '') AS artist
    FROM jsonb_array_elements(p_tracks) AS t
    WHERE (t->>'title') IS NOT NULL AND trim((t->>'title')::text) <> ''
      -- 2026-09-28: Spotify'ın kendi export'unda tanımlanamayan/silinmiş
      -- parçalar için verdiği placeholder — gerçek bir şarkı değil, hiç
      -- işlenmez (worker o olayı sessizce atlar, pre-0356 davranışı).
      AND trim((t->>'title')::text) <> 'Unknown Track'
  ),
  eslesen AS (
    SELECT g.idx, tr.id AS track_id
    FROM girdi g
    CROSS JOIN LATERAL (
      SELECT x.id
      FROM public.tracks x
      WHERE lower(x.title) = lower(g.title)
        AND (g.artist IS NULL OR lower(x.artists[1]) = lower(g.artist))
      ORDER BY (x.spotify_id IS NOT NULL) DESC, x.created_at ASC
      LIMIT 1
    ) tr
  ),
  eslesmeyen AS (
    SELECT g.idx, g.title, g.artist
    FROM girdi g
    WHERE NOT EXISTS (SELECT 1 FROM eslesen e WHERE e.idx = g.idx)
  ),
  benzersiz_yeni AS (
    SELECT DISTINCT title, artist FROM eslesmeyen
  ),
  eklenen AS (
    INSERT INTO public.tracks (spotify_id, title, artists)
    SELECT NULL, b.title, ARRAY[COALESCE(b.artist, 'Unknown')]
    FROM benzersiz_yeni b
    RETURNING id, title, artists[1] AS artist
  )
  SELECT em.idx, ek.id
  FROM eslesmeyen em
  JOIN eklenen ek
    ON ek.title = em.title
   AND (ek.artist = em.artist OR (ek.artist = 'Unknown' AND em.artist IS NULL))
  UNION ALL
  SELECT e.idx, e.track_id FROM eslesen e;
END;
$function$;

-- ── Recap dondurulmuş kartlar ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.recap_peak_day(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(day date, total_ms bigint, play_count bigint, track_id uuid, title text, artist text, image_url text, plays bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  haric as (
    select id from tracks where spotify_id is null and title = 'Unknown Track'
  ),
  kapsam as (
    select pe.played_at::date as gun, pe.track_id, pe.ms_played
    from play_events pe, guard
    where pe.user_id = p_user_id
      and pe.played_at >= coalesce(p_from, '-infinity'::timestamptz)
      and pe.played_at <  coalesce(p_to,   'infinity'::timestamptz)
      and pe.track_id not in (select id from haric)
  ),
  zirve as (
    select gun, sum(coalesce(ms_played, 0))::bigint as toplam_ms, count(*)::bigint as calma
    from kapsam group by gun
    order by toplam_ms desc, calma desc limit 1
  ),
  o_gunun_sarkilari as (
    select k.track_id, count(*)::bigint as calma
    from kapsam k join zirve z on z.gun = k.gun
    group by k.track_id order by calma desc limit 3
  )
  select z.gun, z.toplam_ms, z.calma, t.id, t.title, t.artists[1], t.image_url, s.calma
  from zirve z
    left join o_gunun_sarkilari s on true
    left join tracks t on t.id = s.track_id
  order by s.calma desc nulls last;
$function$;

CREATE OR REPLACE FUNCTION public.recap_obsession(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS TABLE(title text, artist text, plays bigint, hours numeric, share_pct numeric, first_played timestamp with time zone, last_played timestamp with time zone, span_days integer, peak_window_plays bigint, peak_window_start date)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  min_plays constant int := 30;
  min_window constant int := 15;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with p as (
    select t.title, coalesce(t.artists[1], '') as artist, pe.ms_played, pe.played_at
    from public.play_events pe join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id and pe.played_at >= p_from and pe.played_at < p_to
      and not (t.spotify_id is null and t.title = 'Unknown Track')
  ),
  toplam as (select count(*)::numeric as n from p),
  adaylar as (
    select p.title, p.artist, count(*)::bigint as n,
           round(sum(p.ms_played) / 3600000.0, 1) as saat,
           min(p.played_at) as ilk, max(p.played_at) as son
    from p group by p.title, p.artist
    having count(*) >= min_plays
    order by count(*) desc limit 10
  ),
  pencereli as (
    select a.title, a.artist, a.n, a.saat, a.ilk, a.son,
           w.pencere_n, w.pencere_bas
    from adaylar a
    cross join lateral (
      select count(*)::bigint as pencere_n, x.gun as pencere_bas
      from (select distinct p3.played_at::date as gun from p p3
            where p3.title = a.title and p3.artist = a.artist) x
      join p p2 on p2.title = a.title and p2.artist = a.artist
                and p2.played_at >= x.gun::timestamptz
                and p2.played_at <  (x.gun + 30)::timestamptz
      group by x.gun
      order by count(*) desc
      limit 1
    ) w
  )
  select pz.title, pz.artist, pz.n, pz.saat,
    round(100.0 * pz.n / nullif((select n from toplam), 0), 2),
    pz.ilk, pz.son,
    (extract(epoch from (pz.son - pz.ilk)) / 86400)::int,
    pz.pencere_n, pz.pencere_bas
  from pencereli pz
  where pz.pencere_n >= min_window
  order by pz.pencere_n desc
  limit 1;
end;
$function$;

CREATE OR REPLACE FUNCTION public.recap_number_one(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS TABLE(artist_name text, artist_hours numeric, artist_plays bigint, track_title text, track_artist text, track_hours numeric, track_plays bigint, artist_image_url text, track_image_url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH p AS (
    SELECT t.id, COALESCE(t.artists[1], '') AS artist, t.title, t.image_url, pe.ms_played
    FROM public.play_events pe
    JOIN public.tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= p_from AND pe.played_at < p_to
      AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
  ),
  top_artist AS (
    SELECT artist,
           round(sum(ms_played) / 3600000.0, 1) AS saat,
           count(*)::bigint AS calma
    FROM p WHERE artist <> ''
    GROUP BY artist
    ORDER BY sum(ms_played) DESC
    LIMIT 1
  ),
  top_artist_img AS (
    SELECT a.image_url
    FROM top_artist ta
    LEFT JOIN public.artists a ON a.name ILIKE ta.artist AND a.image_url IS NOT NULL
    LIMIT 1
  ),
  top_track AS (
    SELECT title, artist,
           max(image_url) AS img_url,
           round(sum(ms_played) / 3600000.0, 1) AS saat,
           count(*)::bigint AS calma
    FROM p
    GROUP BY title, artist
    ORDER BY sum(ms_played) DESC
    LIMIT 1
  )
  SELECT
    (SELECT artist FROM top_artist),
    (SELECT saat FROM top_artist),
    (SELECT calma FROM top_artist),
    (SELECT title FROM top_track),
    (SELECT artist FROM top_track),
    (SELECT saat FROM top_track),
    (SELECT calma FROM top_track),
    (SELECT COALESCE(
      (SELECT image_url FROM top_artist_img),
      (SELECT img_url FROM top_track WHERE artist = (SELECT artist FROM top_artist))
    )),
    (SELECT img_url FROM top_track);
END;
$function$;

-- ── Geçmiş sayfası ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.history_top_tracks(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 50, p_sort text DEFAULT 'time'::text, p_offset integer DEFAULT 0)
 RETURNS TABLE(track_id uuid, title text, artist_name text, album text, image_url text, play_count bigint, total_ms bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND NOT public.demo_mi(p_user_id) AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      pe.track_id               AS tid,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
      AND pe.track_id NOT IN (SELECT tracks.id FROM tracks WHERE tracks.spotify_id IS NULL AND tracks.title = 'Unknown Track')
    GROUP BY pe.track_id
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      pe.track_id
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT
    a.tid, t.title, t.artists[1], t.album, t.image_url, a.pc, a.tms
  FROM agg a
  JOIN tracks t ON t.id = a.tid
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.tid;
END;
$function$;

CREATE OR REPLACE FUNCTION public.history_top_artists(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 50, p_sort text DEFAULT 'time'::text, p_offset integer DEFAULT 0)
 RETURNS TABLE(artist_name text, image_url text, play_count bigint, total_ms bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND NOT public.demo_mi(p_user_id) AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      t.artists[1]              AS an,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.artists[1] IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
      AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
    GROUP BY t.artists[1]
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      t.artists[1]
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT
    a.an,
    (
      SELECT ar.image_url
      FROM artists ar
      WHERE ar.name = a.an
      ORDER BY ar.image_url NULLS LAST
      LIMIT 1
    ) AS image_url,
    a.pc, a.tms
  FROM agg a
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.an;
END;
$function$;

CREATE OR REPLACE FUNCTION public.history_top_albums(p_user_id uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 50, p_sort text DEFAULT 'time'::text, p_offset integer DEFAULT 0)
 RETURNS TABLE(album text, artist_name text, image_url text, play_count bigint, total_ms bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND NOT public.demo_mi(p_user_id) AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      t.album                   AS al,
      MIN(t.artists[1])         AS an,
      MIN(t.image_url)          AS img,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.album IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
      AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
    GROUP BY t.album
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      t.album
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT a.al, a.an, a.img, a.pc, a.tms
  FROM agg a
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.al;
END;
$function$;

-- ── Journey ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_journey_first_played(p_user_id uuid)
 RETURNS TABLE(track_id uuid, title text, artist text, image_url text, played_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select t.id, t.title, t.artists[1] as artist, t.image_url, pe.played_at
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
    and not (t.spotify_id is null and t.title = 'Unknown Track')
  order by pe.played_at asc
  limit 1;
$function$;

CREATE OR REPLACE FUNCTION public.get_journey_last_played(p_user_id uuid)
 RETURNS TABLE(track_id uuid, title text, artist text, image_url text, played_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select t.id, t.title, t.artists[1] as artist, t.image_url, pe.played_at
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
    and not (t.spotify_id is null and t.title = 'Unknown Track')
  order by pe.played_at desc
  limit 1;
$function$;

CREATE OR REPLACE FUNCTION public.get_journey_mining_events(p_user_id uuid, p_year integer)
 RETURNS TABLE(track_id uuid, played_at timestamp with time zone, ms_played integer, reason_start text, reason_end text, shuffle boolean, skipped boolean, release_year integer, duration_ms integer, title text, artist text, image_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH guard AS (
    SELECT 1 WHERE p_user_id = auth.uid() OR auth.role() = 'service_role'
  )
  SELECT
    pe.track_id,
    pe.played_at,
    pe.ms_played,
    pe.reason_start,
    pe.reason_end,
    pe.shuffle,
    pe.skipped,
    t.release_year,
    t.duration_ms,
    t.title,
    coalesce(t.artists[1], 'Bilinmeyen sanatçı') AS artist,
    t.image_url
  FROM public.play_events pe
  JOIN public.tracks t ON t.id = pe.track_id
  JOIN guard ON true
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= make_date(p_year, 1, 1)
    AND pe.played_at <  make_date(p_year + 1, 1, 1)
    AND NOT (t.spotify_id IS NULL AND t.title = 'Unknown Track')
  ORDER BY pe.played_at ASC;
$function$;

CREATE OR REPLACE FUNCTION public.get_journey_pillar_candidates(p_user_id uuid)
 RETURNS TABLE(track_id uuid, title text, artist text, image_url text, total_plays bigint, active_months bigint, skip_rate numeric, first_played_at timestamp with time zone, last_played_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH guard AS (
    SELECT 1 WHERE p_user_id = auth.uid() OR auth.role() = 'service_role'
  ),
  track_months AS (
    SELECT
      pe.track_id,
      date_trunc('month', pe.played_at) AS m,
      count(*) AS month_plays,
      count(*) FILTER (WHERE pe.skipped = true OR pe.reason_end = 'fwdbtn') AS month_skips,
      min(pe.played_at) AS min_p,
      max(pe.played_at) AS max_p
    FROM public.play_events pe
    JOIN guard ON true
    WHERE pe.user_id = p_user_id
      AND pe.track_id NOT IN (SELECT id FROM public.tracks WHERE spotify_id IS NULL AND title = 'Unknown Track')
    GROUP BY pe.track_id, date_trunc('month', pe.played_at)
  )
  SELECT
    tm.track_id,
    t.title,
    coalesce(t.artists[1], 'Bilinmeyen sanatçı') AS artist,
    t.image_url,
    sum(tm.month_plays)::bigint AS total_plays,
    count(DISTINCT tm.m)::bigint AS active_months,
    round((sum(tm.month_skips)::numeric / nullif(sum(tm.month_plays), 0)), 4) AS skip_rate,
    min(tm.min_p) AS first_played_at,
    max(tm.max_p) AS last_played_at
  FROM track_months tm
  JOIN public.tracks t ON t.id = tm.track_id
  GROUP BY tm.track_id, t.title, t.artists, t.image_url
  HAVING count(DISTINCT tm.m) >= 12 AND sum(tm.month_plays) >= 30
  ORDER BY active_months DESC, total_plays DESC
  LIMIT 50;
$function$;

CREATE OR REPLACE FUNCTION public.journey_car_top_tracks(p_user_id uuid, p_limit integer DEFAULT 2)
 RETURNS TABLE(track_id uuid, title text, artist_name text, image_url text, plays bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_user_id IS DISTINCT FROM auth.uid() AND NOT public.demo_mi(p_user_id) AND auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with car_plays as (
    select pe.track_id
    from public.play_events pe
    join public.car_sessions cs on cs.user_id = p_user_id
    where pe.user_id = p_user_id
      and pe.played_at >= cs.connected_at
      and pe.played_at <= coalesce(cs.disconnected_at, cs.connected_at + (coalesce(cs.duration_seconds, 3600) || ' seconds')::interval)
      and pe.track_id not in (select tracks.id from public.tracks where tracks.spotify_id is null and tracks.title = 'Unknown Track')
  ),
  counted as (
    select cp.track_id, count(*) as n
    from car_plays cp
    group by cp.track_id
  )
  select c.track_id, t.title, coalesce(t.artists[1], '') as artist_name, t.image_url, c.n
  from counted c
  join public.tracks t on t.id = c.track_id
  order by c.n desc
  limit p_limit;
end;
$function$;

CREATE OR REPLACE FUNCTION public.journey_year_facts(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      AND e.track_id NOT IN (SELECT id FROM public.tracks WHERE spotify_id IS NULL AND title = 'Unknown Track')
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
$function$;

CREATE OR REPLACE FUNCTION public.get_journey_years(p_user_id uuid)
 RETURNS TABLE(year integer, play_count bigint, total_minutes integer, track_count bigint, artist_count bigint, new_artist_count bigint, discovery_rate numeric, loyalty numeric, dominant_genre text, genre_label text, genre_variety integer, dominant_share numeric, genre_breakdown jsonb, is_breakpoint boolean, top_track_title text, top_track_artist text, top_track_plays bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  ev as (
    select pe.played_at, pe.track_id, pe.ms_played, t.title, t.artists, t.genres,
           date_part('year', pe.played_at)::int as yr
    from public.play_events pe
      join public.tracks t on t.id = pe.track_id, guard
    where pe.user_id = p_user_id
      and not (t.spotify_id is null and t.title = 'Unknown Track')
  ),
  artist_first as (
    select artists[1] as artist, min(yr) as first_year
    from ev where array_length(artists, 1) > 0 group by 1
  ),
  base as (
    select yr,
      count(*) as play_count,
      round(sum(ms_played) / 60000.0)::int as total_minutes,
      count(distinct track_id) as track_count,
      count(distinct artists[1]) filter (where array_length(artists,1) > 0) as artist_count,
      count(distinct date_trunc('month', played_at)) as months
    from ev group by yr
  ),
  new_artists as (
    select e.yr, count(distinct e.artists[1]) as new_artist_count
    from ev e join artist_first af
      on af.artist = e.artists[1] and af.first_year = e.yr
    group by e.yr
  ),
  genre_counts as (
    select e.yr, g.genre, count(*) as n
    from ev e cross join lateral unnest(e.genres) as g(genre)
    where e.genres is not null
    group by 1, 2
  ),
  genre_totals as (
    select yr, sum(n) as total, count(*) as variety from genre_counts group by yr
  ),
  dominant as (
    select distinct on (gc.yr) gc.yr, gc.genre, gc.n
    from genre_counts gc order by gc.yr, gc.n desc
  ),
  labeled as (
    select gc.yr, public.genre_to_label(gc.genre) as label, sum(gc.n) as n
    from genre_counts gc
    where public.genre_to_label(gc.genre) <> ''
    group by 1, 2
  ),
  ranked as (
    select yr, label, n,
           row_number() over (partition by yr order by n desc) as rn
    from labeled
  ),
  breakdown as (
    select r.yr,
      jsonb_agg(
        jsonb_build_object('label', r.label,
                           'share', round(r.n::numeric / gt.total, 4))
        order by r.n desc
      ) as bd
    from ranked r
      join genre_totals gt on gt.yr = r.yr
    where r.rn <= 6
    group by r.yr
  ),
  top_track as (
    select distinct on (yr) yr, title, artists[1] as artist, cnt
    from (
      select yr, track_id, title, artists, count(*) as cnt
      from ev group by yr, track_id, title, artists
    ) x
    order by yr, cnt desc
  ),
  joined as (
    select
      b.yr,
      b.play_count,
      b.total_minutes,
      b.track_count,
      b.artist_count,
      coalesce(na.new_artist_count, 0) as new_artist_count,
      case when b.artist_count > 0
           then round(coalesce(na.new_artist_count,0)::numeric / b.artist_count, 4)
           else 0 end as discovery_rate,
      case when b.track_count > 0
           then round(b.play_count::numeric / b.track_count, 2)
           else 0 end as loyalty,
      d.genre as dominant_genre,
      public.genre_to_label(d.genre) as genre_label,
      coalesce(gt.variety, 0)::int as genre_variety,
      case when gt.total > 0 then round(d.n::numeric / gt.total, 4) else 0 end as dominant_share,
      coalesce(bd.bd, '[]'::jsonb) as genre_breakdown,
      tt.title as top_track_title,
      tt.artist as top_track_artist,
      tt.cnt as top_track_plays
    from base b
      left join new_artists na on na.yr = b.yr
      left join dominant d on d.yr = b.yr
      left join genre_totals gt on gt.yr = b.yr
      left join breakdown bd on bd.yr = b.yr
      left join top_track tt on tt.yr = b.yr
    where b.play_count >= 500 and b.months >= 3
  ),
  with_prev as (
    select j.*,
      lag(j.dominant_genre) over (order by j.yr) as prev_genre,
      lag(j.discovery_rate) over (order by j.yr) as prev_discovery,
      lag(j.play_count)     over (order by j.yr) as prev_plays
    from joined j
  )
  select
    yr, play_count, total_minutes, track_count, artist_count, new_artist_count,
    discovery_rate, loyalty, dominant_genre, genre_label,
    genre_variety, dominant_share, genre_breakdown,
    (
      prev_genre is not null
      and dominant_genre is distinct from prev_genre
      and (
        (prev_discovery - discovery_rate) >= 0.15
        or (prev_plays > 0 and abs(play_count - prev_plays)::numeric / prev_plays >= 0.25)
      )
    ) as is_breakpoint,
    top_track_title, top_track_artist, top_track_plays
  from with_prev
  order by yr;
$function$;
