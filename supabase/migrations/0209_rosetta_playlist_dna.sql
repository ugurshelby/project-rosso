-- ============================================================================
-- 0209 — Rosetta: playlist DNA seçimi (K5-K10)
-- ============================================================================
-- Karar referansı K5-K10: her playlist için 5 referans şarkı; ilk 3 Core
-- (değişmez omurga), 4-5 Flexible.
--
-- Kural `docs/plans/06-oneri-motoru-calisma-defteri.md` §2.1'de iki liste ve
-- 14 liste çapraz ölçümle doğrulandı (2026-08-04).
--
-- ⚠ Bu dosya 0210 ile DÜZELTİLDİ (42702 ambiguous). Uygulanmış hâli tarihsel
-- kayıt olarak duruyor; güncel tanım 0210'dadır (CLAUDE.md §4.4 append-only).
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız create or replace function. Tablo/veri DEĞİŞMİYOR. İdempotent.
-- ============================================================================

create or replace function public.rosetta_playlist_dna(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 5
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  play_count   bigint,
  dna_score    numeric,
  is_core      boolean
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid()
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with ham as (
    select t.id, t.title,
           case when array_length(t.artists,1) > 0 then t.artists[1] else null end as sanatci,
           t.duration_ms,
           count(pe.id) filter (where coalesce(pe.reason_start,'') <> 'unknown'
                                  and pe.ms_played >= 30000) as dinleme,
           avg(pe.ms_played) as ort_ms,
           max(pe.played_at) as son
    from public.playlist_tracks pt
    join public.tracks t on t.id = pt.track_id
    join public.playlists p on p.id = pt.playlist_id
    left join public.play_events pe on pe.track_id = t.id and pe.user_id = p_user_id
    where pt.playlist_id = p_playlist_id and p.user_id = p_user_id
    group by t.id, t.title, t.artists, t.duration_ms
  ),
  skor as (
    select *,
      -- BAGLILIK: duration varsa oran; YOKSA mutlak sureye dus.
      -- ⚠ Olculdu (2026-08-04): duration_ms eksik 4 sarki "%0 tamamlama"
      -- gorunuyordu, oysa 2,5-4,9 dk dinlenmislerdi. Eksik veri ceza degildir.
      (case when duration_ms is not null then least(ort_ms/duration_ms, 1.0)
            when ort_ms >= 120000 then 0.85
            else 0.4 end)
      -- GUVEN: <5 dinleme kanit degil. Olculdu: bir sarki TEK dinlemeyle
      -- 50 puan alip DNA'ya giriyordu.
      * (case when dinleme >= 5 then 1.0 else 0.5 end) as baglilik,
      case when son > now() - interval '90 days' then 1.0
           when son > now() - interval '365 days' then 0.6
           else 0.25 end as guncellik
    from ham where dinleme > 0
  ),
  puanli as (
    select *, round((0.45*(dinleme::numeric/nullif(max(dinleme) over (), 0))
                   + 0.35*baglilik + 0.20*guncellik)*100) as skor
    from skor
  ),
  -- ⚠ SANATCI BASINA TEK referans. Olculdu: ilk 7 adayin 3'u Sade, 2'si INNA
  -- cikiyordu; DNA "liste kimligi" degil "iki sanatci" oluyordu.
  tekil as (
    select *, row_number() over (partition by coalesce(sanatci, title)
                                 order by skor desc) as ss
    from puanli
  )
  select f.id, f.title, f.sanatci, f.dinleme, f.skor,
         (f.sira <= 3) as is_core   -- K9: Core 3 + Flexible 2
  from (select *, row_number() over (order by skor desc) as sira
        from tekil where ss = 1) f
  where f.sira <= greatest(p_limit, 1)
  order by f.sira;
end;
$function$;

comment on function public.rosetta_playlist_dna(uuid, uuid, integer) is
  'Rosetta (0209): playlist DNA - 5 referans sarki (K5-K10). Skor: %45 dinleme + %35 baglilik + %20 guncellik. Sanatci basina TEK referans. duration_ms eksikse mutlak sureye duser. <5 dinleme kaniti yariya iner. Ilk 3 = Core, 4-5 = Flexible.';

grant execute on function public.rosetta_playlist_dna(uuid, uuid, integer) to authenticated, service_role;
