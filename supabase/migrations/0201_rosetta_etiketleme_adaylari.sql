-- ============================================================================
-- 0201 — Rosetta: etiketleme akışı aday şarkıları
-- ============================================================================
-- Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md §6.1 (Etiketleme sekmesi)
--
-- ── NE ─────────────────────────────────────────────────────────────────────
-- Düşük sürtünmeli etiketleme akışını besler: kullanıcının EN ÇOK dinlediği
-- ama HENÜZ etiketlenmemiş şarkılar. Kart gelir, çip basılır, geçilir.
--
-- ── ⚠ GÜRÜLTÜ FİLTRESİ ZORUNLU ─────────────────────────────────────────────
-- `reason_start = 'unknown'` ve 30 sn altı kayıtlar ELENİR. Ölçüldü
-- (2026-08-03): 122.996 export kaydının 104'ü unknown; bunların 35'i tek günde
-- takılı kalmış bir cihazın aynı şarkıyı 19 sn aralıkla tekrarlaması.
--
-- Filtresiz sorgu bu parçayı "en çok dinlediğin şarkı" diye ilk sıraya koyuyor.
-- Kullanıcıya hiç dinlemediği bir şarkıyı etiketletmek, sistemin ürettiği tüm
-- imzaları zehirler — imza mimarisi tam da bu girdiye dayanıyor.
--
-- GERİ ALINABİLİR: yalnız CREATE FUNCTION. Veri okunur, yazılmaz.
-- ============================================================================

create or replace function public.rosetta_annotation_candidates(
  p_user_id uuid,
  p_limit   integer default 30
)
returns table (
  track_id    uuid,
  title       text,
  artist_name text,
  image_url   text,
  play_count  bigint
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

  -- ⚠ CTE kolonu `tid`: returns-table'in `track_id` kolonu PL/pgSQL degiskeni
  -- gibi davranip `pe.track_id` ile cakisiyor (0198'de ayni hata yasandi).
  return query
  with etiketli as (
    select a.target_id tid
    from public.rosetta_annotation a
    where a.user_id = p_user_id and a.target_type = 'track'
  ),
  aday as (
    select pe.track_id tid, count(*) n
    from public.play_events pe
    where pe.user_id = p_user_id
      and coalesce(pe.reason_start,'') <> 'unknown'   -- gurultu filtresi
      and pe.ms_played >= 30000                       -- gercek dinleme
      and not exists (select 1 from etiketli e where e.tid = pe.track_id)
    group by pe.track_id
    having count(*) >= 5
    order by count(*) desc
    limit p_limit
  )
  select a.tid, t.title, t.artists[1], t.image_url, a.n
  from aday a
  join public.tracks t on t.id = a.tid
  order by a.n desc;
end;
$function$;

comment on function public.rosetta_annotation_candidates(uuid, integer) is
  'Rosetta etiketleme adaylari (0201): en cok dinlenen ama HENUZ etiketlenmemis sarkilar. unknown/30sn-alti kayitlar ELENIR - filtresiz sorgu takili cihaz gurultusunu 1. siraya koyuyor ve tum imzalari zehirler.';

grant execute on function public.rosetta_annotation_candidates(uuid, integer) to authenticated, service_role;
