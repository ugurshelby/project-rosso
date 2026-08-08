-- FAZ JOURNEY-3 — "Eklektik" kalkıyor: tür HERO + altında kırılımlar
--
-- ── SORUN (Efendim kararı 2026-07-12) ──
-- genre_to_label entropi >= 2.0 olunca türün önüne "Eklektik" ekliyordu. Canlı ölçüm:
-- Efendim'in HER YILI (2020–2026) entropi 2.11–2.74 → hepsi "Eklektik Hip-Hop" /
-- "Eklektik Pop" çıkıyordu.
--
-- Bir sıfat her yıl tekrarlanıyorsa artık hiçbir şey AYIRT ETMEZ:
--   2022 ▸ Eklektik Hip-Hop
--   2023 ▸ Eklektik Hip-Hop     ← hikâye değil, yankı
--   2024 ▸ Eklektik Hip-Hop
-- Üstelik "eklektik" günlük dilde kullanılmaz — kullanıcı ekranda görünce
-- "bu ne demek" der; arayüz açıklama yapamaz.
--
-- ── ÇÖZÜM (Efendim): SIFATI SİL, HİYERARŞİ KUR ──
-- Etiketi kirletmek yerine tür HERO olur, dağınıklık ALTINDA kırılım olarak açılır:
--
--          HIP-HOP                    ← hero: tek kelime, devasa
--   50 farklı tür · en çoku %20       ← kırılım satırı
--   Hip-Hop ████ 20% · Pop ███ 13% …  ← alt dağılım
--
-- "Eklektik" DEMİYORUZ — GÖSTERİYORUZ. "50 farklı tür" rakamı, o kelimeden kat kat
-- daha etkileyici ve açıklama gerektirmiyor.
--
-- NOT: recap persona'daki "Eklektik Yılı" füzyon başlığı (0054/0067, build_recap)
-- AYRI bir üründür ve bu kararın kapsamında DEĞİL — dokunulmadı.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) genre_to_label — "Eklektik" ön eki KALKTI
--
-- p_entropy parametresi İMZADA KALIYOR: build_recap (0054/0067) ve build_journey_arc
-- (0066) bu fonksiyonu iki argümanla çağırıyor. Parametreyi düşürmek onları kırardı.
-- Artık yok sayılıyor — ama sözleşme korunuyor.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.genre_to_label(p_genre text, p_entropy numeric default null)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre is null or p_genre = '' then ''
    when p_genre in ('hip-hop','rap','underground hip-hop','pop rap','jazz rap') then 'Hip-Hop'
    when p_genre in ('trap','drill') then 'Trap'
    when p_genre = 'pop' or p_genre like '%pop%' then 'Pop'
    when p_genre in ('rock','hard rock','garage rock','post-rock') then 'Rock'
    when p_genre in ('alternatif','alternative','alternative rock') then 'Alternatif'
    when p_genre in ('indie rock','indie pop','indie') then 'Indie'
    when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Elektronik'
    when p_genre in ('metal','metalcore') then 'Metal'
    when p_genre in ('klasik','classical','instrumental','film müzikleri') then 'Klasik'
    when p_genre in ('jazz','soul','r&b') then 'Soul'
    when p_genre = 'folk' then 'Folk'
    when p_genre = 'reggae' then 'Reggae'
    else initcap(p_genre)
  end;
  -- p_entropy artık YOK SAYILIYOR (bilinçli). Dağınıklık ARTIK ETİKETTE DEĞİL,
  -- get_journey_years'in genre_variety / dominant_share / genre_breakdown
  -- alanlarında — hero'nun altında kırılım olarak gösterilir.
$$;

comment on function public.genre_to_label is
  'JOURNEY-3: tür → Türkçe etiket. "Eklektik" ön eki KALDIRILDI (her yıl tekrarlanıyordu → ayırt ediciliğini kaybetmişti). Dağınıklık artık etikette değil, hero altındaki kırılımda. p_entropy imzada kalır (build_recap/build_journey_arc çağrı sözleşmesi) ama yok sayılır.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) get_journey_years — HERO + KIRILIM verisi
--
-- Eklenen alanlar:
--   genre_variety   : o yıl kaç FARKLI tür dinlendi (2023 → 50)
--   dominant_share  : baskın türün payı 0..1 (2023 → 0.20)
--   genre_breakdown : ilk 6 tür + payları (alt dağılım barları)
-- ─────────────────────────────────────────────────────────────────────────────
-- Yeni sütunlar (genre_variety/dominant_share/genre_breakdown) eklendiği için
-- dönüş tipi değişti → Postgres create-or-replace'e izin vermez, önce düşür.
drop function if exists public.get_journey_years(uuid);

