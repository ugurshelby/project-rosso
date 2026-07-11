-- FAZ 7 (B21) — Playlist öneri motoru
--
-- "Bu listeyi sevdiysen, zaten sevdiğin şu şarkılar da buraya ait."
-- Spotify'ın Album/Playlist ekranındaki "You might also like" grid'inin Rosso
-- karşılığı — ama biz keşfetmediğin şarkıyı önermiyoruz: kullanıcının KENDİ
-- dinleme geçmişinden, bu listenin DNA'sına uyan ama listede olmayanları çıkarıyoruz.
--
-- Neden bu daha dürüst: elimizde audio-feature yok, "benzer sanatçı" API'si de Dev
-- Mode'da kısıtlı. Uydurma öneri yerine kanıtlı zemin: kullanıcı bunları zaten dinledi.

create or replace function public.get_playlist_recommendations(
  p_user_id uuid,
  p_playlist_id uuid,
  p_limit int default 6
)
returns table (
  track_id uuid,
  title text,
  artists text[],
  album text,
  spotify_id text,
  genres text[],
  play_count int,
  score numeric
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    -- IDOR koruması: yalnız kendi verisi (ya da service_role).
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  owned as (
    -- Playlist gerçekten bu kullanıcının mı? Başkasının listesine öneri üretmeyiz.
    select pl.id, pl.user_id
    from public.playlists pl, guard
    where pl.id = p_playlist_id and pl.user_id = p_user_id
  ),
  -- 1) Playlist'in tür DNA'sı: her tür listede kaç kez geçiyor.
  dna as (
    select unnest(t.genres) as g, count(*)::numeric as w
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks t on t.id = pt.track_id
    where t.genres is not null
    group by 1
  ),
  -- 2) Türün AYIRT EDİCİLİĞİ (IDF). Kullanıcının her şeyinde geçen "pop" az bilgi
  --    taşır; nadir "indie rock" çok. Bu olmadan skor "en çok dinlediğin şarkı"ya
  --    çöker ve tür sinyali hiçbir şeyi ayırt etmez (canlı doğrulandı 2026-07-11).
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
  -- 3) Kullanıcının sevdikleri (çalma sayısı = sevgi kanıtı).
  loved as (
    select pe.track_id, count(*)::numeric as plays
    from public.play_events pe, owned o
    where pe.user_id = o.user_id
    group by 1
  ),
  scored as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres,
           l.plays,
           -- Tür yakınlığı × sevgi. ln() sönümlemesi: 271 kez dinlenen şarkı,
           -- 27 kez dinlenenden 10 kat değil ~2 kat öne çıksın.
           sum(d.w) * ln(1 + l.plays) as score
    from loved l
      join public.tracks t on t.id = l.track_id
      join dna_idf d on d.g = any(t.genres), owned o
    where t.id not in (
      select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id
    )
    group by t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, l.plays
  ),
  -- 4) Sanatçı çeşitliliği: bento'da aynı sanatçıyı 4 kez göstermek kötü öneri
  --    (canlı testte Dolu Kadehi Ters Tut 4 kez çıkmıştı). Sanatçı başına en iyi 1.
  ranked as (
    select s.*, row_number() over (
      partition by coalesce(s.artists[1], s.id::text) order by s.score desc
    ) as rn
    from scored s
  )
  select r.id, r.title, r.artists, r.album, r.spotify_id, r.genres,
         r.plays::int, round(r.score, 2)
  from ranked r
  where r.rn = 1
  order by r.score desc
  limit greatest(least(p_limit, 24), 1);
$$;

comment on function public.get_playlist_recommendations is
  'FAZ 7/B21: playlist DNA''sına (IDF ağırlıklı tür vektörü) uyan, kullanıcının zaten dinlediği ama listede olmayan şarkılar. Sanatçı başına 1. Boş dönebilir — o zaman UI bölümü hiç render edilmez (uydurma öneri yok).';

-- SECURITY DEFINER fonksiyonlar REST'te varsayılan olarak anon'a da açılır
-- (Supabase linter 0028). Öneriler kullanıcının kendi verisi — anon'a kapalı.
revoke execute on function public.get_playlist_recommendations(uuid, uuid, int)
  from public, anon;
grant execute on function public.get_playlist_recommendations(uuid, uuid, int)
  to authenticated, service_role;
