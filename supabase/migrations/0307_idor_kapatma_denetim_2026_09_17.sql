-- 0307_idor_kapatma_denetim_2026_09_17.sql
-- Kaynak: 82 SECURITY DEFINER fonksiyonun tam denetimi (2026-09-17).
-- 78'i temiz çıktı; 3 gerçek IDOR bulundu, 1'i veri kaybı seviyesinde.
--
-- Bu dosya EKLEMELİ DEĞİL (REVOKE + gövde değişimi içerir) — CLAUDE.md §5
-- uyarınca Efendim'e severity bildirildi, kritik açık olduğu için kapatılıyor.

-- ─────────────────────────────────────────────────────────────────────────
-- 1. 🔴 merge_track_into — VERİ KAYBI SEVİYESİ
--
-- Gövdede hiçbir auth.uid()/auth.role()/user_id kapsaması YOK. DELETE ve
-- UPDATE ifadeleri TÜM kullanıcıların satırlarını kapsıyor:
--   DELETE FROM play_events ... / UPDATE play_events SET track_id = ...
--   DELETE FROM playlist_tracks ... / DELETE FROM tracks WHERE id = p_loser_id
--
-- `tracks` tablosunda "herkese açık" SELECT politikası olduğu için saldırgan
-- tüm track UUID'lerini sayabilir; döngüye alınca tüm kullanıcıların dinleme
-- geçmişi ve katalog kaydı kalıcı olarak silinir. RLS `authenticated` rolüne
-- play_events/tracks üzerinde UPDATE/DELETE hakkı VERMİYOR — yani bu fonksiyon
-- o yazma yetkisinin tek yolu ve herkese açıktı.
--
-- ÇÖZÜM: yetkiyi geri al. web/worker/admin/mobile genelinde tek bir çağrı yeri
-- YOK (grep ile doğrulandı) — bu bir worker/dedup yardımcısı ve worker zaten
-- service_role ile bağlanıyor; service_role GRANT'lardan etkilenmez.
REVOKE ALL ON FUNCTION public.merge_track_into(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.merge_track_into(uuid, uuid) TO postgres, service_role;

-- ─────────────────────────────────────────────────────────────────────────
-- 2. 🔴 liked_sync_diff — başkasının tüm Beğenilen Şarkılar listesi okunabiliyordu
--
-- `liked_songs_events` RLS'i `auth.uid() = user_id` ile katı özel; ama bu
-- SECURITY DEFINER fonksiyon p_user_id'yi doğrulamadan iç yardımcıya
-- (user_liked_track_ids) geçiriyordu. `p_spotify_ids => '{}'` ile çağrılınca
-- `to_remove` kurbanın TÜM beğeni listesini döndürüyordu.
--
-- Tek çağrı yeri web/src/lib/library/sync-liked.ts:228 ve oradaki `userId`
-- zaten oturum sahibinin kendi id'si — guard mevcut akışı kırmaz.
CREATE OR REPLACE FUNCTION public.liked_sync_diff(p_user_id uuid, p_spotify_ids text[])
RETURNS TABLE(to_add text[], to_remove text[], catalog_missing text[])
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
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
  katalogsuz as (
    select s.spotify_id
    from spotifyde s
    where not exists (select 1 from public.tracks t where t.spotify_id = s.spotify_id)
  )
  select
    coalesce((select array_agg(spotify_id) from eklenecek), '{}')::text[],
    coalesce((select array_agg(spotify_id) from cikarilacak), '{}')::text[],
    coalesce((select array_agg(spotify_id) from katalogsuz), '{}')::text[];
END;
$function$;

-- ─────────────────────────────────────────────────────────────────────────
-- 3. ⚠ are_blocked — üçüncü şahısların engel grafiği sorgulanabiliyordu
--
-- Her iki uuid de çağrandan geliyordu ve hiçbir kontrol yoktu; herhangi bir
-- kullanıcı ilgisiz iki kişi için engel durumunu sorgulayabiliyordu.
--
-- Guard'ın SESSİZCE false DÖNMEMESİ önemli: false = "engelli değil" demek ve
-- bu, fonksiyonu kullanan engel kalkanlarını (send_message, get_public_*,
-- profil görünürlüğü) zayıflatırdı. Bu yüzden yetkisiz çağrı GÜRÜLTÜLÜ
-- biçimde patlar — tüm bilinen çağrılar (messages.ts:189, profile.ts:179 ve
-- iç SECURITY DEFINER çağrıları) taraflardan biri olarak auth.uid() geçiriyor,
-- dolayısıyla guard mevcut akışı kırmaz.
CREATE OR REPLACE FUNCTION public.are_blocked(a uuid, b uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  -- ⚠ NULL semantiği: `v_me NOT IN (a, b)` ifadesi v_me veya a/b NULL olduğunda
  -- TRUE değil NULL döner ve `IF NULL` tetiklenmez — yani naif yazım guard'ı
  -- sessizce devre dışı bırakırdı. Bu yüzden izin POZİTİF olarak kuruluyor:
  -- yalnızca açıkça taraflardan biri veya service_role geçebilir.
  IF NOT (
       auth.role() = 'service_role'
       OR (v_me IS NOT NULL AND (v_me = a OR v_me = b))
     ) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.blocks
    WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)
  );
END;
$function$;

-- ─────────────────────────────────────────────────────────────────────────
-- NOT — get_hidden_items BİLİNÇLİ OLARAK DEĞİŞTİRİLMEDİ.
--
-- Denetim bunu da işaretledi (başkasının gizlediği öğeler okunabiliyor), ama
-- çağrı yeri web/src/lib/social/profile.ts:266 ve orada `p_user_id`
-- BAŞKASININ profili — ziyaretçi, profil sahibinin gizlediği öğeleri UI'dan
-- filtreleyebilmek için bu listeye ihtiyaç duyuyor. Sahiplik guard'ı eklemek
-- profil görüntülemeyi kırardı.
--
-- Doğru çözüm gizli listeyi client'a HİÇ göndermemek: top-list'leri sunucu
-- tarafında filtreleyip öyle döndürmek. Bu, profil render akışının gerçek bir
-- refactor'ü — ayrı bir iş olarak ele alınmalı (bkz. denetim raporu §10).
