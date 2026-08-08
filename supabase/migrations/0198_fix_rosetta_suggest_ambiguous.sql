-- ============================================================================
-- 0198 — fix: rosetta_suggest "track_id is ambiguous" (42702)
-- ============================================================================
-- 0197'de uygulanan `rosetta_suggest` canlı sınamada patladı:
--
--   ERROR 42702: column reference "track_id" is ambiguous
--   DETAIL: It could refer to either a PL/pgSQL variable or a table column.
--
-- SEBEP: Fonksiyon `returns table (track_id uuid, ...)` tanımlıyor. PL/pgSQL
-- bu çıktı kolonlarını DEĞİŞKEN gibi görüyor; gövdedeki `pe.track_id` ve
-- `select track_id from mevcut` ifadeleri onunla çakışıyor.
--
-- ÇÖZÜM: CTE kolonları `tid` olarak yeniden adlandırıldı; `not in (...)`
-- yerine `not exists` kullanıldı (hem çakışmayı bitirir hem NULL-güvenli).
--
-- ⚠ CLAUDE.md §4.4 — 0197 uygulanmış durumda; DÜZENLENMEZ, forward-fix yazılır.
-- GERİ ALINABİLİR: yalnız CREATE OR REPLACE FUNCTION. İmza aynı, tablo/veri
-- değişmiyor.
-- ============================================================================

create or replace function public.rosetta_suggest(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 25
)
returns table (
  track_id    uuid,
  title       text,
  artist_name text,
  play_count  bigint,
  score       numeric,
  verdict     text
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

  -- ⚠ CTE kolonlari `tid`: returns-table'in `track_id` kolonu PL/pgSQL
  -- degiskeni gibi davraniyor ve `pe.track_id` ile cakisiyordu (42702).
  return query
  with mevcut as (
    select pt.track_id tid from public.playlist_tracks pt where pt.playlist_id = p_playlist_id
  ),
  -- Aday havuzu: en cok dinlenen, listede olmayan sarkilar.
  -- ⚠ 'unknown' reason_start ELENIR (0197 sozlesmesi) ve 30 sn alti dinleme
  -- sayilmaz - gercek dinleme olmayan kayit aday olmamali.
  aday as (
    select pe.track_id tid, count(*) n
    from public.play_events pe
    where pe.user_id = p_user_id
      and coalesce(pe.reason_start,'') <> 'unknown'
      and pe.ms_played >= 30000
      and not exists (select 1 from mevcut m where m.tid = pe.track_id)
    group by pe.track_id
    having count(*) >= 3
    order by count(*) desc
    limit 400            -- bekci pahali; havuzu once daralt
  )
  select a.tid, t.title, t.artists[1], a.n,
         (g.res->>'score')::numeric,
         g.res->>'verdict'
  from aday a
  join public.tracks t on t.id = a.tid
  cross join lateral (select public.rosetta_gate(p_user_id, p_playlist_id, a.tid) res) g
  where g.res->>'verdict' in ('accepted','weak')
  order by (g.res->>'score')::numeric desc nulls last, a.n desc
  limit p_limit;
end;
$function$;

comment on function public.rosetta_suggest(uuid, uuid, integer) is
  'Rosetta GENISLETME (0197, fix 0198): kullanicinin dinledigi ama listede olmayan sarkilardan bekciden gecenler. Dis kaynak YOK. unknown/30sn-alti elenir. Havuz 400 ile sinirli.';

grant execute on function public.rosetta_suggest(uuid, uuid, integer) to authenticated, service_role;
