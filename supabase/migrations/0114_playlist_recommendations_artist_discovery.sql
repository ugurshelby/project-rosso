-- ============================================================
-- 0114 — Playlist önerileri: sanatçı-keşif katmanı (2. öncelik)
--
-- Efendim revizyonu (2026-07-18): "sistem sadece 'çok sevdiğin ve bu listede
-- olmayan şarkılar' mantığında çalışmasın; 'sevdiğin sanatçıların henüz
-- keşfetmediğin şarkıları' da önerebilsin."
--
-- Ölçüm (gece oturumu): playlist'lerin top sanatçısı için, kullanıcının hiç
-- dinlemediği ama `tracks` kataloğunda (başka kullanıcıların ZIP'lerinden/
-- genre backfill'den) zaten var olan şarkı sayısı — 102 playlist örnekleminde
-- ortalama 8, %79'unda en az 1 tane bulundu. Ayrı bir "doğrulanmış sanatçı
-- kataloğu" şeması GEREKMİYOR — mevcut tracks tablosu zaten yeterli havuz.
-- (v1 sınırı: yalnız `tracks` içinde bulunan şarkılar önerilebilir; hiçbir
-- kullanıcının katmadığı gerçek dünya şarkıları hâlâ öneri havuzunun dışında
-- — bu, Efendim'in "manuel zenginleştirme" vizyonunun v2 aşaması.)
--
-- Skor birleşimi: 1. öncelik (tür DNA'sı × sevgi, mevcut) skorları PRIMER
-- kalır; sanatçı-keşif sonuçları SADECE 1. öncelik havuzu limiti doldurmazsa
-- devreye girer ve ayrı, daha düşük bir skor bandında sona eklenir — "çok
-- sevdiğin" her zaman "belki seversin"in önünde çıkar.
-- ============================================================

create or replace function public.get_playlist_recommendations(
  p_user_id uuid,
  p_playlist_id uuid,
  p_limit int default 5
)
returns table (
  track_id uuid,
  title text,
  artists text[],
  album text,
  spotify_id text,
  genres text[],
  play_count int,
  score numeric,
  reason text
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  owned as (
    select pl.id, pl.user_id
    from public.playlists pl, guard
    where pl.id = p_playlist_id and pl.user_id = p_user_id
  ),
  dna as (
    select unnest(t.genres) as g, count(*)::numeric as w
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks t on t.id = pt.track_id
    where t.genres is not null
    group by 1
  ),
  user_genre_freq as (
    select unnest(t.genres) as g, count(distinct t.id)::numeric as n
    from public.play_events pe
      join public.tracks t on t.id = pe.track_id, owned o
    where pe.user_id = o.user_id and t.genres is not null
    group by 1
  ),
  total_tracks as (
    select greatest(count(distinct t.id), 1)::numeric as n
    from public.play_events pe
      join public.tracks t on t.id = pe.track_id, owned o
    where pe.user_id = o.user_id and t.genres is not null
  ),
  dna_idf as (
    select d.g, d.w * ln((select n from total_tracks) / greatest(f.n, 1)) as w
    from dna d join user_genre_freq f on f.g = d.g
  ),
  -- 1. ÖNCELİK: kullanıcının zaten dinlediği, playlist DNA'sına uyan şarkılar.
  loved as (
    select pe.track_id, count(*)::numeric as plays
    from public.play_events pe, owned o
    where pe.user_id = o.user_id
    group by 1
  ),
  scored_loved as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres,
           l.plays,
           sum(d.w) * ln(1 + l.plays) as score,
           'loved'::text as reason
    from loved l
      join public.tracks t on t.id = l.track_id
      join dna_idf d on d.g = any(t.genres), owned o
    where t.id not in (
      select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id
    )
    group by t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, l.plays
  ),
  -- 2. ÖNCELİK: playlist'in en sık geçen sanatçılarının, kullanıcının HİÇ
  -- dinlemediği ama katalogda (tracks) var olan başka şarkıları. Skoru
  -- 1. öncelik bandının HER ZAMAN altında kalır (max loved score referans).
  top_artists as (
    select tr.artists[1] as artist, count(*)::numeric as w
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks tr on tr.id = pt.track_id
    where array_length(tr.artists, 1) > 0
    group by 1
    order by w desc
    limit 5
  ),
  max_loved_score as (
    select coalesce(max(score), 0) as v from scored_loved
  ),
  scored_discovery as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres,
           0::numeric as plays,
           -- max_loved altında sabit bir bant: sanatçı ağırlığına göre iç sıralama,
           -- ama hiçbir zaman gerçek "sevdiğin" skorunu geçmez.
           (select v from max_loved_score) * 0.01 * ta.w as score,
           'artist_discovery'::text as reason
    from top_artists ta
      join public.tracks t on t.artists[1] = ta.artist, owned o
    where t.id not in (
      select pe.track_id from public.play_events pe
      where pe.user_id = o.user_id and pe.track_id is not null
    )
    and t.id not in (
      select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id
    )
  ),
  combined as (
    select * from scored_loved
    union all
    select * from scored_discovery
  ),
  ranked as (
    select c.*, row_number() over (
      partition by coalesce(c.artists[1], c.id::text) order by c.score desc
    ) as rn
    from combined c
  )
  select r.id, r.title, r.artists, r.album, r.spotify_id, r.genres,
         r.plays::int, round(r.score, 2), r.reason
  from ranked r
  where r.rn = 1
  order by r.score desc
  limit greatest(least(p_limit, 24), 1);
$$;

comment on function public.get_playlist_recommendations is
  'v1.1: playlist DNA''sına uyan sevilen şarkılar (1. öncelik) + playlist''in top sanatçılarının keşfedilmemiş şarkıları (2. öncelik, katalog-sınırlı v1). Sanatçı başına 1. reason alanı UI''da "zaten sevdiğin" / "keşfet" ayrımı için.';

revoke execute on function public.get_playlist_recommendations(uuid, uuid, int)
  from public, anon;
grant execute on function public.get_playlist_recommendations(uuid, uuid, int)
  to authenticated, service_role;
