-- ============================================================================
-- 0176 — A2 "Beğenilen Şarkılar" + A4 "Gözden Kaçırdıkların / Tozlu Raflar"
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P1
-- Faz: 4 (liked_songs_events gerekir — Account Data ZIP'inden gelir)
--
-- ── ⚠ ÖLÇÜM: plandaki üç eşik de SAPTI (CLAUDE.md §6.1) ────────────────────
-- Plan (2026-07-29 damgası)   →  Ölçüm (2026-08-02, kimlikli):
--   Gözden Kaçırdıkların 1.271 →    218
--   Tozlu Raflar           326 →    148
--   Nostalji             1.500 →  1.560
--
-- Sapmanın sebebi ölçüm yöntemiydi: eşleştirme `tracks.spotify_id` üzerinden
-- yapılıyor ve beğeni URI'lerinin bir kısmı katalogda YOK (kullanıcı beğenmiş
-- ama hiç dinlememiş, ya da track kataloğa girmemiş). Plan büyük ihtimalle
-- ham satır saymış; burada gerçek JOIN sonucu esas alınır.
--
-- ⚠ Bu sayılar da BU KULLANICIYA aittir ve bugünün ölçümüdür. Eşik ayarı
-- gerektiğinde YENİDEN ÖLÇ — koda sayı gömülmedi, hepsi parametre.
--
-- ── ~1000 SATIR TUZAĞI (CLAUDE.md §4.3) ────────────────────────────────────
-- "Beğenilen Şarkılar" ~2.661 satır. Supabase REST bu boyutta SESSİZCE kırpar
-- ve `.limit(100000)` yazmak bile kurtarmaz. Bu yüzden sıralama + sayfalama
-- **DB tarafında** yapılır; istemci yalnız sayfa ister.
--
-- ── Neden `distinct on` ile son olay ───────────────────────────────────────
-- `liked_songs_events` bir OLAY tablosu: aynı şarkı için 'liked' ve sonra
-- 'unliked' gelebilir (canlıda 10 unliked var). "Şu an beğenili" = o şarkının
-- EN SON olayı 'liked' olanlar. Basit `WHERE event_type='liked'` kaldırılmış
-- şarkıları da sayardı.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION — tablo/veri yok.

