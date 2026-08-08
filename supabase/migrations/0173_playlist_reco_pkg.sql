-- ============================================================================
-- 0173 — `playlist_reco_pkg`: Playlist önerileri (Aşama 3 · paket #7, SON)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4 · Bulgu 6.2-A
-- Ön koşul: migration 0172 (`playlists.last_viewed_at`).
--
-- ── ⚠ ÖLÇÜM: belgenin sayısı bu kez DÜŞÜK kalmış (CLAUDE.md §6.1) ──────────
-- Belge "🔴 4400 ms (max 7933)" diyordu. Kimlikli ölçüm (2026-08-01):
--
--   1. koşum  5979 ms
--   2. koşum  6163 ms   ← SOĞUK BAŞLANGIÇ DEĞİL, kalıcı maliyet
--
-- Paket #6'da ilk ölçüm soğuk çıkmıştı (3061 → 279); burada tekrar da aynı.
-- Bu, Aşama 3'ün EN BÜYÜK tek kazancı.
--
-- ── ⚠ GECE YÜKÜ: bu paketin asıl zorluğu ──────────────────────────────────
-- Gerçek kullanıcıların playlist sayısı: **113**  (dağılım: 112 · 1 · 0)
--   Hepsi paketlenirse : 113 × ~6 sn ≈ **11 dakika**
--   Son 30 gün süzgeci : ~15 × ~6 sn ≈ **90 saniye**
--
-- ⚠ Dağılım çok dengesiz — TEK kullanıcı yükün %99'unu üretiyor. Süzgeç
-- olmadan bu paket ölçekte kırılır.
--
-- ✅ EFENDİM'İN KARARI (2026-07-31): *"yalnız son 30 günde açılanlar."*
-- `last_viewed_at IS NULL` (hiç açılmamış) → paket ÜRETİLMEZ. Kullanıcı
-- playlist'e girince damga yazılır, bir sonraki gece paketi üretilir; o ana
-- kadar "hazırlanıyor" görünür (§12.4-A). İlk ziyarette 6 sn ödemekten iyidir.
--
-- ── ⚠ MOD PARAMETRESİ: paket #4'ün `p_source` dersi ────────────────────────
-- `get_playlist_recommendations` `p_mode` alıyor ('personal' | 'catalog') ve
-- mod FAZA bağlı (`getRecommendationMode`: Faz 3+ → personal, Faz 2 → catalog).
-- İki mod FARKLI sonuç verir → gerçek anahtar `user × playlist × mode` olurdu.
--
-- Çözüm paket #4'teki gibi kapsam daraltmakla: **yalnız `personal`** paketlenir.
-- Faz 2 (`catalog`) RPC'de KALIR — o modda kullanıcının kendi geçmişi
-- okunmadığı için sorgu zaten ucuzdur ve Faz 2 kullanıcısı ZIP yükleyince
-- zaten Faz 3'e geçip paket alacaktır.
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user × playlist (yalnız son 30 günde açılanlar)
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : ❌ tam hesap (öneri skoru toplanamaz)
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- Saat dilimi          : ilgisiz (tarih penceresi yok)
-- is_test              : üret, tazeleme (cron dokunmaz)
-- KVKK                 : ON DELETE CASCADE (user_id) → purge otomatik
--                        ⚠ playlist_id de CASCADE — playlist silinirse paket gider
--
-- ⚠ incognito_mode: Kaynak RPC'nin davranışı AYNEN korunuyor (üretici onu
-- ÇAĞIRIYOR, mantığı kopyalamıyor).
--
-- ⚠ SIRA KORUNUR (`with ordinality`) — paket #6'nın 0171 dersi: kendi
-- ORDER BY'ını yazmak sırayı RPC'ninkinden ayırır ve bunu INTERSECT yakalamaz.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC DOKUNULMUYOR.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.playlist_reco_pkg (
  user_id      uuid        not null references auth.users(id) on delete cascade,
  playlist_id  uuid        not null references public.playlists(id) on delete cascade,
  -- [{track_id, title, artists, album, spotify_id, genres, play_count, reason}]
  payload      jsonb       not null,
  generated_at timestamptz not null default now(),
  primary key (user_id, playlist_id)
);

