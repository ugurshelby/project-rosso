-- 0153 — get_playlist_recommendations: 'catalog' modu (Faz 2) — YÜRÜRLÜKTEKİ HÂL
--         0152'nin başarısız "optimizasyonu" geri alındı (forward-fix, §1.8;
--         0152 dosyası silinmedi, dersi orada duruyor).
--
-- NE YAPAR
-- Efendim (2026-07-30): *"ZIP yüklemeden sadece Spotify bağlantısı varsa genel
-- katalog üstünden öneri usulü olabilir... dinleme sayısı gözükmez çünkü
-- Ferzan'ın zipi yokmuş gibi davranıyoruz."*
--
--   p_mode = 'personal' (varsayılan) → bugünkü davranış, hiç değişmedi.
--   p_mode = 'catalog'              → kullanıcının kendi play_events'i HİÇ
--                                     okunmaz. Havuz global `tracks`; skor
--                                     yalnız playlist DNA'sından. play_count=0.
--
-- SIKI YAKINLIK (catalog modunda zorunlu — gevşek filtre alakasız öneri verir,
-- keşif sayfasındaki "%99 uyumlu test profili" sorununun aynı sınıfı):
--   • zorunlu tür kesişimi (INNER JOIN dna_idf)   • dil profili yakınlığı ≤0.5
--   • dönem yakınlığı skoru düşürür               • sanatçı eşleşmesi ×2.5 ödül
--   • yabancı-tür cezası (DNA dışı tür oranı arttıkça skor düşer)
--
-- CANLI DOĞRULAMA (§1.5 — "başarılı döndü" yetmez):
-- Ferzan'ın "araba" listesi (22 şarkı, Türkçe arabesk/halk, tr_profil 0.818):
--   catalog → Aşık Veysel · Tarkan · Ahmet Kaya · Müslüm Gürses · Ahmet Şafak
--             (hepsi Türkçe, play_count=0, alakasız İngilizce pop YOK)
--   personal → Aydın Kurtoğlu 47 · Aynur Aydın 33 · karaca 11 · Mabel Matiz 14
--             (Efendim'in ekran görüntüsündeki 5 öneriyle BİREBİR aynı → regresyon yok)
--
-- PERFORMANS (ölçüldü): catalog 753 ms · personal 2.784 ms.
-- ⚠ personal'ın yavaşlığı BİZDEN ÖNCE de vardı (0151'den önce de aynı gövde).
-- Ayrı bir performans işi olarak plana yazıldı (P0.6.6) — ölçerek çözülecek,
-- 0152'de tahminle denendi ve daha kötü sonuç verdi.
--
-- §1.8: veri kaybı yok (yalnız fonksiyon gövdesi), idempotent, imza 0151 ile aynı.

