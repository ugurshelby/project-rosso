-- 0218 — `liked_sync_diff` PostgREST 1.000 satır kırpmasına takılıyordu.
--
-- ── Sorun (ÖLÇÜLDÜ 2026-08-05) ─────────────────────────────────────────────
-- 0217'deki sürüm `returns table (...)` ile SATIR KÜMESİ dönüyordu. PostgREST
-- sunucu tarafındaki `max-rows` sınırını RPC dönüşlerine de uygular:
--
--   tek bir spotify_id gönderildi  ->  dönen satır: 1000
--   action dağılımı                ->  {"add": 1, "remove": 999}
--   oysa gerçek `remove` sayısı ~2.660 olmalıydı
--
-- Sonuç: fark listesi sessizce kesiliyordu. "Tazelenemedi" uyarısının sebebi
-- buydu; ama asıl tehlike başkaydı — kırpılmış listeyle senkron sürseydi
-- kullanıcının hâlâ beğendiği ~1.660 şarkıya `unliked` olayı yazılacaktı.
-- Hata VERMEZ, sessizce veri bozar.
--
-- ⚠ Bu, 0217'nin çözdüğü hatanın İKİNCİ YÜZÜ. 0217 girdi tarafını (istemcinin
-- kırpılmış liste göndermesini) çözdü; çıktı tarafı açık kalmıştı. Ders:
-- kırpma hem OKUMADA hem DÖNÜŞTE olur — RPC'yi satır kümesi döndürmek
-- büyük sonuç kümelerinde tek başına güvenli değildir.
--
-- ── Çözüm ──────────────────────────────────────────────────────────────────
-- Fonksiyon artık **tek satır** döner; listeler `text[]` dizisi olarak taşınır.
-- Tek satır asla kırpılamaz, dizi uzunluğunun sınırı yoktur.
--
-- Sözleşme değişikliği: çağıran taraf `rows.filter(...)` yerine
-- `row.to_add` / `row.to_remove` / `row.catalog_missing` dizilerini okur.
-- (`docs/reference/teknik-mimari-referansi.md` — RPC sözleşmesi tahmin
-- edilmez, burada AÇIKÇA yazılıdır.)

drop function if exists public.liked_sync_diff(uuid, text[]);

create or replace function public.liked_sync_diff(
  p_user_id uuid,
  p_spotify_ids text[]
)
returns table (
  -- Rosso'da yok, Spotify'da var -> `liked` olayı yazılacak
  to_add text[],
  -- Rosso'da var, Spotify'da yok -> `unliked` olayı yazılacak
  to_remove text[],
  -- `to_add` içinden `tracks` katalogunda karşılığı OLMAYANLAR.
  -- Katalogda açılmazsa beğeni sayıya girer ama listede görünmez
  -- (`liked_songs_page` join yapıyor).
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
    select s.spotify_id,
           exists (select 1 from public.tracks t where t.spotify_id = s.spotify_id) as in_catalog
    from spotifyde s
    where not exists (select 1 from bizim b where b.spotify_id = s.spotify_id)
  ),
  cikarilacak as (
    select b.spotify_id
    from bizim b
    where not exists (select 1 from spotifyde s where s.spotify_id = b.spotify_id)
  )
  select
    coalesce((select array_agg(spotify_id) from eklenecek), '{}')::text[],
    coalesce((select array_agg(spotify_id) from cikarilacak), '{}')::text[],
    coalesce((select array_agg(spotify_id) from eklenecek where not in_catalog), '{}')::text[];
$function$;

comment on function public.liked_sync_diff(uuid, text[]) is
  'Beğeni senkron farkı. TEK SATIR + dizi döner — satır kümesi dönseydi '
  'PostgREST 1.000''de kırpar ve fark sessizce eksik kalırdı (0218).';

grant execute on function public.liked_sync_diff(uuid, text[]) to authenticated, service_role;
