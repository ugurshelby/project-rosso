-- 0279 — Parametreli playlist üretimi (P4.2)
--
-- Efendim'in tarifi (2026-08-14): `/playlists/create` kullanıcının DB'deki
-- kendi verisinden PARAMETRE VEREREK liste üretmesini sağlamalı —
-- tür seçimi · sanatçı seçimi · zaman aralığı · şarkı sayısı ·
-- "çalma sayısı mı süre mi".
--
-- Mevcut `get_top_tracks_for_rule` yalnız tarih + sayı biliyor; tür ve sanatçı
-- süzgeci yok. Bu fonksiyon onun yanına gelir (onu DEĞİŞTİRMEZ — otomasyon
-- motoru ve worker o imzayı kullanıyor).
--
-- Panellerin listeleyeceği seçenekler için iki yardımcı da burada:
-- kullanıcının KENDİ türleri ve KENDİ sanatçıları (tüm katalog değil —
-- kullanıcı dinlemediği bir türü seçemez, boş liste üretmesin).

/**
 * Kullanıcının dinlediği türler (çok dinlenenden aza).
 * Panelde gösterilir; sayı kullanıcıya "bu tür bende ne kadar var" der.
 */
create or replace function public.kullanici_turleri(p_user_id uuid)
returns table (genre text, play_count bigint)
language sql
stable
security definer
set search_path to 'public'
as $$
  select g.genre, count(*)::bigint as play_count
  from public.play_events pe
  join public.tracks tr on tr.id = pe.track_id
  cross join lateral unnest(coalesce(tr.genres, array[]::text[])) as g(genre)
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
    and pe.incognito_mode = false
    and g.genre is not null and g.genre <> ''
  group by g.genre
  order by count(*) desc
  limit 100;
$$;

revoke all on function public.kullanici_turleri(uuid) from public, anon;
grant execute on function public.kullanici_turleri(uuid) to authenticated, service_role;

/**
 * Kullanıcının dinlediği sanatçılar (çok dinlenenden aza).
 * `tracks.artists` dizisinin İLK elemanı = ana sanatçı (aynı kural
 * `get_top_tracks_for_rule`'da da kullanılıyor).
 */
create or replace function public.kullanici_sanatcilari(p_user_id uuid)
returns table (artist text, play_count bigint)
language sql
stable
security definer
set search_path to 'public'
as $$
  select tr.artists[1] as artist, count(*)::bigint as play_count
  from public.play_events pe
  join public.tracks tr on tr.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
    and pe.incognito_mode = false
    and array_length(tr.artists, 1) > 0
    and tr.artists[1] is not null and tr.artists[1] <> ''
  group by tr.artists[1]
  order by count(*) desc
  limit 300;
$$;

revoke all on function public.kullanici_sanatcilari(uuid) from public, anon;
grant execute on function public.kullanici_sanatcilari(uuid) to authenticated, service_role;

/**
 * Parametreli şarkı seçimi — `/playlists/create` motorunun kalbi.
 *
 * Süzgeçler BOŞ/NULL geçilirse uygulanmaz ("hepsi" demek):
 *   p_genres   → yalnız bu türlerden şarkılar (tracks.genres ile kesişim)
 *   p_artists  → yalnız bu ana sanatçılardan
 *   p_sort_by  → 'plays' (çalma sayısı) | 'duration' (toplam süre)
 *
 * ⚠ Kimlik guard'ı ve incognito filtresi `get_top_tracks_for_rule` ile
 *   BİREBİR aynı — iki üretim yolu farklı gizlilik davranışı göstermemeli.
 */
create or replace function public.parametreli_top_tracks(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 50,
  p_genres text[] default null,
  p_artists text[] default null,
  p_sort_by text default 'plays'
)
returns table (
  track_id uuid,
  raw_track_name text,
  raw_artist_name text,
  play_count bigint,
  total_ms bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    pe.track_id,
    tr.title as raw_track_name,
    (case when array_length(tr.artists, 1) > 0 then tr.artists[1] else null end) as raw_artist_name,
    count(*)::bigint as play_count,
    coalesce(sum(pe.ms_played), 0)::bigint as total_ms
  from public.play_events pe
  join public.tracks tr on tr.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
    and pe.played_at >= p_from
    and pe.played_at <= p_to
    and pe.incognito_mode = false
    and (
      p_genres is null or array_length(p_genres, 1) is null
      or coalesce(tr.genres, array[]::text[]) && p_genres
    )
    and (
      p_artists is null or array_length(p_artists, 1) is null
      or (array_length(tr.artists, 1) > 0 and tr.artists[1] = any(p_artists))
    )
  group by pe.track_id, tr.title, tr.artists
  order by
    case when p_sort_by = 'duration' then coalesce(sum(pe.ms_played), 0) end desc nulls last,
    case when p_sort_by <> 'duration' then count(*) end desc nulls last,
    coalesce(sum(pe.ms_played), 0) desc
  limit greatest(p_limit, 0);
$$;

revoke all on function public.parametreli_top_tracks(uuid, timestamptz, timestamptz, integer, text[], text[], text) from public, anon;
grant execute on function public.parametreli_top_tracks(uuid, timestamptz, timestamptz, integer, text[], text[], text) to authenticated, service_role;
