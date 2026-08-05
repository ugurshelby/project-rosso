-- 0221 — Kat-1 görsel adayları: kuyruk artık PAKETLERİN İÇİ (plan 08 §4).
--
-- ── Sorun (ÖLÇÜLDÜ 2026-08-05 gece) ────────────────────────────────────────
-- Plan 08 kör dolguyu kaldırdı (doğru karar: 26.090 track'lik kuyrukta
-- dolaşıp ceza yiyordu). Ama yerine **Kat-1 dolumu konmadı**. Sonuç:
--
--   user_period_pkg top_tracks  doluluk: %76 / %78 / %100  (hedef ≥%95)
--   user_period_pkg top_artists doluluk: %86 / %88 / %98
--   eksik: 23 benzersiz track + 14 sanatçı
--   23 track'in HEPSİNİN spotify_id'si var → çekilebilir, kimse çekmiyor
--
-- `cover_backfill` cron'u 4 Ağustos'tan beri hiç iş üretmedi (son 8 turun
-- tamamı `blocked`). Yani boşluk kapanmıyor, sadece kimse bakmıyordu.
--
-- ── Çözüm ──────────────────────────────────────────────────────────────────
-- Aynı runner'lar, DAR kuyruk. Bu RPC'ler `cover_backfill_candidates` ve
-- `artist_image_backfill_candidates` ile **birebir aynı dönüş şeklini**
-- korur (id/spotify_id · id/name/bridge_track_spotify_id) — runner kodu
-- değişmeden aday kaynağını değiştirebiliyoruz.
--
-- Fark: kuyruk 26.090 satır değil, YALNIZ kullanıcının paketinde duran ve
-- görseli eksik olan içerik. Ölçülen boyut: 23 + 14 = 37 istek ≈ 10 saniye.
-- Kör dolgunun günlerce yapamadığı işi tek turda bitirir.
--
-- ⚠ Sanatçı tarafında `artists.spotify_id` SÜTUNU YOK (ölçüldü) — sanatçı
-- görseli ancak bir şarkısı üzerinden bulunur. Mevcut RPC'nin `bridge_track`
-- deseni aynen korundu; kendi yöntemimi uydurmuyorum.

-- ── Track: paketlerde duran, görseli eksik olanlar ──────────────────────────
create or replace function public.paket_gorsel_adaylari_track(
  p_limit integer default 100
)
returns table (id uuid, spotify_id text)
language sql
stable
security definer
set search_path = public
as $function$
  with paket_track as (
    -- Dashboard "en çok dinlenen" listesi
    select distinct (e->>'track_id')::uuid as track_id
    from public.user_period_pkg, lateral jsonb_array_elements(payload->'top_tracks') e
    where e->>'track_id' is not null
    union
    -- Journey kapakları (yıl yıl yolculuk).
    -- ⚠ `payload` bir DİZİ DEĞİL, tek nesne: `{year, covers[]}` — satır başına
    -- bir yıl (ölçüldü, ilk yazdığım `jsonb_array_elements(payload)` hatalıydı).
    select distinct (c->>'track_id')::uuid
    from public.journey_year_pkg,
         lateral jsonb_array_elements(coalesce(payload->'covers', '[]'::jsonb)) c
    where c->>'track_id' is not null
  )
  select t.id, t.spotify_id
  from paket_track p
  join public.tracks t on t.id = p.track_id
  where t.image_url is null
    and t.spotify_id is not null
  order by t.id
  limit greatest(1, least(500, p_limit));
$function$;

comment on function public.paket_gorsel_adaylari_track(integer) is
  'Kat-1 (plan 08): yalniz PAKETLERDE duran, gorseli eksik track''ler. '
  'cover_backfill_candidates ile ayni donus sekli — runner degismeden kullanilir.';

grant execute on function public.paket_gorsel_adaylari_track(integer) to service_role;

-- ── Sanatçı: paketlerde duran, görseli eksik olanlar ────────────────────────
create or replace function public.paket_gorsel_adaylari_sanatci(
  p_limit integer default 100
)
returns table (id uuid, name text, bridge_track_spotify_id text)
language sql
stable
security definer
set search_path = public
as $function$
  with paket_sanatci as (
    select distinct e->>'artist_name' as ad
    from public.user_period_pkg, lateral jsonb_array_elements(payload->'top_artists') e
    where nullif(e->>'artist_name', '') is not null
  )
  select
    a.id,
    a.name,
    -- Sanatçının Spotify kimliği yok; bir şarkısı üzerinden köprü kurulur
    -- (mevcut artist_image_backfill_candidates deseni).
    (select t.spotify_id
       from public.tracks t
      where t.spotify_id is not null
        and a.name = any(t.artists)
      order by t.id
      limit 1) as bridge_track_spotify_id
  from paket_sanatci p
  join public.artists a on a.name = p.ad
  where a.image_url is null
  order by a.id
  limit greatest(1, least(500, p_limit));
$function$;

comment on function public.paket_gorsel_adaylari_sanatci(integer) is
  'Kat-1 (plan 08): yalniz PAKETLERDE duran, gorseli eksik sanatcilar. '
  'artist_image_backfill_candidates ile ayni donus sekli.';

grant execute on function public.paket_gorsel_adaylari_sanatci(integer) to service_role;