comment on table public.playlist_reco_pkg is
  'Playlist oneri paketi (migration 0173). YALNIZ personal mod + son 30 gunde acilan playlistler. Faz 2 (catalog) RPC de kalir. Tazelik: B-Gunluk.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_playlist_reco_pkg_stale
  on public.playlist_reco_pkg (generated_at);

alter table public.playlist_reco_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists playlist_reco_pkg_own_read on public.playlist_reco_pkg;
create policy playlist_reco_pkg_own_read
  on public.playlist_reco_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'yi ÇAĞIRIR (mantığı kopyalamaz) — öneri skoru/sebep kuralları
-- tek yerde kalır ve paket ile sayfa asla ayrışmaz.
create or replace function public.build_playlist_reco_pkg(
  p_user_id uuid,
  p_playlist_id uuid
)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_items jsonb;
  v_owner uuid;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- ⚠ Playlist gerçekten bu kullanıcıya mı ait? (IDOR + tutarlılık)
  select user_id into v_owner from public.playlists where id = p_playlist_id;
  if v_owner is null or v_owner <> p_user_id then
    return false;
  end if;

  -- ⚠ Limit 20 = `recommendations-action.ts`'in istediği havuz boyutu.
  -- Sayfa 5 gösterir, "yenile" havuzdan çeker; paket eksik tutarsa yenile
  -- sessizce kısırlaşır.
  -- ⚠ `order by r.ord`: RPC'nin KENDİ sırası (paket #6 / 0171 dersi).
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',   r.track_id,
             'title',      r.title,
             'artists',    r.artists,
             'album',      r.album,
             'spotify_id', r.spotify_id,
             'genres',     r.genres,
             'play_count', r.play_count,
             'reason',     r.reason)
             order by r.ord),
           '[]'::jsonb)
    into v_items
  -- ⚠ Kolon listesi RPC dönüşüyle BİREBİR olmalı (`score` dahil, `reason`dan
  -- önce gelir) — yoksa alanlar kayar ve `reason` yerine skor yazılır.
  from public.get_playlist_recommendations(p_user_id, p_playlist_id, 20, 'personal')
       with ordinality r(
         track_id, title, artists, album, spotify_id, genres, play_count,
         score, reason, ord
       );

  -- Öneri yoksa paket YAZMA: "hazırlanıyor" ile "öneri yok" ayrımı korunur.
  if jsonb_array_length(v_items) = 0 then
    return false;
  end if;

  insert into public.playlist_reco_pkg (user_id, playlist_id, payload, generated_at)
  values (p_user_id, p_playlist_id, v_items, now())
  on conflict (user_id, playlist_id) do update
    set payload      = excluded.payload,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_playlist_reco_pkg(uuid, uuid) is
  'playlist_reco_pkg uretici. get_playlist_recommendations RPC sini CAGIRIR (personal mod, limit 20) ve RPC nin KENDI SIRASINI korur. Playlist sahipligi dogrulanir. Oneri yoksa paket YAZMAZ.';

-- ── 3. Cron aday listesi ───────────────────────────────────────────────────
-- ⚠ DB tarafında (CLAUDE.md §4.3): Supabase REST ~1000 satırda sessizce kırpar.
-- Son 30 günde açılmış + gerçek kullanıcıya ait playlist'ler.
create or replace function public.playlist_reco_candidates()
returns table (user_id uuid, playlist_id uuid)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select p.user_id, p.id
  from public.playlists p
  where p.last_viewed_at is not null
    and p.last_viewed_at > now() - interval '30 days'
    and p.user_id in (select public.recap_real_user_ids())
  order by p.last_viewed_at desc;
$function$;

comment on function public.playlist_reco_candidates() is
  'playlist_reco_pkg cron aday listesi: son 30 gunde acilmis + gercek kullanici (test profilleri haric). Efendim karari 2026-07-31: 113 playlist yerine ~15 -> 11 dk yerine 90 sn.';

-- ── 4. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_playlist_reco_pkg(uuid, uuid) to authenticated, service_role;
grant execute on function public.playlist_reco_candidates()          to service_role;
grant select  on table    public.playlist_reco_pkg                   to authenticated, service_role;
