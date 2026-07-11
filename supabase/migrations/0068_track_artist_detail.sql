-- ============================================================
-- 0068 — Track & Sanatçı detay sayfaları (FAZ UI-3)
--
-- Efendim: "her track/artist için bir detay sayfası olsa... kullanıcının o
-- track'le etkileşimi sunulur: ne kadar dinledin, ilk ne zaman keşfettin,
-- genre nedir vs."
--
-- ALBÜM SAYFASI YOK — bilinçli. Canlı ölçüm: tracks.album 0/11679 dolu,
-- duration_ms 0/11679. Albüm detay sayfası şu an BOŞ BİR KABUK olurdu.
-- Albüm adları bu yüzden tıklanabilir link de YAPILMIYOR (tıklayıp boşluk
-- görmek, link olmamasından kötüdür). Veri gelince ayrı migration'la eklenir.
--
-- Güvenlik: SECURITY DEFINER + IDOR guard — kullanıcı YALNIZ kendi dinleme
-- geçmişini görür. `authenticated` EXECUTE tutar (sayfa kendi oturumuyla çağırır),
-- `anon` kesilir. Bu, projedeki mevcut desenle aynı (0064 get_playlist_recommendations).
-- ============================================================

-- ── Track detayı ──────────────────────────────────────────────────────────
create or replace function public.get_track_detail(
  p_user_id  uuid,
  p_track_id uuid
)
returns table (
  id            uuid,
  title         text,
  artists       text[],
  genres        text[],
  spotify_id    text,
  isrc          text,
  play_count    bigint,
  total_minutes bigint,
  first_played  timestamptz,
  last_played   timestamptz,
  active_months bigint,
  playlist_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    tr.id,
    tr.title,
    tr.artists,
    tr.genres,
    tr.spotify_id,
    tr.isrc,
    count(pe.*)                                          as play_count,
    coalesce(round(sum(pe.ms_played) / 60000.0), 0)::bigint as total_minutes,
    min(pe.played_at)                                    as first_played,
    max(pe.played_at)                                    as last_played,
    count(distinct date_trunc('month', pe.played_at))    as active_months,
    (
      select count(*)
      from public.playlist_tracks pt
      join public.playlists pl on pl.id = pt.playlist_id
      where pt.track_id = tr.id and pl.user_id = p_user_id
    )                                                    as playlist_count
  from public.tracks tr
  left join public.play_events pe
    on pe.track_id = tr.id and pe.user_id = p_user_id
  where tr.id = p_track_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  group by tr.id, tr.title, tr.artists, tr.genres, tr.spotify_id, tr.isrc;
$$;

-- ── Track'in aylık dinleme ritmi (detay sayfası grafiği) ──────────────────
create or replace function public.get_track_timeline(
  p_user_id  uuid,
  p_track_id uuid
)
returns table (
  month  date,
  plays  bigint
)
language sql
security definer
set search_path = public
as $$
  select
    date_trunc('month', pe.played_at)::date as month,
    count(*)                                as plays
  from public.play_events pe
  where pe.user_id = p_user_id
    and pe.track_id = p_track_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  group by 1
  order by 1;
$$;

-- ── Sanatçı detayı ────────────────────────────────────────────────────────
-- Sanatçı bir TABLO değil; tracks.artists[1] üzerinden isimle toplanır.
-- (spotify_artist_ids canlıda 0/11679 dolu — id ile eşleştirme mümkün değil.)
create or replace function public.get_artist_detail(
  p_user_id uuid,
  p_name    text
)
returns table (
  name          text,
  genres        text[],
  play_count    bigint,
  total_minutes bigint,
  track_count   bigint,
  first_played  timestamptz,
  last_played   timestamptz,
  active_months bigint
)
language sql
security definer
set search_path = public
as $$
  select
    p_name                                               as name,
    (
      select array_agg(distinct g order by g)
      from public.tracks t2, unnest(t2.genres) g
      where t2.artists[1] = p_name and t2.genres is not null
    )                                                    as genres,
    count(pe.*)                                          as play_count,
    coalesce(round(sum(pe.ms_played) / 60000.0), 0)::bigint as total_minutes,
    count(distinct tr.id)                                as track_count,
    min(pe.played_at)                                    as first_played,
    max(pe.played_at)                                    as last_played,
    count(distinct date_trunc('month', pe.played_at))    as active_months
  from public.tracks tr
  join public.play_events pe
    on pe.track_id = tr.id and pe.user_id = p_user_id
  where tr.artists[1] = p_name
    and (p_user_id = auth.uid() or auth.role() = 'service_role');
$$;

-- ── Sanatçının en çok dinlenen şarkıları ──────────────────────────────────
create or replace function public.get_artist_top_tracks(
  p_user_id uuid,
  p_name    text,
  p_limit   int default 10
)
returns table (
  track_id   uuid,
  title      text,
  play_count bigint,
  minutes    bigint
)
language sql
security definer
set search_path = public
as $$
  select
    tr.id                                                as track_id,
    tr.title,
    count(*)                                             as play_count,
    coalesce(round(sum(pe.ms_played) / 60000.0), 0)::bigint as minutes
  from public.tracks tr
  join public.play_events pe
    on pe.track_id = tr.id and pe.user_id = p_user_id
  where tr.artists[1] = p_name
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  group by tr.id, tr.title
  order by count(*) desc
  limit greatest(least(p_limit, 50), 1);
$$;

-- ── Güvenlik: anon'u kes, authenticated'i BIRAK ───────────────────────────
-- Sayfalar kullanıcının kendi oturumuyla (createClient) çağırır → `authenticated`
-- EXECUTE tutmalı, yoksa RPC kullanıcıya kapanır. Erişim kontrolünü içerideki
-- IDOR guard yapar: (p_user_id = auth.uid() or auth.role() = 'service_role').
-- `anon` ise kesinlikle kapalı (Supabase linter 0028/0029 — oturumsuz REST
-- çağrısı hiçbir dinleme verisine ulaşamamalı).
revoke execute on function public.get_track_detail(uuid, uuid) from public, anon;
revoke execute on function public.get_track_timeline(uuid, uuid) from public, anon;
revoke execute on function public.get_artist_detail(uuid, text) from public, anon;
revoke execute on function public.get_artist_top_tracks(uuid, text, int) from public, anon;

grant execute on function public.get_track_detail(uuid, uuid) to authenticated, service_role;
grant execute on function public.get_track_timeline(uuid, uuid) to authenticated, service_role;
grant execute on function public.get_artist_detail(uuid, text) to authenticated, service_role;
grant execute on function public.get_artist_top_tracks(uuid, text, int) to authenticated, service_role;

-- ── Ek güvenlik: 0053/0062'de anon'a AÇIK kalmış iki RPC ──────────────────
-- Canlı denetimde bulundu: build_recap ve get_recap_by_label hâlâ `anon`
-- EXECUTE taşıyor. IDOR guard'ları var (auth.uid() kontrolü) ama anon'da
-- auth.uid() NULL'dur → guard NULL karşılaştırmasıyla yanlış tarafa düşebilir.
-- Yüzeyi kapatıyoruz; authenticated erişimi korunuyor.
revoke execute on function public.build_recap(uuid, text, date, date, text, text) from anon;
revoke execute on function public.get_recap_by_label(uuid, text) from anon;
