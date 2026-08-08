-- ============================================================================
-- 0217 — `liked_sync_diff`: beğeni tazelemesinin farkını DB'de hesapla
-- ============================================================================
-- Beğeniler Account Data ZIP'inden geliyordu; ZIP bir fotoğraf. ZIP tarihinden
-- sonra Spotify'da beğenilen hiçbir şey Rosso'ya gelmiyordu. Tazeleme işi
-- Spotify'ın canlı listesiyle bizim kaydımızı karşılaştırıp FARKI yazacak.
--
-- ⚠ NEDEN RPC, NEDEN İSTEMCİDE KARŞILAŞTIRMA DEĞİL (CLAUDE.md §4.3):
-- Karşılaştırmanın bir yanı `user_liked_track_ids(...)` çıktısı — canlıda
-- **2.661 satır**. Supabase REST bu boyutta **sessizce 1.000'e kırpar**.
-- ÖLÇÜLDÜ (2026-08-05): RPC'yi REST üzerinden çağırınca 1.000 satır döndü,
-- DB'de sayınca 2.661. Kırpılmış listeyle çalışılsaydı 1.661 şarkı "yeni
-- beğeni" sanılıp mükerrer olay yazılacak, `unliked` tarafı da yanlış
-- kararlar üretecekti. Hata VERMEZ — sessizce yanlış sonuç verir.
--
-- Bu fonksiyon Spotify'ın id listesini parametre alır ve **iki yönlü farkı**
-- DB tarafında çıkarır; istemciye yalnız değişenler döner (tipik olarak
-- birkaç düzine satır).
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız `create or replace function`. Tablo/veri DEĞİŞMİYOR. İdempotent.
-- ============================================================================

create or replace function public.liked_sync_diff(
  p_user_id     uuid,
  -- Spotify'da ŞU AN beğenili olan track id'leri (uri değil, çıplak id).
  p_spotify_ids text[]
)
returns table (
  spotify_id text,
  -- 'add'    → Spotify'da var, bizde yok  → `liked` olayı yazılacak
  -- 'remove' → bizde var, Spotify'da yok  → `unliked` olayı yazılacak
  action     text,
  -- Şarkı `tracks` katalogunda var mı? Yoksa çağıran katalog kaydı açmalı,
  -- yoksa beğeni sayıya girer ama LİSTEDE GÖRÜNMEZ (`liked_songs_page`
  -- join yapıyor — ölçüldü: 11 şarkı böyleydi).
  in_catalog boolean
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
  )
  -- Spotify'da var, bizde YOK
  select s.spotify_id,
         'add'::text,
         exists (select 1 from public.tracks t where t.spotify_id = s.spotify_id)
  from spotifyde s
  where not exists (select 1 from bizim b where b.spotify_id = s.spotify_id)

  union all

  -- Bizde var, Spotify'da YOK
  select b.spotify_id,
         'remove'::text,
         true  -- zaten bizde olan bir beğeninin katalog durumu ilgisiz
  from bizim b
  where not exists (select 1 from spotifyde s where s.spotify_id = b.spotify_id);
$function$;

comment on function public.liked_sync_diff(uuid, text[]) is
  'Begeni tazeleme farki. Karsilastirma DB TARAFINDA: user_liked_track_ids 2.661 satir donuyor, Supabase REST 1000''de sessizce kirpiyor (CLAUDE.md 4.3, olculdu 2026-08-05). Istemciye yalniz degisenler doner.';

grant execute on function public.liked_sync_diff(uuid, text[]) to authenticated, service_role;
