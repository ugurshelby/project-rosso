-- ============================================================================
-- 0192 — A13.2 · A13.3 · A13.5 · A13.6 · A13.7: Recap v2 kart verileri
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P6
--
-- Bu migration BEŞ plan maddesinin veri katmanını kurar. A13.4 (akış grafiği)
-- mevcut `recap_artist_monthly`'den beslenebiliyor, A13.8 ise YAPILMIYOR —
-- gerekçe en altta.
--
-- Hepsi dönem filtreli: aynı fonksiyon hem yıllık hem aylık recap'e hizmet eder.
-- Örneklem eşiği olanlar açıkça belirtildi; eşik altında NULL/boş döner ve
-- kart hiç basılmaz ("veri yoksa özellik yok").

-- ─────────────────────────────────────────────────────────────────────────────
-- A13.2 — Yıllık keşif toplamı
-- ─────────────────────────────────────────────────────────────────────────────
-- Plan notu: *"(ay-bazlı Discovery kartı korunur)"* — mevcut Kart 5 aylık
-- keşfi gösteriyor ve DEĞİŞMİYOR. Bu ayrı bir soru: tüm dönemde kaç yeni
-- sanatçı/şarkıyla tanıştın?
--
-- "Yeni" tanımı: o sanatçıyı/şarkıyı İLK KEZ bu dönemde dinlemiş olmak.
-- Dönemden önce hiç kaydı yoksa yenidir.
create or replace function public.recap_discovery_total(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table(
  new_artists bigint,
  new_tracks bigint,
  total_artists bigint,
  total_tracks bigint,
  discovery_rate numeric
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with donem as (
    select distinct t.id as track_id, coalesce(t.artists[1], '') as artist
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= p_from and pe.played_at < p_to
  ),
  -- Dönemden ÖNCE dinlenmiş olanlar: bunlar "yeni" değil.
  onceki as (
    select distinct t.id as track_id, coalesce(t.artists[1], '') as artist
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at < p_from
  ),
  sayim as (
    select
      (select count(distinct d.artist) from donem d
        where d.artist <> ''
          and not exists (select 1 from onceki o where o.artist = d.artist)) as n_new_artist,
      (select count(*) from donem d
        where not exists (select 1 from onceki o where o.track_id = d.track_id)) as n_new_track,
      (select count(distinct artist) from donem where artist <> '') as n_artist,
      (select count(*) from donem) as n_track
  )
  select
    s.n_new_artist, s.n_new_track, s.n_artist, s.n_track,
    -- Keşif oranı: dönemde dinlenen şarkıların yüzde kaçı yeniydi.
    case when s.n_track > 0
         then round(100.0 * s.n_new_track / s.n_track, 1)
         else null end
  from sayim s;
end;
$$;

comment on function public.recap_discovery_total(uuid, timestamptz, timestamptz) is
  'A13.2 — dönem boyu keşif toplamı. Aylık Discovery kartı (Kart 5) KORUNUR, '
  'bu ayrı bir soru. "Yeni" = dönemden önce hiç dinlenmemiş.';

grant execute on function public.recap_discovery_total(uuid, timestamptz, timestamptz) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- A13.3 — #1 sanatçı / şarkı vurgusu + dinleme saati
-- ─────────────────────────────────────────────────────────────────────────────
-- Mevcut Kart 3/4 ilk 5'i listeliyor. Bu farklı: TEK bir zirve, yanında
-- gerçek dinleme SAATİ (çalma sayısı değil — 2 dakikalık şarkının 100 kez
-- çalınması, 8 dakikalık şarkının 40 kez çalınmasından az zaman eder).
create or replace function public.recap_number_one(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table(
  artist_name text,
  artist_hours numeric,
  artist_plays bigint,
  track_title text,
  track_artist text,
  track_hours numeric,
  track_plays bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with p as (
    select t.id, coalesce(t.artists[1], '') as artist, t.title, pe.ms_played
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= p_from and pe.played_at < p_to
  ),
  top_artist as (
    select artist,
           round(sum(ms_played) / 3600000.0, 1) as saat,
           count(*)::bigint as calma
    from p where artist <> ''
    group by artist
    order by sum(ms_played) desc
    limit 1
  ),
  top_track as (
    select title, artist,
           round(sum(ms_played) / 3600000.0, 1) as saat,
           count(*)::bigint as calma
    from p
    group by title, artist
    order by sum(ms_played) desc
    limit 1
  )
  select
    (select artist from top_artist),
    (select saat from top_artist),
    (select calma from top_artist),
    (select title from top_track),
    (select artist from top_track),
    (select saat from top_track),
    (select calma from top_track);
end;
$$;

comment on function public.recap_number_one(uuid, timestamptz, timestamptz) is
  'A13.3 — #1 sanatçı ve şarkı, dinleme SAATİYLE. Çalma sayısı değil süre '
  'sıralar: kısa şarkının çok çalınması uzun şarkıdan az zaman eder.';

grant execute on function public.recap_number_one(uuid, timestamptz, timestamptz) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- A13.5 — Takıntı AHA kartı (yıllık)
-- ─────────────────────────────────────────────────────────────────────────────
-- "AHA" anı: tek bir şarkıya ne kadar gömüldün. Sıradan bir top-5 değil;
-- şarkının o dönemdeki TOPLAM dinlemenin yüzde kaçını tuttuğu.
--
-- ⚠ EŞİK: takıntı ancak yeterli hacimde anlamlı. 30 çalmanın altındaki
-- "zirve" bir takıntı değil tesadüf → null döner, kart basılmaz.
--
-- ⚠⚠ BU SÜRÜM YETERSİZ ÇIKTI — 0193 ile düzeltildi. Ölçüm gösterdi:
-- toplam çalmaya göre sıralayınca "Nightcall — 122 çalma" çıkıyordu, ama o
-- 122 çalma **342 güne** yayılmıştı. 342 güne yayılan dinleme takıntı değil
-- SADAKATtir. Takıntı yoğunlaşma gerektirir → 0193 en yoğun 30 günlük
-- pencereye bakar ve "Sun — 98 çalmanın 65'i tek ayda" buluyor.
create or replace function public.recap_obsession(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table(
  title text,
  artist text,
  plays bigint,
  hours numeric,
  share_pct numeric,
  first_played timestamptz,
  last_played timestamptz,
  span_days int
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  min_plays constant int := 30;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with p as (
    select t.title, coalesce(t.artists[1], '') as artist, pe.ms_played, pe.played_at
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= p_from and pe.played_at < p_to
  ),
  toplam as (select count(*)::numeric as n from p),
  zirve as (
    select p.title, p.artist,
           count(*)::bigint as n,
           round(sum(p.ms_played) / 3600000.0, 1) as saat,
           min(p.played_at) as ilk,
           max(p.played_at) as son
    from p
    group by p.title, p.artist
    order by count(*) desc
    limit 1
  )
  select
    z.title, z.artist, z.n, z.saat,
    round(100.0 * z.n / nullif((select n from toplam), 0), 2),
    z.ilk, z.son,
    (extract(epoch from (z.son - z.ilk)) / 86400)::int
  from zirve z
  -- Eşik altındaysa hiç satır dönmez → kart basılmaz.
  where z.n >= min_plays;
end;
$$;

comment on function public.recap_obsession(uuid, timestamptz, timestamptz) is
  'A13.5 — takıntı kartı: tek şarkıya ne kadar gömüldün. 30 çalma altında '
  'hiç satır dönmez (o bir takıntı değil tesadüf). share_pct = dönemin yüzdesi.';

grant execute on function public.recap_obsession(uuid, timestamptz, timestamptz) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- A13.6 — Top albümler (yıllık)
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠ SINGLE TUZAĞI (ölçüldü 2026-08-02): ham sıralama single'ları albüm gibi
-- gösteriyor. Gerçek veriden örnek — süreye göre ilk 8'de şunlar vardı:
--   "Cambaz (Saygi1)"   → 1 farklı şarkı  ← single
--   "Lose My Mind ..."  → 1 farklı şarkı  ← single
-- Bir "albüm dinlemesi" en az birkaç farklı parçaya dokunmuş olmalı.
-- Eşik: aynı albümden ≥3 FARKLI şarkı. Aksi hâlde kart "en çok dinlediğin
-- albümler" derken single listesi gösterirdi.
create or replace function public.recap_top_albums(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz,
  p_limit int default 5
)
returns table(
  album text,
  artist text,
  distinct_tracks bigint,
  plays bigint,
  hours numeric
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  min_distinct constant int := 3;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select
    t.album,
    coalesce(t.artists[1], ''),
    count(distinct t.id)::bigint,
    count(*)::bigint,
    round(sum(pe.ms_played) / 3600000.0, 1)
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and pe.played_at >= p_from and pe.played_at < p_to
    and t.album is not null and t.album <> ''
  group by t.album, coalesce(t.artists[1], '')
  having count(distinct t.id) >= min_distinct
  order by sum(pe.ms_played) desc
  limit greatest(p_limit, 1);
end;
$$;

comment on function public.recap_top_albums(uuid, timestamptz, timestamptz, int) is
  'A13.6 — en çok dinlenen albümler. ⚠ ≥3 FARKLI şarkı şartı: ham sıralama '
  'single''ları albüm gibi gösteriyordu (ölçüldü — "Cambaz" ve "Lose My Mind" '
  'tek şarkıyla ilk 8''deydi).';

grant execute on function public.recap_top_albums(uuid, timestamptz, timestamptz, int) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- A13.7 — Tür çeşitliliği (manifesto satırı)
-- ─────────────────────────────────────────────────────────────────────────────
-- Plan "manifesto satırı" diyor: ayrı kart değil, mevcut manifesto kartına
-- bir sayı. Kaç farklı tür + baskın türün payı.
create or replace function public.recap_genre_variety(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table(
  genre_count bigint,
  top_genre text,
  top_genre_pct numeric
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with g as (
    select unnest(t.genres) as tur
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= p_from and pe.played_at < p_to
      and t.genres is not null
  ),
  toplam as (select count(*)::numeric as n from g),
  zirve as (select tur, count(*) as n from g group by tur order by count(*) desc limit 1)
  select
    (select count(distinct tur) from g),
    (select tur from zirve),
    round(100.0 * (select n from zirve) / nullif((select n from toplam), 0), 1);
end;
$$;

comment on function public.recap_genre_variety(uuid, timestamptz, timestamptz) is
  'A13.7 — tür çeşitliliği. Ayrı kart DEĞİL: manifesto satırı (plan).';

grant execute on function public.recap_genre_variety(uuid, timestamptz, timestamptz) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- ⛔ A13.8 — YAPILMADI (planın kendi şartı gereği)
-- ─────────────────────────────────────────────────────────────────────────────
-- Plan: *"Dinleme dönemi metaforu — 'Sen 2010'ların insanısın'.
--   ⚠ Spotify'ın `listeningAge` algoritması çözülmeden yapılmaz."*
--
-- Wrapped'teki ham veriye baktım (2026-08-02):
--   { "listeningAge": 41, "windowStartYear": 2000, "decadePhase": "early" }
--
-- `listeningAge: 41` neyi ifade ediyor BİLMİYORUZ. Yaş değil (kullanıcı 41
-- yaşında değil), yıl değil, yüzde değil. `decadePhase: "early"` ile
-- `windowStartYear: 2000` birlikte "2000'lerin başı" diyor olabilir ama bu
-- bir TAHMİN — ve 41'i açıklamıyor.
--
-- Algoritma çözülmedi → plan kendi şartıyla bu maddeyi kapatıyor. Kendi
-- release_year ortalamamızdan bir metafor uydurmak, Spotify'ın söylediğinden
-- farklı bir şeyi onun diliyle söylemek olurdu.
-- Efendim'e rapor edilecek; karar onun.
