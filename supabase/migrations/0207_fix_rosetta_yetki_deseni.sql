-- ============================================================================
-- 0207 — Rosetta yetki kontrolü: TEK desene çekildi (forward-fix)
-- ============================================================================
-- SORUN (canlıda ölçüldü, 2026-08-04):
--   0206'nın iki fonksiyonu satır DÖNDÜRMÜYORDU (`icerik: 0` — oysa listede
--   52 satır var, sahiplik doğru).
--
-- KÖK NEDEN: iki farklı yetki deseni kullanılmıştı.
--   0205 `rosetta_workshop_playlists`:
--       `case when p_user_id is distinct from auth.uid() and auth.role() <> ...`
--   0206 `rosetta_playlist_tracks` / `_offenders`:
--       `and (p_user_id is not distinct from auth.uid() or auth.role() = 'service_role')`
--
--   İkincisi `auth.role()` NULL olduğunda çöker: `null = 'service_role'` →
--   NULL, `false or null` → NULL, WHERE NULL → satır ELENİR. Yani fonksiyon
--   hata vermez, sessizce BOŞ döner — en kötü hata türü.
--
-- ⚠ Bu, 0196-0204'teki `raise exception 'forbidden'` deseniyle de tutarsızdı.
-- Üç farklı desen aynı kod tabanında yaşıyordu.
--
-- ── ÇÖZÜM: tek desen, açıkça HATA fırlatan ────────────────────────────────
-- `language sql` fonksiyonda `raise` kullanılamaz → ikisi `plpgsql`'e çevrildi.
-- Sessiz boş dönmektense açık hata: çağıran taraf farkı anlar, kullanıcı
-- "liste boş" sanmaz.
--
-- ⚠ RLS zaten ikinci savunma hattı. Bu kontrol `security definer`in RLS'i
-- atlamasına karşı ilk hat.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız `create or replace function`. Tablo/veri DEĞİŞMİYOR. İdempotent.
-- ============================================================================

create or replace function public.rosetta_playlist_tracks(
  p_user_id     uuid,
  p_playlist_id uuid
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  image_url    text,
  duration_ms  integer,
  track_pos    integer,
  decision     text,
  synced_at    timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  -- ⚠ `coalesce`: auth.role() NULL olabilir (servis bağlantısı). Doğrudan
  -- karşılaştırma NULL üretir ve koşul sessizce başarısız olur.
  if p_user_id is distinct from auth.uid()
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select t.id, t.title,
         case when array_length(t.artists,1) > 0 then t.artists[1] else null end,
         t.image_url, t.duration_ms, pt.position,
         d.decision, d.synced_at
  from public.playlist_tracks pt
  join public.tracks t on t.id = pt.track_id
  join public.playlists p on p.id = pt.playlist_id
  left join public.rosetta_track_decision d
         on d.track_id = pt.track_id
        and d.playlist_id = pt.playlist_id
        and d.user_id = p_user_id
  where pt.playlist_id = p_playlist_id
    and p.user_id = p_user_id
  order by pt.position;
end;
$function$;

comment on function public.rosetta_playlist_tracks(uuid, uuid) is
  'Rosetta atolyesi (0206, yetki fix 0207): playlist icerigi + kullanici karari. Bekci skoru BURADA hesaplanmaz - o rosetta_playlist_offenders''da. Yetkisiz cagri HATA firlatir (sessizce bos donmez).';

grant execute on function public.rosetta_playlist_tracks(uuid, uuid) to authenticated, service_role;

create or replace function public.rosetta_playlist_offenders(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 25
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  image_url    text,
  score        numeric,
  verdict      text,
  reason       text
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid()
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with aday as (
    select t.id, t.title,
           case when array_length(t.artists,1) > 0 then t.artists[1] else null end as sanatci,
           t.image_url
    from public.playlist_tracks pt
    join public.tracks t on t.id = pt.track_id
    join public.playlists p on p.id = pt.playlist_id
    where pt.playlist_id = p_playlist_id
      and p.user_id = p_user_id
      -- "Bu kalici" denmis sarki bozan sayilmaz — kullanicinin karari kazanir.
      and not exists (
        select 1 from public.rosetta_track_decision d
        where d.user_id = p_user_id and d.playlist_id = p_playlist_id
          and d.track_id = t.id and d.decision = 'keep'
      )
      -- Zaten "cikar" denmis olan tekrar sunulmaz.
      and not exists (
        select 1 from public.rosetta_track_decision d
        where d.user_id = p_user_id and d.playlist_id = p_playlist_id
          and d.track_id = t.id and d.decision = 'remove'
      )
  ),
  karar as (
    select a.*, public.rosetta_gate(p_user_id, p_playlist_id, a.id) as g
    from aday a
  )
  select k.id, k.title, k.sanatci, k.image_url,
         (k.g->>'score')::numeric,
         k.g->>'verdict',
         coalesce(k.g->'reasons'->>0, '')
  from karar k
  -- `unknown` DISARIDA: bekci karar veremediginde bu "bozuyor" demek DEGIL.
  where k.g->>'verdict' in ('rejected','weak')
  order by (k.g->>'score')::numeric nulls last
  limit greatest(p_limit, 1);
end;
$function$;

comment on function public.rosetta_playlist_offenders(uuid, uuid, integer) is
  'Rosetta atolyesi (0206, yetki fix 0207): listenin havasini bozan sarkilar (bekci rejected|weak). keep isaretli sarki ASLA donmez - burada ZORLANIR. unknown DISARIDA. Yetkisiz cagri HATA firlatir.';

grant execute on function public.rosetta_playlist_offenders(uuid, uuid, integer) to authenticated, service_role;

-- ── Aynı hata `rosetta_pending_sync`'te de var (0205) ──────────────────────
create or replace function public.rosetta_pending_sync(
  p_user_id     uuid,
  p_playlist_id uuid
)
returns table (
  track_id           uuid,
  spotify_track_id   text,
  title              text,
  artist_name        text,
  decision           text
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid()
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select t.id, t.spotify_id, t.title,
         case when array_length(t.artists,1) > 0 then t.artists[1] else null end,
         d.decision
  from public.rosetta_track_decision d
  join public.tracks t on t.id = d.track_id
  where d.user_id = p_user_id
    and d.playlist_id = p_playlist_id
    and d.decision in ('remove','add')
    and d.synced_at is null
  order by d.decision, t.title;
end;
$function$;

comment on function public.rosetta_pending_sync(uuid, uuid) is
  'Rosetta atolyesi (0205, yetki fix 0207): Spotify senkronunu bekleyen sarkilar - IKI YONLU (add + remove). spotify_id doner; NULL ise senkronlanamaz, cagiran kullaniciya SOYLEMELI. Yetkisiz cagri HATA firlatir.';

grant execute on function public.rosetta_pending_sync(uuid, uuid) to authenticated, service_role;
