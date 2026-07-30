-- 0151 — Faz 2 "canlı API deneyimi": analitik RPC'lerine kaynak süzgeci
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md §P0.6.2 + §P0.6.4
--
-- SORUN (Efendim ölçtü, 2026-07-30): P0 faz kilidi ZIP'i kapatırken canlı
-- Spotify API verisini de birlikte kapattı. `play_events.source` iki değer
-- taşıyor ama hiçbir analitik RPC bunu ayırt etmiyordu:
--     spotify_export = ZIP (Faz 3+)      api_realtime = canlı API (Faz 2)
-- Ferzan'da 124.371 ZIP + 558 API satırı var; Faz 2'de gösterilmesi gereken
-- ikinci grup, ama dashboard hiçbirini göstermiyordu.
--
-- ÇÖZÜM: her RPC'ye `p_source text DEFAULT NULL`. NULL = bugünkü davranış
-- (tüm kaynaklar) → Faz 3/4 kullanıcıları için DAVRANIŞ DEĞİŞMEZ, geriye
-- dönük tam uyumlu. Faz 2 çağrıları 'api_realtime' geçer.
--
-- Ayrıca `get_playlist_recommendations`'a `p_mode` eklenir: 'catalog' modunda
-- kullanıcının kendi dinleme geçmişi (ZIP) hiç okunmaz, öneri global
-- `tracks` kataloğundan playlist DNA'sına göre çıkar.
--
-- ⚠ NOT: bu dosyanın 5. bölümündeki `get_playlist_recommendations` gövdesi
-- ARTIK YÜRÜRLÜKTE DEĞİL. 0152'de performans denemesi yapıldı (başarısız),
-- 0153 ile buradaki hâle geri dönüldü. Yürürlükteki gövde: **0153**.
-- Diğer 4 fonksiyon (recap_* ve user_genre_primary_counts) bu dosyada geçerli.
--
-- §1.8 kontrol listesi:
--   1. VERİ kaybı YOK — tek DDL sınıfı `DROP FUNCTION`'dır ve hemen ardından
--      fonksiyon yeniden kurulur. Gerekçe: `CREATE OR REPLACE` yeni parametre
--      eklerken ESKİ imzayı silmez, ikinci bir aşırı yükleme (overload) yaratır;
--      `rpc('recap_top_tracks', {...})` çağrısı iki imzaya da uyduğu için
--      Postgres "function is not unique" hatası verir. Tablo/satır dokunulmuyor.
--   2. Idempotent — `DROP ... IF EXISTS` + `CREATE OR REPLACE`.
--   3. Numara 0151, ad işi anlatıyor.
--   4. Yan etki taraması (ölçüldü): bu 5 fonksiyonun DB'de tek imzası var,
--      hiçbir view/trigger/fonksiyon onları çağırmıyor. Çağıranlar yalnız
--      TS (`src/lib/analytics/engine.ts`, `playlists/recommendations.ts`,
--      `profile/queries.ts`, `social/profile.ts`) ve Python
--      (`worker/app/pipeline/recap_runner.py`) — hepsi İSİMLİ parametre
--      kullanıyor, DEFAULT'lu yeni alan onları bozmaz.
--   5. §1.66: SET search_path=public + GRANT authenticated/service_role.

