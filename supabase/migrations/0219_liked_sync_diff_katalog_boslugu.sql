-- 0219 — `catalog_missing` yalnızca YENİ beğenileri kapsıyordu; eski beğeniler
-- katalogsuz kalıyor ve listede GÖRÜNMÜYORDU.
--
-- ── Sorun (ÖLÇÜLDÜ 2026-08-05) ─────────────────────────────────────────────
-- Senkron sonrası sayılar tutmadı:
--
--   user_liked_track_ids (gerçek beğeni)  -> 2.697   = Spotify ✅
--   liked_songs_page      (listede görünen) -> 2.686  ❌ 11 eksik
--   katalogda karşılığı olmayan            -> 11
--
-- 11'inin de `liked_at` damgası 19 Temmuz ZIP'i. Yani ZIP beğeniyi getirmiş
-- ama `tracks` katalogunda karşılık açılmamış. `liked_songs_page` RPC'si
-- `tracks` ile JOIN yaptığı için bu şarkılar sayıya girer, LİSTEDE ÇIKMAZ.
--
-- 0218'deki `catalog_missing` bunları YAKALAYAMAZ çünkü yalnızca `to_add`
-- (Rosso'da olmayan yeni beğeniler) içinden hesaplanıyordu. Bu 11 şarkı
-- Spotify'da da Rosso'da da beğenili → farka hiç girmiyor → katalog boşluğu
-- her senkronda hayatta kalıyordu. Sessiz, kalıcı bir kör nokta.
--
-- ── Çözüm ──────────────────────────────────────────────────────────────────
-- `catalog_missing` artık **Spotify'daki tüm beğeniler** üzerinden hesaplanır:
-- yeni eklenen + zaten beğenili olan, hangisi katalogsuzsa hepsi döner.
-- Senkron zaten Spotify yanıtındaki şarkı verisini elinde tutuyor, bu yüzden
-- ek API isteği GEREKMEZ — yalnız daha geniş bir liste doldurulur.
--
-- ⚠ `to_add` / `to_remove` sözleşmesi DEĞİŞMEDİ; sadece `catalog_missing`
-- genişledi. Çağıran taraf bu diziyi zaten "katalogda aç" olarak kullanıyor.

create or replace function public.liked_sync_diff(
  p_user_id uuid,
  p_spotify_ids text[]
)
returns table (
  to_add text[],
  to_remove text[],
  catalog_missing text[]
)
language sql
stable
security definer
set search_path = public
as $function$
  with bizim as (
    select l.spotify_id from public.user_liked_track_ids(p_user_id) l
  ),
  spotifyde as (
    select distinct unnest(p_spotify_ids) as spotify_id
  ),
  eklenecek as (
    select s.spotify_id
    from spotifyde s
    where not exists (select 1 from bizim b where b.spotify_id = s.spotify_id)
  ),
  cikarilacak as (
    select b.spotify_id
    from bizim b
    where not exists (select 1 from spotifyde s where s.spotify_id = b.spotify_id)
  ),
  -- ★ 0219: yalnız `eklenecek` değil, Spotify'daki TÜM beğeniler taranır.
  -- Eski beğenilerin katalog boşluğu ancak böyle kapanır.
  katalogsuz as (
    select s.spotify_id
    from spotifyde s
    where not exists (select 1 from public.tracks t where t.spotify_id = s.spotify_id)
  )
  select
    coalesce((select array_agg(spotify_id) from eklenecek), '{}')::text[],
    coalesce((select array_agg(spotify_id) from cikarilacak), '{}')::text[],
    coalesce((select array_agg(spotify_id) from katalogsuz), '{}')::text[];
$function$;

comment on function public.liked_sync_diff(uuid, text[]) is
  'Beğeni senkron farkı. TEK SATIR + dizi döner (0218: satır kümesi 1.000''de '
  'kırpılıyordu). catalog_missing Spotify''daki TÜM beğenileri tarar (0219): '
  'eski beğenilerin katalog boşluğu yoksa listede görünmezdi.';

grant execute on function public.liked_sync_diff(uuid, text[]) to authenticated, service_role;
