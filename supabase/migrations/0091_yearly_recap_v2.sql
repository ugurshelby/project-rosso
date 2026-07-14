-- ============================================================
-- 0091_yearly_recap_v2.sql
-- Yıllık Recap v2 — v1 kapsamı (Efendim spec'i, 2026-07-14, uygulama 2026-07-15).
-- Otorite: docs/vision/yillik-recap-14-kart-spec.md
--
-- build_recap (aylık+yıllık ortak) DEĞİŞMEZ — aylık deck bozulmasın.
-- Yıllık-özel veriler AYRI bir RPC ile hesaplanıp recaps.payload'a
-- 'year_extras' adında EK bir alan olarak yazılır (yalnız period_type='year'
-- çağrılarında dolu, aylıkta hiç kullanılmaz — şema tekilliği bozulmaz).
--
-- v1 kapsamı (spec §G): Peak Moments (günlük agregasyon), Discovery'nin
-- aylık+tür kırılımı, Music Personality (6 etiket), Signature Moment
-- (öncelik-sıralı aday), Listening Journey'nin aylık dominant-tür dizisi
-- (Yılın Hikâyesi ve Listening Journey kartları TS tarafında bu diziyi
-- kullanır, bkz. src/lib/recap/yearly-narratives.ts).
--
-- v1 DIŞI (v1.1'e ertelendi, spec §G): Seasons of Your Music, Evergreen.
-- ============================================================

-- ─────────────────────────────────────────────────────────────────────────
-- 1) Peak Moments — yılın en yoğun günü (günlük agregasyon, hiç yoktu)
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.get_yearly_peak_day(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  peak_date    date,
  total_minutes int,
  track_count   int,
  artist_count  int
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  daily as (
    select
      (pe.played_at at time zone 'Europe/Istanbul')::date as d,
      round(sum(pe.ms_played) / 60000.0)::int as mins,
      count(distinct pe.track_id) as tracks,
      count(distinct tr.artists[1]) filter (where array_length(tr.artists,1) > 0) as artists
    from public.play_events pe
    join public.tracks tr on tr.id = pe.track_id, guard
    where pe.user_id = p_user_id
      and pe.played_at >= p_period_start::timestamptz
      and pe.played_at <  (p_period_end + 1)::timestamptz
    group by 1
  )
  select d, mins, tracks, artists
  from daily
  order by mins desc
  limit 1;
$$;

comment on function public.get_yearly_peak_day is
  'YILLIK-RECAP-V2 (0091): Peak Moments kartı — yılın en yoğun günü (dakika/şarkı/sanatçı). play_events üzerinde ilk günlük agregasyon RPC''si.';

-- ─────────────────────────────────────────────────────────────────────────
-- 2) Discovery — aylık + tür bazlı kırılım (önceden yalnız yıllık toplam vardı)
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.get_yearly_discovery(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  new_artist_count  int,
  new_track_count   int,
  new_genre_count   int,
  peak_discovery_month int  -- 1-12, en çok yeni sanatçı keşfedilen ay
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  -- Sanatçı/şarkı/türün İLK dinlendiği tarih (tüm geçmiş — "yeni" o yıl için
  -- gerçekten ilk kez duyulmuş mu diye bakılır, yalnız o yılın içi değil).
  artist_first as (
    select tr.artists[1] as artist, min(pe.played_at) as first_played
    from public.play_events pe join public.tracks tr on tr.id = pe.track_id, guard
    where pe.user_id = p_user_id and array_length(tr.artists,1) > 0
    group by 1
  ),
  track_first as (
    select pe.track_id, min(pe.played_at) as first_played
    from public.play_events pe, guard
    where pe.user_id = p_user_id
    group by 1
  ),
  genre_first as (
    select g.genre, min(pe.played_at) as first_played
    from public.play_events pe
      join public.tracks tr on tr.id = pe.track_id
      cross join lateral unnest(tr.genres) as g(genre), guard
    where pe.user_id = p_user_id and tr.genres is not null
    group by 1
  ),
  period_plays as (
    select pe.played_at, pe.track_id, tr.artists, tr.genres
    from public.play_events pe join public.tracks tr on tr.id = pe.track_id, guard
    where pe.user_id = p_user_id
      and pe.played_at >= p_period_start::timestamptz
      and pe.played_at <  (p_period_end + 1)::timestamptz
  ),
  new_artists_in_period as (
    select distinct pp.artists[1] as artist,
      extract(month from af.first_played at time zone 'Europe/Istanbul')::int as month
    from period_plays pp
      join artist_first af on af.artist = pp.artists[1]
    where array_length(pp.artists,1) > 0
      and af.first_played >= p_period_start::timestamptz
      and af.first_played <  (p_period_end + 1)::timestamptz
  ),
  new_tracks_in_period as (
    select distinct pp.track_id
    from period_plays pp
      join track_first tf on tf.track_id = pp.track_id
    where tf.first_played >= p_period_start::timestamptz
      and tf.first_played <  (p_period_end + 1)::timestamptz
  ),
  new_genres_in_period as (
    select distinct g.genre
    from period_plays pp
      cross join lateral unnest(pp.genres) as g(genre)
      join genre_first gf on gf.genre = g.genre
    where pp.genres is not null
      and gf.first_played >= p_period_start::timestamptz
      and gf.first_played <  (p_period_end + 1)::timestamptz
  ),
  month_counts as (
    select month, count(*) as n from new_artists_in_period group by month
  )
  select
    (select count(*) from new_artists_in_period)::int,
    (select count(*) from new_tracks_in_period)::int,
    (select count(*) from new_genres_in_period)::int,
    (select month from month_counts order by n desc limit 1)::int;
$$;

comment on function public.get_yearly_discovery is
  'YILLIK-RECAP-V2 (0091): Discovery kartı — yeni sanatçı/şarkı/tür sayısı + en çok keşif yapılan ay. Önceden get_journey_years yalnız yıllık toplam+sanatçı bazlıydı.';

-- ─────────────────────────────────────────────────────────────────────────
-- 3) Music Personality — 6 ölçülebilir etiket, dönem-bazlı (0090'ın devamı)
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.get_yearly_personality(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  is_night_owl        boolean,
  night_pct           numeric,
  exploration_rate    numeric,
  entropy             numeric,
  mainstream_ness     numeric,
  completion_loyalty  numeric,
  album_focus_rate    numeric  -- ardışık aynı-albüm dinleme oranı (0..1)
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_period_plays  bigint;
  v_period_unique bigint;
  v_night_pct     numeric;
  v_is_night_owl  boolean;
  v_exploration   numeric;
  v_entropy       numeric;
  v_completion    numeric;
  v_mainstream    numeric;
  v_album_focus   numeric;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  select count(*), count(distinct track_id)
  into v_period_plays, v_period_unique
  from public.play_events
  where user_id = p_user_id
    and played_at >= p_period_start::timestamptz
    and played_at < (p_period_end + 1)::timestamptz
    and incognito_mode = false;

  if v_period_plays > 0 then
    v_exploration := round(v_period_unique::numeric / v_period_plays, 4);

    select round(
      count(*) filter (where extract(hour from played_at at time zone 'Europe/Istanbul') between 0 and 5)::numeric
      / v_period_plays, 4)
    into v_night_pct
    from public.play_events
    where user_id = p_user_id
      and played_at >= p_period_start::timestamptz
      and played_at < (p_period_end + 1)::timestamptz
      and incognito_mode = false;
    v_is_night_owl := v_night_pct > 0.15;

    select round(
      count(*) filter (where reason_end = 'trackdone')::numeric / v_period_plays, 4)
    into v_completion
    from public.play_events
    where user_id = p_user_id
      and played_at >= p_period_start::timestamptz
      and played_at < (p_period_end + 1)::timestamptz
      and incognito_mode = false;

    -- Genre entropi (dönemin tür dağılımından, dakika ağırlıklı).
    with genres as (
      select lower(genre) as genre, sum(pe.ms_played) as w
      from public.play_events pe
        join public.tracks tr on tr.id = pe.track_id
        cross join lateral unnest(tr.genres) as genre
      where pe.user_id = p_user_id
        and pe.played_at >= p_period_start::timestamptz
        and pe.played_at < (p_period_end + 1)::timestamptz
        and tr.genres is not null
      group by 1
    ), total as (select sum(w) as sum_w from genres)
    select -sum((g.w::numeric / t.sum_w) * ln(g.w::numeric / t.sum_w))
    into v_entropy
    from genres g, total t
    where g.w > 0 and t.sum_w > 0;

    -- Album focus: ardışık play_events'te (played_at sıralı) bir önceki ile
    -- aynı albümden gelen çalma oranı — "peş peşe aynı albümü dinleme" ölçüsü.
    with ordered as (
      select tr.album,
        lag(tr.album) over (order by pe.played_at) as prev_album
      from public.play_events pe
        join public.tracks tr on tr.id = pe.track_id
      where pe.user_id = p_user_id
        and pe.played_at >= p_period_start::timestamptz
        and pe.played_at < (p_period_end + 1)::timestamptz
        and tr.album is not null
    )
    select round(
      count(*) filter (where album is not distinct from prev_album)::numeric
      / greatest(count(*), 1), 4)
    into v_album_focus
    from ordered;
  end if;

  select mainstream_ness into v_mainstream
  from public.user_taste_profile
  where user_id = p_user_id;

  return query select v_is_night_owl, v_night_pct, v_exploration, v_entropy,
    v_mainstream, v_completion, v_album_focus;
end;
$$;

comment on function public.get_yearly_personality is
  'YILLIK-RECAP-V2 (0091): Music Personality kartı için 6 ölçülebilir sinyal (Night Owl/Explorer/Repeat Listener/Genre Hopper/Mainstream-Offbeat/Album Explorer). Dance Lover ve Nostalgic KASITLI OLARAK YOK — audio-feature gerektirir, Rosso''da hiç veri kaynağı yok (uydurma olmasın diye Efendim kararıyla listeden çıkarıldı).';

-- ─────────────────────────────────────────────────────────────────────────
-- 4) Signature Moment adayları — öncelik sıralı, TS tarafında ilk-eşik-geçen seçilir
--    (Efendim kararı: z-score/normalize YOK, basit öncelik sırası + eşik.)
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.get_yearly_signature_candidates(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  longest_streak_days        int,
  peak_day_minutes           int,
  peak_month_new_artists     int,
  most_repeated_track_plays  int,
  most_repeated_track_title  text,
  most_repeated_track_artist text,
  peak_hour_minutes          int,
  peak_hour                  int,
  max_genre_variety_day      int
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_streak int;
  v_peak_day_mins int;
  v_peak_month_artists int;
  v_top_track_plays int;
  v_top_track_title text;
  v_top_track_artist text;
  v_peak_hour_mins int;
  v_peak_hour int;
  v_max_genre_variety int;
  v_start_ts timestamptz := p_period_start::timestamptz;
  v_end_ts timestamptz := (p_period_end + 1)::timestamptz;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  -- 1) En uzun ardışık gün serisi (gaps-and-islands tekniği).
  with days as (
    select distinct (played_at at time zone 'Europe/Istanbul')::date as d
    from public.play_events
    where user_id = p_user_id and played_at >= v_start_ts and played_at < v_end_ts
  ), islands as (
    select d, d - (row_number() over (order by d))::int as grp from days
  )
  select coalesce(max(cnt), 0) into v_streak
  from (select count(*) as cnt from islands group by grp) x;

  -- 2) En yoğun gün (dakika).
  select coalesce(total_minutes, 0) into v_peak_day_mins
  from public.get_yearly_peak_day(p_user_id, p_period_start, p_period_end);

  -- 3) En büyük keşif — tek ayda en çok yeni sanatçı.
  with artist_first as (
    select tr.artists[1] as artist, min(pe.played_at) as first_played
    from public.play_events pe join public.tracks tr on tr.id = pe.track_id
    where pe.user_id = p_user_id and array_length(tr.artists,1) > 0
    group by 1
  ), monthly_new as (
    select date_trunc('month', af.first_played)::date as m, count(*) as n
    from artist_first af
    where af.first_played >= v_start_ts and af.first_played < v_end_ts
    group by 1
  )
  select coalesce(max(n), 0) into v_peak_month_artists from monthly_new;

  -- 4) En çok tekrarlanan şarkı.
  select count(*), tr.title, tr.artists[1]
  into v_top_track_plays, v_top_track_title, v_top_track_artist
  from public.play_events pe join public.tracks tr on tr.id = pe.track_id
  where pe.user_id = p_user_id and pe.played_at >= v_start_ts and pe.played_at < v_end_ts
  group by pe.track_id, tr.title, tr.artists
  order by count(*) desc
  limit 1;

  -- 5) En yüksek tek-saatlik dinleme (hangi saat en çok dakika biriktirdi).
  select mins, hr into v_peak_hour_mins, v_peak_hour
  from (
    select
      extract(hour from played_at at time zone 'Europe/Istanbul')::int as hr,
      round(sum(ms_played) / 60000.0)::int as mins
    from public.play_events
    where user_id = p_user_id and played_at >= v_start_ts and played_at < v_end_ts
    group by 1
    order by mins desc
    limit 1
  ) x;

  -- 6) Tek günde en fazla tür çeşitliliği.
  with daily_genres as (
    select (pe.played_at at time zone 'Europe/Istanbul')::date as d,
      count(distinct lower(g.genre)) as variety
    from public.play_events pe
      join public.tracks tr on tr.id = pe.track_id
      cross join lateral unnest(tr.genres) as g(genre)
    where pe.user_id = p_user_id and pe.played_at >= v_start_ts and pe.played_at < v_end_ts
      and tr.genres is not null
    group by 1
  )
  select coalesce(max(variety), 0) into v_max_genre_variety from daily_genres;

  return query select
    v_streak, v_peak_day_mins, v_peak_month_artists,
    v_top_track_plays, v_top_track_title, v_top_track_artist,
    v_peak_hour_mins, v_peak_hour, v_max_genre_variety;