create or replace function public.get_journey_years(p_user_id uuid)
returns table (
  year               int,
  play_count         bigint,
  track_count        bigint,
  artist_count       bigint,
  new_artist_count   bigint,
  discovery_rate     numeric,
  loyalty            numeric,
  dominant_genre     text,
  genre_label        text,
  genre_variety      int,      -- kaç farklı tür (dağınıklığın SOMUT hâli)
  dominant_share     numeric,  -- baskın türün payı 0..1
  genre_breakdown    jsonb,    -- [{label, share}] ilk 6 — hero altındaki barlar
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
  artist_first as (
    select artists[1] as artist, min(yr) as first_year
    from ev where array_length(artists, 1) > 0 group by 1
  ),
  base as (
    select yr,
      count(*) as play_count,
      count(distinct track_id) as track_count,
      count(distinct artists[1]) filter (where array_length(artists,1) > 0) as artist_count,
      count(distinct date_trunc('month', played_at)) as months
    from ev group by yr
  ),
  new_artists as (
    select e.yr, count(distinct e.artists[1]) as new_artist_count
    from ev e join artist_first af
      on af.artist = e.artists[1] and af.first_year = e.yr
    group by e.yr
  ),
  -- Ham tür sayımı (etiketlenmemiş — çeşitlilik ham türden ölçülür)
  genre_counts as (
    select e.yr, g.genre, count(*) as n
    from ev e cross join lateral unnest(e.genres) as g(genre)
    where e.genres is not null
    group by 1, 2
  ),
  genre_totals as (
    select yr, sum(n) as total, count(*) as variety from genre_counts group by yr
  ),
  dominant as (
    select distinct on (gc.yr) gc.yr, gc.genre, gc.n
    from genre_counts gc order by gc.yr, gc.n desc
  ),
  -- Alt dağılım: ETİKETLENMİŞ türler (Hip-Hop, Pop…) — aynı etikete düşenler birleşir
  labeled as (
    select gc.yr, public.genre_to_label(gc.genre) as label, sum(gc.n) as n
    from genre_counts gc
    where public.genre_to_label(gc.genre) <> ''
    group by 1, 2
  ),
  ranked as (
    select yr, label, n,
           row_number() over (partition by yr order by n desc) as rn
    from labeled
  ),
  breakdown as (
    select r.yr,
      jsonb_agg(
        jsonb_build_object('label', r.label,
                           'share', round(r.n::numeric / gt.total, 4))
        order by r.n desc
      ) as bd
    from ranked r
      join genre_totals gt on gt.yr = r.yr
    where r.rn <= 6
    group by r.yr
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
      public.genre_to_label(d.genre) as genre_label,
      coalesce(gt.variety, 0)::int as genre_variety,
      case when gt.total > 0 then round(d.n::numeric / gt.total, 4) else 0 end as dominant_share,
      coalesce(bd.bd, '[]'::jsonb) as genre_breakdown,
      tt.title as top_track_title,
      tt.artist as top_track_artist,
      tt.cnt as top_track_plays
    from base b
      left join new_artists na on na.yr = b.yr
      left join dominant d on d.yr = b.yr
      left join genre_totals gt on gt.yr = b.yr
      left join breakdown bd on bd.yr = b.yr
      left join top_track tt on tt.yr = b.yr
    where b.play_count >= 500 and b.months >= 3
  ),
  with_prev as (
    select j.*,
      lag(j.dominant_genre) over (order by j.yr) as prev_genre,
      lag(j.discovery_rate) over (order by j.yr) as prev_discovery,
      lag(j.play_count)     over (order by j.yr) as prev_plays
    from joined j
  )
  select
    yr, play_count, track_count, artist_count, new_artist_count,
    discovery_rate, loyalty, dominant_genre, genre_label,
    genre_variety, dominant_share, genre_breakdown,
    (
      prev_genre is not null
      and dominant_genre is distinct from prev_genre
      and (
        (prev_discovery - discovery_rate) >= 0.15
        or (prev_plays > 0 and abs(play_count - prev_plays)::numeric / prev_plays >= 0.25)
      )
    ) as is_breakpoint,
    top_track_title, top_track_artist, top_track_plays
  from with_prev
  order by yr;
$$;

comment on function public.get_journey_years is
  'JOURNEY-3: yıl bazlı sinyaller. Tür artık HERO (sade: "Hip-Hop"), dağınıklık ALTINDA kırılım (genre_variety / dominant_share / genre_breakdown). "Eklektik" sıfatı kaldırıldı — her yıl tekrarlanıp ayırt ediciliğini kaybetmişti.';

revoke execute on function public.get_journey_years(uuid) from public, anon;
grant execute on function public.get_journey_years(uuid) to authenticated, service_role;
