-- ============================================================
-- 0092_yearly_personality_fix.sql
-- Kritik bug (0091'in canlı testinde bulundu, aynı oturum):
-- get_yearly_personality içinde `select mainstream_ness into v_mainstream
-- from public.user_taste_profile` — sütun adı ile OUT parametresi
-- `mainstream_ness` aynı isimde, PL/pgSQL "ambiguous column" hatası verip
-- fonksiyonu tamamen ÇÖKERTİYORDU. Canlı çağrıda hemen ortaya çıktı.
-- Çözüm: tabloya takma ad + tam nitelikli sütun referansı.
-- ============================================================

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
  album_focus_rate    numeric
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

  -- FIX (0092): takma ad + tam nitelikli sütun — OUT parametresiyle isim
  -- çakışmasını önler (önceki sürüm "ambiguous column" hatasıyla çöküyordu).
  select utp.mainstream_ness into v_mainstream
  from public.user_taste_profile utp
  where utp.user_id = p_user_id;

  return query select v_is_night_owl, v_night_pct, v_exploration, v_entropy,
    v_mainstream, v_completion, v_album_focus;
end;
$$;

comment on function public.get_yearly_personality is
  'YILLIK-RECAP-V2 (0092 fix): Music Personality kartı için sinyaller. Album Explorer/Mainstream-Offbeat verisi hesaplanır ama v1 UI''da KULLANILMIYOR — tracks.album %100 boş, mainstream_ness NULL (canlı testte bulundu); veri gelince aktif edilecek. v1''de yalnız Night Owl/Explorer/Repeat Listener/Genre Hopper gösterilir.';
