-- ============================================================================
-- 0202 — Rosetta: sanatçı + playlist etiketleme adayları
-- ============================================================================
-- Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md §6.1
--
-- 0201 yalnız ŞARKI adaylarını veriyordu; şema (0196) üç hedef tipi destekliyor
-- (track/artist/playlist) ama sanatçı ve playlist için aday listesi yoktu —
-- kullanıcı onları etiketleyemiyordu.
--
-- ⚠ Aynı gürültü filtresi: `unknown` reason_start ve 30 sn altı dinlemeler
-- elenir. Sanatçı sıralaması bu filtre olmadan takılı cihaz kaydından
-- etkilenir (0201 gerekçesi burada da geçerli).
--
-- GERİ ALINABİLİR: yalnız CREATE FUNCTION. Veri okunur, yazılmaz.
-- ============================================================================

-- ── Sanatçı adayları ───────────────────────────────────────────────────────
create or replace function public.rosetta_artist_candidates(
  p_user_id uuid,
  p_limit   integer default 30
)
returns table (
  artist_id   uuid,
  artist_name text,
  image_url   text,
  play_count  bigint,
  track_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with etiketli as (
    select a.target_id tid
    from public.rosetta_annotation a
    where a.user_id = p_user_id and a.target_type = 'artist'
  ),
  dinleme as (
    select t.artists[1] nm, count(*) n, count(distinct pe.track_id) tn
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and coalesce(pe.reason_start,'') <> 'unknown'
      and pe.ms_played >= 30000
      and t.artists is not null
      and array_length(t.artists, 1) > 0
    group by t.artists[1]
    having count(*) >= 20
  )
  select ar.id, d.nm, ar.image_url, d.n, d.tn
  from dinleme d
  join public.artists ar on lower(ar.name) = lower(d.nm)
  where not exists (select 1 from etiketli e where e.tid = ar.id)
  order by d.n desc
  limit p_limit;
end;
$function$;

comment on function public.rosetta_artist_candidates(uuid, integer) is
  'Rosetta sanatci etiketleme adaylari (0202): en cok dinlenen ama etiketlenmemis sanatcilar. unknown/30sn-alti kayitlar ELENIR.';

-- ── Playlist adayları ──────────────────────────────────────────────────────
-- ⚠ Rosso'nun urettigi donemsel arsivler (description = 'Rosso · kişisel arşiv')
-- HARIC: onlar kullanicinin kurdugu listeler degil, bizim uretimimiz. Kullaniciya
-- kendi kurmadigi listeye anlam yukletmek yanlis olur.
create or replace function public.rosetta_playlist_candidates(
  p_user_id uuid,
  p_limit   integer default 60
)
returns table (
  playlist_id uuid,
  name        text,
  image_url   text,
  track_count integer,
  has_annotation boolean
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select p.id, p.name, coalesce(p.image_url, p.cover_url), p.track_count,
         exists (select 1 from public.rosetta_annotation a
                  where a.user_id = p_user_id
                    and a.target_type = 'playlist'
                    and a.target_id = p.id)
  from public.playlists p
  where p.user_id = p_user_id
    and (p.description is null or p.description <> 'Rosso · kişisel arşiv')
  order by p.track_count desc nulls last
  limit p_limit;
end;
$function$;

comment on function public.rosetta_playlist_candidates(uuid, integer) is
  'Rosetta playlist etiketleme adaylari (0202). Rosso uretimi donemsel arsivler HARIC - kullanici kendi kurmadigi listeye anlam yuklemez.';

grant execute on function public.rosetta_artist_candidates(uuid, integer)   to authenticated, service_role;
grant execute on function public.rosetta_playlist_candidates(uuid, integer) to authenticated, service_role;
