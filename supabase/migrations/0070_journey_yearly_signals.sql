-- FAZ JOURNEY-2 — Yıllık sinyaller + kırılma tespiti + kapak mozaiği
--
-- Spec: docs/specs/musical-journey-redesign.md §4.
--
-- Mevcut build_journey_arc (0066) DÖNEM bazlı çalışıyor (ardışık aynı türü
-- birleştiriyor) — bu iyi ve korunuyor. Ama Journey'in yeni tasarımı YIL bazlı
-- gezinme istiyor: her yılın kendi bento kartı, kendi kapak mozaiği, kendi sinyalleri.
--
-- ── 4 GERÇEK SİNYAL (hiçbiri uydurma değil) ──
--   Keşif iştahı : o yıl İLK KEZ dinlenen sanatçı / o yılki tüm sanatçı
--   Bağlılık     : dinleme / farklı şarkı (şarkı başına tekrar)
--   Hacim        : yıllık dinleme sayısı
--   Kimlik       : baskın tür (ms_played değil, dinleme ağırlıklı — duration_ms 0/11.679)
--
-- ── NEDEN "tempo/mood" YOK ──
-- Spotify audio-features'ı 2024'te kapattı. duration_ms canlıda 0/11.679.
-- Olmayan veriden grafik üretmek yalan olurdu. Elimizdeki sinyaller daha güçlü:
-- Efendim'de keşif %95 → %23 çöküyor. Bu gerçek bir hikâye.

