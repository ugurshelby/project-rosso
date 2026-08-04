-- ============================================================================
-- 0210 — fix: rosetta_playlist_dna 42702 ambiguous (forward-fix, 0209)
-- ============================================================================
-- SORUN (canlıda ölçüldü, 2026-08-04):
--   `ERROR 42702: column reference "title" is ambiguous`
--
-- KÖK NEDEN: `returns table (title text, ...)` çıktı kolonlarını PL/pgSQL
-- DEĞİŞKENİ gibi davrandırır; gövdedeki `t.title` ile çakışır.
--
-- ⚠ **AYNI TUZAK 0198'DE DE YAŞANMIŞTI** (`rosetta_suggest`, `track_id`
-- ambiguous). İki kez aynı hataya düşüldü çünkü `returns table` kolon adları
-- doğal olarak tablo kolonlarıyla aynı seçiliyor.
--
-- KURAL: `returns table` kullanan PL/pgSQL fonksiyonlarında gövdedeki CTE
-- kolonları çıktı adlarından FARKLI adlandırılır (`ad`, `tid`, `puan`…).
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
    select t.id as tid, t.title as ad,
           case when array_length(t.artists,1) > 0 then t.artists[1] else null end as sanatci,
           t.duration_ms as sure,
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
    select h.*,
      -- BAGLILIK: duration varsa oran; YOKSA mutlak sureye dus (eksik veri
      -- ceza degildir — olculdu 2026-08-04).
      (case when h.sure is not null then least(h.ort_ms/h.sure, 1.0)
            when h.ort_ms >= 120000 then 0.85
            else 0.4 end)
      -- GUVEN: <5 dinleme kanit degil.
      * (case when h.dinleme >= 5 then 1.0 else 0.5 end) as baglilik,
      case when h.son > now() - interval '90 days' then 1.0
           when h.son > now() - interval '365 days' then 0.6
           else 0.25 end as guncellik
    from ham h where h.dinleme > 0
  ),
  puanli as (
    select s.*, round((0.45*(s.dinleme::numeric/nullif(max(s.dinleme) over (), 0))
                     + 0.35*s.baglilik + 0.20*s.guncellik)*100) as puan
    from skor s
  ),
  -- ⚠ SANATCI BASINA TEK referans (yoksa DNA iki sanatciya cokuyor).
  tekil as (
    select pz.*, row_number() over (partition by coalesce(pz.sanatci, pz.ad)
                                    order by pz.puan desc) as ss
    from puanli pz
  ),
  sirali as (
    select tk.*, row_number() over (order by tk.puan desc) as sira
    from tekil tk where tk.ss = 1
  )
  select f.tid, f.ad, f.sanatci, f.dinleme, f.puan, (f.sira <= 3)
  from sirali f
  where f.sira <= greatest(p_limit, 1)
  order by f.sira;
end;
$function$;

comment on function public.rosetta_playlist_dna(uuid, uuid, integer) is
  'Rosetta (0209, fix 0210): playlist DNA - 5 referans sarki (K5-K10). Skor: %45 dinleme + %35 baglilik + %20 guncellik. Sanatci basina TEK referans. duration_ms eksikse mutlak sureye duser (eksik veri ceza degil). <5 dinleme kaniti yariya iner. Ilk 3 = Core, 4-5 = Flexible.';

grant execute on function public.rosetta_playlist_dna(uuid, uuid, integer) to authenticated, service_role;
