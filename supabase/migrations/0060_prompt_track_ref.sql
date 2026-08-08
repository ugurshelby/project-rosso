-- 0060: Profil prompt'larına şarkı referansı + kullanıcının kendi kataloğunda arama.
--
-- "Utanarak sevdiğim şarkı…" gibi sorular serbest metin yerine kullanıcının
-- dinleme geçmişinden seçilen bir şarkı olmalı. answer metni gösterim için
-- korunur (geri uyum); track_id varsa kapak görseli gösterilir.

alter table public.profile_prompts
  add column if not exists track_id uuid references public.tracks(id) on delete set null;

-- ── Kullanıcının kendi kataloğunda şarkı arama ──────────────────────────────
-- Yalnız kendi verisi: IDOR koruması (service_role hariç auth.uid() zorunlu).
create or replace function public.search_my_tracks(
  p_user_id uuid,
  p_query   text,
  p_limit   int default 20
)
returns table (
  track_id    uuid,
  track_title text,
  artist_name text,
  play_count  bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  q text := btrim(coalesce(p_query, ''));
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;
  if length(q) < 2 then
    return;
  end if;

  return query
  select t.id,
         t.title,
         coalesce(t.artists[1], '') as artist_name,
         count(*)::bigint as play_count
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (
      t.title ilike '%' || q || '%'
      or exists (select 1 from unnest(t.artists) a where a ilike '%' || q || '%')
    )
  group by t.id, t.title, t.artists
  order by count(*) desc, t.title asc
  limit greatest(1, least(coalesce(p_limit, 20), 50));
end;
$$;

revoke all on function public.search_my_tracks(uuid, text, int) from public;
grant execute on function public.search_my_tracks(uuid, text, int) to authenticated, service_role;