-- ─────────────────────────────────────────────────────────────────────────────
-- get_journey_years — yıl bazlı sinyaller + kırılma bayrağı
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.get_journey_years(p_user_id uuid)
returns table (
  year               int,
  play_count         bigint,
  track_count        bigint,
  artist_count       bigint,
  new_artist_count   bigint,
  discovery_rate     numeric,  -- 0..1 — o yıl ilk kez dinlenen sanatçı oranı
  loyalty            numeric,  -- şarkı başına ortalama tekrar
  dominant_genre     text,
  genre_label        text,
  is_breakpoint      boolean,
  top_track_title    text,
  top_track_artist   text,
  top_track_plays    bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  ev as (
    select pe.played_at, pe.track_id, t.title, t.artists, t.genres,
           date_part('year', pe.played_at)::int as yr
    from public.play_events pe
      join public.tracks t on t.id = pe.track_id, guard
    where pe.user_id = p_user_id
  ),
  -- Sanatçının İLK dinlendiği yıl. "Keşif" = o yıl ilk kez duyduğun sanatçı.
  artist_first as (
    select artists[1] as artist, min(yr) as first_year
    from ev
    where array_length(artists, 1) > 0
    group by 1
  ),
  base as (
    select
      yr,
      count(*)                                   as play_count,
      count(distinct track_id)                   as track_count,
      count(distinct artists[1])
        filter (where array_length(artists,1) > 0) as artist_count,
      count(distinct date_trunc('month', played_at)) as months
    from ev
    group by yr
  ),
  new_artists as (
    select e.yr, count(distinct e.artists[1]) as new_artist_count
    from ev e
      join artist_first af on af.artist = e.artists[1] and af.first_year = e.yr
    group by e.yr
  ),
  -- Baskın tür: dinleme sayısıyla ağırlıklı (duration_ms boş olduğu için ms DEĞİL)
  genre_counts as (
    select e.yr, g.genre, count(*) as n
    from ev e cross join lateral unnest(e.genres) as g(genre)
    where e.genres is not null
    group by 1, 2
  ),
  genre_totals as (
    select yr, sum(n) as total from genre_counts group by yr
  ),
  entropy as (
    select gc.yr,
           -sum((gc.n::numeric / gt.total) * ln(gc.n::numeric / gt.total)) as h
    from genre_counts gc join genre_totals gt on gt.yr = gc.yr
    group by gc.yr
  ),
  dominant as (
    select distinct on (gc.yr) gc.yr, gc.genre, e.h
    from genre_counts gc left join entropy e on e.yr = gc.yr
    order by gc.yr, gc.n desc
  ),
  top_track as (
    select distinct on (yr) yr, title, artists[1] as artist, cnt
    from (
      select yr, track_id, title, artists, count(*) as cnt
      from ev group by yr, track_id, title, artists
    ) x
    order by yr, cnt desc
  ),
  joined as (
    select
      b.yr,
      b.play_count,
      b.track_count,
      b.artist_count,
      coalesce(na.new_artist_count, 0) as new_artist_count,
      case when b.artist_count > 0
           then round(coalesce(na.new_artist_count,0)::numeric / b.artist_count, 4)
           else 0 end as discovery_rate,
      case when b.track_count > 0
           then round(b.play_count::numeric / b.track_count, 2)
           else 0 end as loyalty,
      d.genre as dominant_genre,
      public.genre_to_label(d.genre, d.h) as genre_label,
      tt.title as top_track_title,
      tt.artist as top_track_artist,
      tt.cnt as top_track_plays
    from base b
      left join new_artists na on na.yr = b.yr
      left join dominant d on d.yr = b.yr
      left join top_track tt on tt.yr = b.yr
    -- Veri yetersiz yıllar HİÇ görünmez (0069 ile aynı eşik — tek otorite).
    where b.play_count >= 500 and b.months >= 3
  ),
  -- ── KIRILMA KURALI (spec §4) ──
  -- Bir yıl kırılma sayılır ancak: baskın tür DEĞİŞTİ **VE**
  -- (keşif >=15 puan düştü **VEYA** hacim >=%25 değişti).
  -- "Her yıl kırılma" demek, hiçbir yıl kırılma değil demektir.
  with_prev as (
    select j.*,
      lag(j.dominant_genre)  over (order by j.yr) as prev_genre,
      lag(j.discovery_rate)  over (order by j.yr) as prev_discovery,
      lag(j.play_count)      over (order by j.yr) as prev_plays
    from joined j
  )
  select
    yr, play_count, track_count, artist_count, new_artist_count,
    discovery_rate, loyalty, dominant_genre, genre_label,
    (
      prev_genre is not null
      and dominant_genre is distinct from prev_genre
      and (
        (prev_discovery - discovery_rate) >= 0.15
        or (prev_plays > 0 and
            abs(play_count - prev_plays)::numeric / prev_plays >= 0.25)
      )
    ) as is_breakpoint,
    top_track_title, top_track_artist, top_track_plays
  from with_prev
  order by yr;
$$;

comment on function public.get_journey_years is
  'JOURNEY-2: yıl bazlı 4 gerçek sinyal (keşif iştahı / bağlılık / hacim / kimlik) + kırılma bayrağı. Tempo/mood YOK — Spotify audio-features 2024te kapandı, duration_ms canlıda 0/11.679. Veri yetersiz yıllar görünmez (0069 eşiği).';

-- ─────────────────────────────────────────────────────────────────────────────
-- get_journey_year_covers — bir yılın kapak mozaiği
--
-- "Binlerce şarkı" hissi buradan gelir. Canlı: 11.659/11.682 şarkının kapağı
-- çekilebiliyor (spotify_id var) — mozaik gerçek kapaklardan kurulur, placeholder
-- değil.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.get_journey_year_covers(
  p_user_id uuid,
  p_year    int,
  p_limit   int default 20
)
returns table (
  track_id   uuid,
  title      text,
  artist     text,
  spotify_id text,
  plays      bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  )
  select t.id, t.title, t.artists[1], t.spotify_id, count(*) as plays
  from public.play_events pe
    join public.tracks t on t.id = pe.track_id, guard
  where pe.user_id = p_user_id
    and pe.played_at >= make_date(p_year, 1, 1)
    and pe.played_at <  make_date(p_year + 1, 1, 1)
    and t.spotify_id is not null   -- kapağı ÇEKİLEBİLİR olanlar (boş kutu göstermeyiz)
  group by t.id, t.title, t.artists, t.spotify_id
  order by plays desc
  limit greatest(1, least(p_limit, 60));
$$;

comment on function public.get_journey_year_covers is
  'JOURNEY-2: bir yılın en çok dinlenen şarkılarının GERÇEK kapakları (spotify_id dolu olanlar). Bento mozaiğinin kaynağı.';

revoke execute on function public.get_journey_years(uuid) from public, anon;
revoke execute on function public.get_journey_year_covers(uuid, int, int) from public, anon;
grant execute on function public.get_journey_years(uuid) to authenticated, service_role;
grant execute on function public.get_journey_year_covers(uuid, int, int) to authenticated, service_role;
