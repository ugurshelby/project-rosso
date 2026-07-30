-- İlk dinleme kartı — doğru kapak (en çok dinlenen değil, kronolojik ilk şarkı).
-- get_journey_last_played (0125) ile aynı desen; sıralama ASC.

drop function if exists public.get_journey_first_played(uuid);

create function public.get_journey_first_played(p_user_id uuid)
returns table (track_id uuid, title text, artist text, image_url text, played_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select t.id, t.title, t.artists[1] as artist, t.image_url, pe.played_at
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  order by pe.played_at asc
  limit 1;
$$;

comment on function public.get_journey_first_played is
  'Journey "İlk dinleme" kartı: kronolojik ilk şarkı + image_url (lazy kapak isteği yok).';

grant execute on function public.get_journey_first_played(uuid) to authenticated, service_role;