end;
$$;

comment on function public.get_yearly_signature_candidates is
  'YILLIK-RECAP-V2 (0091): Signature Moment kartı için 6 aday metrik (streak/peak-day/keşif/tekrar/saat/tür-çeşitliliği). Seçim TS tarafında öncelik sıralı ilk-eşik-geçen mantığıyla yapılır (bkz. src/lib/recap/yearly-narratives.ts).';

-- ─────────────────────────────────────────────────────────────────────────
-- 5) Aylık dominant tür dizisi — Listening Journey (yatay timeline) +
--    Yılın Hikâyesi (yıl başı/sonu tür değişimi) ortak girdisi.
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.get_yearly_monthly_genres(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  month           int,   -- 1-12
  dominant_genre  text,
  play_minutes    int
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  monthly_genre_weight as (
    select
      extract(month from pe.played_at at time zone 'Europe/Istanbul')::int as m,
      lower(g.genre) as genre,
      sum(pe.ms_played) as w
    from public.play_events pe
      join public.tracks tr on tr.id = pe.track_id
      cross join lateral unnest(tr.genres) as g(genre), guard
    where pe.user_id = p_user_id
      and pe.played_at >= p_period_start::timestamptz
      and pe.played_at <  (p_period_end + 1)::timestamptz
      and tr.genres is not null
    group by 1, 2
  ),
  ranked as (
    select m, genre, w,
      row_number() over (partition by m order by w desc) as rnk
    from monthly_genre_weight
  )
  select m, genre, round(w / 60000.0)::int
  from ranked
  where rnk = 1
  order by m;
$$;

comment on function public.get_yearly_monthly_genres is
  'YILLIK-RECAP-V2 (0091): Listening Journey (yatay timeline) + Yılın Hikâyesi kartlarının ortak girdisi — her ayın dominant türü + dakika ağırlığı.';

-- ─────────────────────────────────────────────────────────────────────────
-- 6) build_yearly_recap_extras — hepsini birleştirip recaps.payload'a
--    'year_extras' alanı olarak yazar. build_recap'in KENDİSİNE dokunmaz —
--    bu RPC, build_recap'ten SONRA, aynı recap satırını UPDATE eder.
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.build_yearly_recap_extras(
  p_user_id      uuid,
  p_period_start date,
  p_period_end   date,
  p_period_label text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_peak_day     jsonb;
  v_discovery    jsonb;
  v_personality  jsonb;
  v_signature    jsonb;
  v_monthly_genres jsonb;
  v_extras       jsonb;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  select to_jsonb(x) into v_peak_day
  from public.get_yearly_peak_day(p_user_id, p_period_start, p_period_end) x;

  select to_jsonb(x) into v_discovery
  from public.get_yearly_discovery(p_user_id, p_period_start, p_period_end) x;

  select to_jsonb(x) into v_personality
  from public.get_yearly_personality(p_user_id, p_period_start, p_period_end) x;

  select to_jsonb(x) into v_signature
  from public.get_yearly_signature_candidates(p_user_id, p_period_start, p_period_end) x;

  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_monthly_genres
  from public.get_yearly_monthly_genres(p_user_id, p_period_start, p_period_end) x;

  v_extras := jsonb_build_object(
    'peak_day', coalesce(v_peak_day, 'null'::jsonb),
    'discovery', coalesce(v_discovery, 'null'::jsonb),
    'personality', coalesce(v_personality, 'null'::jsonb),
    'signature_candidates', coalesce(v_signature, 'null'::jsonb),
    'monthly_genres', v_monthly_genres,
    'schema_version', 1
  );

  update public.recaps
  set payload = payload || jsonb_build_object('year_extras', v_extras)
  where user_id = p_user_id
    and period_type = 'year'
    and period_label = p_period_label;

  return v_extras;
end;
$$;

comment on function public.build_yearly_recap_extras is
  'YILLIK-RECAP-V2 (0091): v1 kapsamındaki yıllık-özel verileri (peak day, discovery, personality, signature adayları, aylık tür dizisi) hesaplayıp recaps.payload.year_extras alanına yazar. build_recap''ten SONRA çağrılır, aynı satırı UPDATE eder — aylık recap şeması hiç etkilenmez.';

revoke execute on function public.get_yearly_peak_day(uuid, date, date) from public, anon;
revoke execute on function public.get_yearly_discovery(uuid, date, date) from public, anon;
revoke execute on function public.get_yearly_personality(uuid, date, date) from public, anon;
revoke execute on function public.get_yearly_signature_candidates(uuid, date, date) from public, anon;
revoke execute on function public.get_yearly_monthly_genres(uuid, date, date) from public, anon;
revoke execute on function public.build_yearly_recap_extras(uuid, date, date, text) from public, anon;

grant execute on function public.get_yearly_peak_day(uuid, date, date) to authenticated, service_role;
grant execute on function public.get_yearly_discovery(uuid, date, date) to authenticated, service_role;
grant execute on function public.get_yearly_personality(uuid, date, date) to authenticated, service_role;
grant execute on function public.get_yearly_signature_candidates(uuid, date, date) to authenticated, service_role;
grant execute on function public.get_yearly_monthly_genres(uuid, date, date) to authenticated, service_role;
grant execute on function public.build_yearly_recap_extras(uuid, date, date, text) to authenticated, service_role;