-- Eski imzaları kaldır (overload belirsizliğini önlemek için — bkz. madde 1).
DROP FUNCTION IF EXISTS public.recap_listening_summary(uuid, timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.recap_top_tracks(uuid, timestamptz, timestamptz, integer);
DROP FUNCTION IF EXISTS public.recap_top_artists(uuid, timestamptz, timestamptz, integer);
DROP FUNCTION IF EXISTS public.user_genre_primary_counts(uuid);
DROP FUNCTION IF EXISTS public.get_playlist_recommendations(uuid, uuid, integer);

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) recap_listening_summary — kaynak süzgeci + ÖNBELLEK TUZAĞI
--
-- ⚠ Bu fonksiyon p_from IS NULL iken `user_listening_summary_cache`'ten
-- okuyor. Önbellek TÜM kaynakları topluyor → p_source verilirse önbellek
-- ATLANMALI, yoksa Faz 2'ye ZIP toplamı döner. Kritik ayrım.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_listening_summary(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_source  text        DEFAULT NULL
)
RETURNS TABLE(total_ms bigint, total_tracks bigint, total_artists bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cached public.user_listening_summary_cache%ROWTYPE;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Önbellek yolu: YALNIZ kaynak süzgeci YOKKEN geçerli (önbellek tüm
  -- kaynakları topluyor; süzgeçli sonucu temsil etmez).
  IF p_source IS NULL
     AND p_from IS NULL
     AND (p_to IS NULL OR p_to >= now() - interval '1 day') THEN
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;

    IF FOUND THEN
      total_ms      := v_cached.total_ms;
      total_tracks  := v_cached.total_tracks;
      total_artists := v_cached.total_artists;
      RETURN NEXT;
      RETURN;
    END IF;
    PERFORM public.refresh_listening_summary_cache(p_user_id);
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;
    total_ms      := COALESCE(v_cached.total_ms, 0);
    total_tracks  := COALESCE(v_cached.total_tracks, 0);
    total_artists := COALESCE(v_cached.total_artists, 0);
    RETURN NEXT;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(SUM(pe.ms_played), 0)::bigint,
    COUNT(DISTINCT pe.track_id)::bigint,
    COUNT(DISTINCT t.artists[1])::bigint
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to     IS NULL OR pe.played_at <= p_to)
    AND (p_from   IS NULL OR pe.played_at >= p_from)
    AND (p_source IS NULL OR pe.source     = p_source);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz, text)
  TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) recap_top_tracks — kaynak süzgeci
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_top_tracks(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 5,
  p_source  text        DEFAULT NULL
)
RETURNS TABLE(track_id uuid, title text, artist_name text, play_count bigint, total_ms bigint, skip_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    pe.track_id,
    t.title,
    t.artists[1]              AS artist_name,
    COUNT(*)::bigint          AS play_count,
    SUM(pe.ms_played)::bigint AS total_ms,
    0::bigint                 AS skip_count
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to     IS NULL OR pe.played_at <= p_to)
    AND (p_from   IS NULL OR pe.played_at >= p_from)
    AND (p_source IS NULL OR pe.source     = p_source)
  GROUP BY pe.track_id, t.title, t.artists[1]
  ORDER BY play_count DESC
  LIMIT p_limit;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.recap_top_tracks(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) recap_top_artists — kaynak süzgeci
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recap_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 5,
  p_source  text        DEFAULT NULL
)
RETURNS TABLE(artist_name text, play_count bigint, total_ms bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    COALESCE(t.artists[1], '(Unknown)') AS artist_name,
    COUNT(*)::bigint                    AS play_count,
    SUM(pe.ms_played)::bigint           AS total_ms
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND (p_to     IS NULL OR pe.played_at <= p_to)
    AND (p_from   IS NULL OR pe.played_at >= p_from)
    AND (p_source IS NULL OR pe.source     = p_source)
  GROUP BY t.artists[1]
  ORDER BY play_count DESC
  LIMIT p_limit;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.recap_top_artists(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) user_genre_primary_counts — kaynak süzgeci
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.user_genre_primary_counts(
  p_user_id uuid,
  p_source  text DEFAULT NULL
)
RETURNS TABLE(genre text, play_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT tr.genres[1] AS genre, count(*) AS play_count
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND tr.genres IS NOT NULL
    AND array_length(tr.genres, 1) > 0
    AND (p_source IS NULL OR pe.source = p_source)
  GROUP BY tr.genres[1]
  ORDER BY play_count DESC
  LIMIT 200;
$function$;

GRANT EXECUTE ON FUNCTION public.user_genre_primary_counts(uuid, text)
  TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5) get_playlist_recommendations — 'catalog' modu (Faz 2)
--
-- Efendim (2026-07-30): "ZIP yüklemeden sadece Spotify bağlantısı varsa genel
-- katalog üstünden öneri usulü olabilir... dinleme sayısı gözükmez çünkü
-- Ferzan'ın zipi yokmuş gibi davranıyoruz."
--
-- 'personal' (varsayılan) = bugünkü davranış, hiç değişmedi.
-- 'catalog'  = kullanıcının kendi play_events'i HİÇ okunmaz. Havuz global
--              `tracks`; skor yalnız playlist DNA'sından. play_count = 0.
--
-- ⚠ SIKI YAKINLIK ŞART: katalog üç kullanıcının dinlediklerinden oluşuyor.
-- Gevşek filtreyle Ferzan'ın arabesk listesine alakasız öneri gelir. Bu yüzden
-- catalog modunda ZORUNLU eşikler:
--   • en az bir tür kesişimi (INNER JOIN dna)  • dil profili yakınlığı ≤0.5
--   • dönem yakınlığı skoru düşürür            • sanatçı eşleşmesi ×2.5 ödül
-- ─────────────────────────────────────────────────────────────────────────────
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
  -- catalog modunda played_at/ort_dinlenme kullanılmaz ama profil aynı kalır
  -- (release_year + dil playlist'in KENDİ şarkılarından gelir, ZIP'ten değil).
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
  -- IDF referansı: personal modda kullanıcının dinledikleri, catalog modda
  -- GLOBAL katalog (kullanıcının geçmişine hiç dokunulmaz).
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
       -- dönem yakınlığı
       * (1.0 / (1 + abs(coalesce(t.release_year, (select ort_yil from prof)) - (select ort_yil from prof)) / 5.0))
       -- playlist sanatçısı ödülü (aynı sanatçının başka şarkısı güçlü sinyal)
       * (case when t.artists[1] in (select a from pl_artists) then 2.5 else 1 end)
       -- yabancı tür cezası: şarkının türleri DNA dışına çıktıkça skor düşer
       * (1.0 - 0.7 * ((select count(*) from unnest(t.genres) ag where ag not in (select g from pl_genres))::numeric
                       / greatest(array_length(t.genres, 1), 1)))
       -- dil profili yakınlığı
       * (1.0 - 0.7 * abs((select tr_profil from prof) - coalesce(atr.tr_oran, (select tr_profil from prof))))
       as score,
      'catalog'::text as reason
    from public.tracks t
      join dna_idf d on d.g = any(t.genres)          -- ZORUNLU: en az bir tür kesişimi
      left join artist_tr atr on atr.a = t.artists[1], owned o
    where p_mode = 'catalog'
      and t.id not in (select pt.track_id from public.playlist_tracks pt where pt.playlist_id = o.id)
      and t.title is not null
      -- ZORUNLU dil eşiği: arabesk listeye İngilizce pop gelmesin (ve tersi).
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
