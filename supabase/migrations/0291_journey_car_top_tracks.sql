-- ============================================================================
-- journey_car_top_tracks RPC
-- ============================================================================

create or replace function public.journey_car_top_tracks(
  p_user_id uuid,
  p_limit int default 2
)
returns table(
  track_id uuid,
  title text,
  artist_name text,
  image_url text,
  plays bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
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
$$;

comment on function public.journey_car_top_tracks(uuid, int) is
  'Returns the top tracks played by a user specifically during their car sessions. Uses a time-window overlap join.';

grant execute on function public.journey_car_top_tracks(uuid, int) to authenticated, service_role;