CREATE OR REPLACE FUNCTION public.get_playlist_recommendations(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer DEFAULT 5,
  p_mode        text    DEFAULT 'personal'
)
RETURNS TABLE(track_id uuid, title text, artists text[], album text, spotify_id text, genres text[], play_count integer, score numeric, reason text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  owned as (
    select pl.id, pl.user_id
    from public.playlists pl, guard
    where pl.id = p_playlist_id and pl.user_id = p_user_id
  ),
  -- Playlist KARAKTER profili: ortalama dönem, baskın saat, dil oranı.
  -- catalog modunda play_events JOIN'i kapanır → baskin_saat NULL olur ve
  -- skorda kullanılmaz; ort_yil + tr_profil listenin KENDİ şarkılarından gelir.
  prof as (
    select
      avg(t.release_year) as ort_yil,
      mode() within group (order by extract(hour from pe.played_at at time zone 'Europe/Istanbul')) as baskin_saat,
      avg(case when t.title ~ '[şğıİöüçŞĞÖÜÇ]' or t.artists[1] ~ '[şğıİöüçŞĞÖÜÇ]' then 1.0 else 0.0 end) as tr_profil
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks t on t.id = pt.track_id
      left join public.play_events pe
        on pe.track_id = t.id and pe.user_id = o.user_id and p_mode <> 'catalog'
  ),
  -- Tür DNA'sı — baskınlık² ile ağırlıklı (gürültü türleri zayıflar).
  dna_raw as (
    select unnest(t.genres) as g, count(*)::numeric as w
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks t on t.id = pt.track_id
    where t.genres is not null group by 1
  ),
  dna_tot as (select greatest(sum(w), 1) as toplam from dna_raw),
  pl_genres as (select g from dna_raw),
  dna as (select g, w * (w / (select toplam from dna_tot)) as w from dna_raw),
  -- IDF referansı: personal modda kullanıcının dinledikleri; catalog modda
  -- GLOBAL katalog (kullanıcının play_events'ine hiç dokunulmaz).
  user_genre_freq as (
    select unnest(t.genres) as g, count(distinct t.id)::numeric as n
    from public.play_events pe join public.tracks t on t.id = pe.track_id, owned o
    where pe.user_id = o.user_id and t.genres is not null and p_mode <> 'catalog'
    group by 1
    union all
    select unnest(t.genres) as g, count(distinct t.id)::numeric as n
    from public.tracks t
    where t.genres is not null and p_mode = 'catalog'
    group by 1
  ),
  total_tracks as (
    select greatest(count(distinct t.id), 1)::numeric as n
    from public.play_events pe join public.tracks t on t.id = pe.track_id, owned o
    where pe.user_id = o.user_id and t.genres is not null and p_mode <> 'catalog'
    union all
    select greatest(count(distinct t.id), 1)::numeric as n
    from public.tracks t where t.genres is not null and p_mode = 'catalog'
  ),
  dna_idf as (
    select d.g, d.w * ln((select max(n) from total_tracks) / greatest(f.n, 1)) as w
    from dna d join user_genre_freq f on f.g = d.g
  ),
  pl_artists as (
    select distinct tr.artists[1] as a
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks tr on tr.id = pt.track_id
    where tr.artists[1] is not null
  ),
  -- Her sanatçının repertuar dili (şarkı-başlığı TR-karakter oranı).
  artist_tr as (
    select t.artists[1] as a,
           avg(case when t.title ~ '[şğıİöüçŞĞÖÜÇ]' then 1.0 else 0.0 end) as tr_oran
    from public.tracks t where t.artists[1] is not null group by 1
  ),
  -- 1. ÖNCELİK (personal): dinlenen, playlist'te olmayan, DNA'ya uyan şarkılar.
  -- catalog modunda bu CTE tamamen BOŞ döner — kullanıcının geçmişi okunmaz.
  loved as (
    select pe.track_id, count(*)::numeric as plays,
           mode() within group (order by extract(hour from pe.played_at at time zone 'Europe/Istanbul')) as track_saat,
           avg(case when t.duration_ms > 0 then least(pe.ms_played::numeric / t.duration_ms, 1.0) else 0.7 end) as tamamlanma
    from public.play_events pe join public.tracks t on t.id = pe.track_id, owned o
    where pe.user_id = o.user_id and p_mode <> 'catalog' group by 1
  ),
  scored_loved as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, l.plays,
      sum(d.w) * ln(1 + l.plays)
       * (1.0 / (1 + abs(coalesce(t.release_year, (select ort_yil from prof)) - (select ort_yil from prof)) / 5.0))
       * (1.0 / (1 + least(
            abs(coalesce(l.track_saat, (select baskin_saat from prof)) - (select baskin_saat from prof)),
            24 - abs(coalesce(l.track_saat, (select baskin_saat from prof)) - (select baskin_saat from prof))
          ) / 4.0))
       * (case when t.artists[1] in (select a from pl_artists) then 2.0 else 1 end)
       * (1.0 - 0.7 * ((select count(*) from unnest(t.genres) ag where ag not in (select g from pl_genres))::numeric
                       / greatest(array_length(t.genres, 1), 1)))
       * (0.5 + l.tamamlanma)
       * (1.0 - 0.7 * abs((select tr_profil from prof) - coalesce(atr.tr_oran, (select tr_profil from prof))))
       as score,
      'loved'::text as reason
    from loved l
      join public.tracks t on t.id = l.track_id
      join dna_idf d on d.g = any(t.genres)
      left join artist_tr atr on atr.a = t.artists[1], owned o
    where t.id not in (select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id)
    group by t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, l.plays, l.track_saat, l.tamamlanma, atr.tr_oran
  ),
  -- 2. ÖNCELİK (personal): playlist top sanatçılarının hiç dinlenmemiş şarkıları.
  top_artists as (
    select tr.artists[1] as artist, count(*)::numeric as w
    from owned o
      join public.playlist_tracks pt on pt.playlist_id = o.id
      join public.tracks tr on tr.id = pt.track_id
    where array_length(tr.artists, 1) > 0 group by 1 order by w desc limit 5
  ),
  max_loved_score as (select coalesce(max(score), 0) as v from scored_loved),
  scored_discovery as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, 0::numeric as plays,
      (select v from max_loved_score) * 0.01 * ta.w as score,
      'artist_discovery'::text as reason
    from top_artists ta join public.tracks t on t.artists[1] = ta.artist, owned o
    where p_mode <> 'catalog'
      and t.id not in (select pe.track_id from public.play_events pe where pe.user_id = o.user_id and pe.track_id is not null)
      and t.id not in (select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id)
  ),
  -- 3. FAZ 2 YOLU (catalog): global katalogdan, playlist DNA'sına yakın şarkılar.
  -- Kullanıcının play_events'ine HİÇ dokunulmaz → ZIP verisi sızmaz, plays = 0.
  scored_catalog as (
    select t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, 0::numeric as plays,
      sum(d.w)
       * (1.0 / (1 + abs(coalesce(t.release_year, (select ort_yil from prof)) - (select ort_yil from prof)) / 5.0))
       * (case when t.artists[1] in (select a from pl_artists) then 2.5 else 1 end)
       * (1.0 - 0.7 * ((select count(*) from unnest(t.genres) ag where ag not in (select g from pl_genres))::numeric
                       / greatest(array_length(t.genres, 1), 1)))
       * (1.0 - 0.7 * abs((select tr_profil from prof) - coalesce(atr.tr_oran, (select tr_profil from prof))))
       as score,
      'catalog'::text as reason
    from public.tracks t
      join dna_idf d on d.g = any(t.genres)
      left join artist_tr atr on atr.a = t.artists[1], owned o
    where p_mode = 'catalog'
      and t.id not in (select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id)
      and t.title is not null
      and abs((select tr_profil from prof) - coalesce(atr.tr_oran, (select tr_profil from prof))) <= 0.5
    group by t.id, t.title, t.artists, t.album, t.spotify_id, t.genres, atr.tr_oran
  ),
  combined as (
    select * from scored_loved
    union all select * from scored_discovery
    union all select * from scored_catalog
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
$function$;

GRANT EXECUTE ON FUNCTION public.get_playlist_recommendations(uuid, uuid, integer, text)
  TO authenticated, service_role;
