-- ============================================================
-- 0125_journey_covers_image_url.sql
-- Journey kapakları "tak diye" gelsin — lazy loading kaldırılıyor.
--
-- Efendim (2026-07-21): "Evet recap geliyor ama journey yavaş; journey'de de
-- tak diye gelmeli, lazy olmamalı."
--
-- SORUN: `get_journey_year_covers` yalnız (track_id, title, artist, spotify_id,
-- plays) döndürüyordu. Kalıcı Storage kopyamız `tracks.image_url` payload'da
-- YOKTU, bu yüzden arayüz her kapak için `CoverArt` bileşenini kullanıyor,
-- o da IntersectionObserver ile görüntü alanına girince `/api/images/...`
-- çağırıyordu. Yıl başına 20 kapak → 20 gecikmeli istek → "yavaş" hissi.
--
-- ÇÖZÜM: image_url'i RPC'ye ekle. Veri zaten tabloda; ek istek YOK, ek
-- Spotify çağrısı YOK — yalnızca sunucuda hazır gönderiliyor. Recap'te
-- uygulanan "payload'a dondur" deseninin aynısı.
--
-- ⚠ spotify_id filtresi KORUNUYOR: image_url henüz boş olan satırlar da
-- gelmeye devam eder (kapağı sonradan dolar), ama boş kutu gösterilmez —
-- arayüz image_url yoksa mevcut fallback ikonunu basar.
-- ============================================================

-- Dönüş tipine yeni sütun ekleniyor; Postgres CREATE OR REPLACE ile OUT
-- parametre değişimine izin vermiyor → önce düşür, sonra yeniden kur.
-- (Aradaki milisaniyelerde çağrı gelirse hata alır; Journey kritik yol
-- değil ve migration tek işlemde koşuyor.)
drop function if exists public.get_journey_year_covers(uuid, int, int);

create function public.get_journey_year_covers(
  p_user_id uuid,
  p_year    int,
  p_limit   int default 20
)
returns table (
  track_id   uuid,
  title      text,
  artist     text,
  spotify_id text,
  image_url  text,
  plays      bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  )
  select t.id, t.title, t.artists[1], t.spotify_id, t.image_url, count(*) as plays
  from public.play_events pe
    join public.tracks t on t.id = pe.track_id, guard
  where pe.user_id = p_user_id
    and pe.played_at >= make_date(p_year, 1, 1)
    and pe.played_at <  make_date(p_year + 1, 1, 1)
    and t.spotify_id is not null   -- kapağı ÇEKİLEBİLİR olanlar
  group by t.id, t.title, t.artists, t.spotify_id, t.image_url
  order by plays desc
  limit greatest(1, least(p_limit, 60));
$$;

comment on function public.get_journey_year_covers is
  'JOURNEY-2: bir yılın en çok dinlenen şarkılarının GERÇEK kapakları. 0125: image_url eklendi — kapaklar sunucudan hazır gelir, arayüz lazy istek atmaz (Efendim: "journey de tak diye gelmeli").';

grant execute on function public.get_journey_year_covers(uuid, int, int) to authenticated, service_role;


-- ── "Bugün" kartı da aynı sebeple lazy'ydi ──────────────────────────────────
-- get_journey_last_played track_id döndürüyor ama image_url döndürmüyordu →
-- o tek kapak da ayrı bir /api/images isteği atıyordu. Aynı düzeltme.
drop function if exists public.get_journey_last_played(uuid);

create function public.get_journey_last_played(p_user_id uuid)
returns table (track_id uuid, title text, artist text, image_url text, played_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select t.id, t.title, t.artists[1] as artist, t.image_url, pe.played_at
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  order by pe.played_at desc
  limit 1;
$$;

comment on function public.get_journey_last_played is
  'JOURNEY "Bugün" kartı (0088): en son dinlenen şarkı, cache YOK. 0125: image_url eklendi — kapak sunucudan hazır gelir, lazy istek yok.';

grant execute on function public.get_journey_last_played(uuid) to authenticated, service_role;