-- ─────────────────────────────────────────────────────────────────────────────
-- Yardımcı: kullanıcının ŞU AN beğenili şarkıları (son olay = 'liked')
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.user_liked_track_ids(p_user_id uuid)
returns table(spotify_id text, liked_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select replace(s.spotify_uri, 'spotify:track:', '') as spotify_id,
         s.occurred_at as liked_at
  from (
    select distinct on (spotify_uri) spotify_uri, event_type, occurred_at
    from public.liked_songs_events
    where user_id = p_user_id
      and spotify_uri is not null
    order by spotify_uri, occurred_at desc
  ) s
  where s.event_type = 'liked';
$$;

comment on function public.user_liked_track_ids(uuid) is
  'Kullanıcının ŞU AN beğenili şarkıları. Olay tablosundan son duruma indirger '
  '(liked → unliked → liked zinciri doğru çözülür).';

-- ─────────────────────────────────────────────────────────────────────────────
-- A2 — "Beğenilen Şarkılar" oto-playlist (sayfalanabilir, DB-taraflı sıralı)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.liked_songs_page(
  p_user_id uuid,
  p_limit int default 50,
  p_offset int default 0,
  p_sort text default 'liked_desc'   -- liked_desc | liked_asc | plays_desc | title_asc
)
returns table(
  track_id uuid,
  spotify_id text,
  title text,
  artist_name text,
  image_url text,
  liked_at timestamptz,
  play_count bigint,
  total_count bigint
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
  with liked as (
    select * from public.user_liked_track_ids(p_user_id)
  ),
  joined as (
    select
      t.id                as track_id,
      l.spotify_id,
      t.title,
      coalesce(t.artists[1], '') as artist_name,
      t.image_url,
      l.liked_at,
      coalesce(pc.n, 0)   as play_count
    from liked l
    join public.tracks t on t.spotify_id = l.spotify_id
    left join (
      select t2.spotify_id as sid, count(*) as n
      from public.play_events pe
      join public.tracks t2 on t2.id = pe.track_id
      where pe.user_id = p_user_id and t2.spotify_id is not null
      group by t2.spotify_id
    ) pc on pc.sid = l.spotify_id
  ),
  counted as (select count(*) as total from joined)
  select j.track_id, j.spotify_id, j.title, j.artist_name, j.image_url,
         j.liked_at, j.play_count, c.total
  from joined j cross join counted c
  order by
    -- Sıralama DB'de: istemci 2.661 satırı hiç görmez (§4.3).
    case when p_sort = 'liked_desc' then j.liked_at end desc nulls last,
    case when p_sort = 'liked_asc'  then j.liked_at end asc  nulls last,
    case when p_sort = 'plays_desc' then j.play_count end desc nulls last,
    case when p_sort = 'title_asc'  then j.title end asc nulls last,
    j.liked_at desc nulls last
  limit greatest(p_limit, 1)
  offset greatest(p_offset, 0);
end;
$$;

comment on function public.liked_songs_page(uuid, int, int, text) is
  'A2 — Beğenilen Şarkılar, DB-taraflı sıralı + sayfalı. total_count her satırda '
  'döner (ayrı COUNT turu gerekmesin).';

-- ─────────────────────────────────────────────────────────────────────────────
-- A4 — Keşif listeleri: "Gözden Kaçırdıkların" · "Tozlu Raflar"
-- ─────────────────────────────────────────────────────────────────────────────
-- p_bucket:
--   'overlooked' → beğenilmemiş ama ÇOK dinlenmiş (eşik p_min_plays)
--   'dusty'      → beğenilmiş ama neredeyse hiç çalınmamış (≤ p_max_plays)
--   'nostalgia'  → beğenilmiş ama p_stale_days'tir dinlenmemiş
--
-- Eşikler PARAMETRE — koda gömülü sayı yok. Tek kullanıcıdan kalibre edilen
-- bir eşiği sabitlemek, ikinci kullanıcı gelince sessizce yanlış olurdu.
create or replace function public.discovery_bucket_page(
  p_user_id uuid,
  p_bucket text,
  p_limit int default 50,
  p_offset int default 0,
  p_min_plays int default 20,
  p_max_plays int default 2,
  p_stale_days int default 365
)
returns table(
  track_id uuid,
  spotify_id text,
  title text,
  artist_name text,
  image_url text,
  play_count bigint,
  last_played_at timestamptz,
  liked_at timestamptz,
  total_count bigint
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

  if p_bucket not in ('overlooked', 'dusty', 'nostalgia') then
    raise exception 'gecersiz bucket: %', p_bucket;
  end if;

  return query
  with liked as (
    select * from public.user_liked_track_ids(p_user_id)
  ),
  plays as (
    select t.spotify_id as sid, count(*) as n, max(pe.played_at) as last_at
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id and t.spotify_id is not null
    group by t.spotify_id
  ),
  picked as (
    -- Gözden Kaçırdıkların: çok dinlenmiş AMA beğenilmemiş.
    select t.id as track_id, t.spotify_id, t.title, coalesce(t.artists[1], '') as artist_name, t.image_url,
           p.n as play_count, p.last_at as last_played_at,
           null::timestamptz as liked_at
    from plays p
    join public.tracks t on t.spotify_id = p.sid
    where p_bucket = 'overlooked'
      and p.n >= p_min_plays
      and not exists (select 1 from liked l where l.spotify_id = p.sid)

    union all

    -- Tozlu Raflar: beğenilmiş ama neredeyse hiç çalınmamış.
    -- LEFT JOIN: hiç çalınmamış olanlar da girer (coalesce 0 ≤ eşik).
    select t.id, t.spotify_id, t.title, coalesce(t.artists[1], ''), t.image_url,
           coalesce(p.n, 0), p.last_at, l.liked_at
    from liked l
    join public.tracks t on t.spotify_id = l.spotify_id
    left join plays p on p.sid = l.spotify_id
    where p_bucket = 'dusty'
      and coalesce(p.n, 0) <= p_max_plays

    union all

    -- Nostalji: beğenilmiş ama uzun süredir dinlenmemiş.
    select t.id, t.spotify_id, t.title, coalesce(t.artists[1], ''), t.image_url,
           coalesce(p.n, 0), p.last_at, l.liked_at
    from liked l
    join public.tracks t on t.spotify_id = l.spotify_id
    left join plays p on p.sid = l.spotify_id
    where p_bucket = 'nostalgia'
      and (p.last_at is null or p.last_at < now() - make_interval(days => p_stale_days))
  ),
  counted as (select count(*) as total from picked)
  select pk.track_id, pk.spotify_id, pk.title, pk.artist_name, pk.image_url,
         pk.play_count, pk.last_played_at, pk.liked_at, c.total
  from picked pk cross join counted c
  order by
    -- Her kova kendi anlamlı sırasıyla gelir: "gözden kaçan" en çok dinlenen
    -- önce (en utandırıcı olan), "tozlu"da en eski beğeni önce.
    case when p_bucket = 'overlooked' then pk.play_count end desc nulls last,
    case when p_bucket <> 'overlooked' then pk.liked_at end asc nulls last,
    pk.title asc
  limit greatest(p_limit, 1)
  offset greatest(p_offset, 0);
end;
$$;

comment on function public.discovery_bucket_page(uuid, text, int, int, int, int, int) is
  'A4 — Keşif kovaları (overlooked/dusty/nostalgia). Eşikler parametre: tek '
  'kullanıcıdan kalibre edilen sayı koda gömülmez.';

grant execute on function public.user_liked_track_ids(uuid) to authenticated, service_role;
grant execute on function public.liked_songs_page(uuid, int, int, text) to authenticated, service_role;
grant execute on function public.discovery_bucket_page(uuid, text, int, int, int, int, int) to authenticated, service_role;
