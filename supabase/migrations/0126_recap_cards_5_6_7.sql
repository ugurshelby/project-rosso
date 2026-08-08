-- ============================================================
-- 0126_recap_cards_5_6_7.sql
-- FAZ R1.5 — Kart 5/6/7 veri katmanı (docs/plans/01-recap-mimarisi-sifirdan.md)
--
-- ⚠ ÖLÇÜLDÜ, VARSAYILMADI (plan §5 "önce ÖLÇÜLECEK" uyarısı):
--   · discovery-by-month  → YOKTU
--   · peak day            → YOKTU
--   · user_streaks        → VAR ama GLOBAL (p_user_id tek parametre) ve
--                           tarih aralığı döndürmüyor. Kart 6 dönem-bazlı
--                           seri + "OCT 12 — FEB 11" etiketi istiyor.
-- Üçü de bu migration'da dönem-parametreli olarak yazıldı.
--
-- Desen: mevcut recap_* RPC'leriyle aynı imza (p_user_id, p_from, p_to),
-- SECURITY DEFINER + IDOR guard + search_path pinlenmiş.
-- ============================================================

-- ── Kart 5: En Çok Keşfettiğin Ay ("The Discovery Archive") ─────────────────
--
-- "Keşif" = kullanıcının o şarkıyı/sanatçıyı İLK KEZ dinlediği an. İlk dinleme
-- TÜM geçmişe göre hesaplanır (yalnız dönem içine bakmak yanıltırdı: her ayın
-- ilk günü "keşif" sanılırdı). Sonra bu ilk-dinlemeler aya göre gruplanır.
create or replace function public.recap_discovery_by_month(
  p_user_id uuid,
  p_from    timestamptz default null,
  p_to      timestamptz default null
)
returns table (
  month_start   date,
  new_artists   bigint,
  new_tracks    bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  -- Sanatçının TÜM ZAMANLARDAKİ ilk dinlenme anı
  ilk_sanatci as (
    select t.artists[1] as ad, min(pe.played_at) as ilk
    from play_events pe join tracks t on t.id = pe.track_id, guard
    where pe.user_id = p_user_id and t.artists[1] is not null
    group by t.artists[1]
  ),
  ilk_track as (
    select pe.track_id, min(pe.played_at) as ilk
    from play_events pe, guard
    where pe.user_id = p_user_id
    group by pe.track_id
  )
  select
    date_trunc('month', coalesce(a.ilk, t.ilk))::date as month_start,
    count(distinct a.ad)       as new_artists,
    count(distinct t.track_id) as new_tracks
  from ilk_sanatci a
    full outer join ilk_track t
      on date_trunc('month', a.ilk) = date_trunc('month', t.ilk)
  where coalesce(a.ilk, t.ilk) >= coalesce(p_from, '-infinity'::timestamptz)
    and coalesce(a.ilk, t.ilk) <  coalesce(p_to,   'infinity'::timestamptz)
  group by 1
  order by new_artists desc, new_tracks desc
  limit 12;
$$;

comment on function public.recap_discovery_by_month is
  'RECAP Kart 5: dönem içinde AY BAZINDA keşif (ilk kez dinlenen sanatçı/şarkı). İlk-dinleme tüm geçmişe göre hesaplanır; en çok keşfedilen ay başta.';

grant execute on function public.recap_discovery_by_month(uuid, timestamptz, timestamptz)
  to authenticated, service_role;


-- ── Kart 6: En Uzun Seri ("The Unbroken Chain") ─────────────────────────────
--
-- Ardışık dinleme günleri. Klasik gaps-and-islands: gün numarasından sıra
-- numarası çıkarılınca ardışık günler aynı "ada"ya düşer.
--
-- ⚠ Kart tarih ETİKETİ istiyor (OCT 12 — FEB 11), o yüzden yalnız uzunluk
-- değil başlangıç/bitiş de dönüyor. Mevcut user_streaks bunu vermiyordu.
create or replace function public.recap_longest_streak(
  p_user_id uuid,
  p_from    timestamptz default null,
  p_to      timestamptz default null
)
returns table (
  streak_days  integer,
  streak_start date,
  streak_end   date
)
language sql
stable
security definer
set search_path = public
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  gunler as (
    select distinct pe.played_at::date as gun
    from play_events pe, guard
    where pe.user_id = p_user_id
      and pe.played_at >= coalesce(p_from, '-infinity'::timestamptz)
      and pe.played_at <  coalesce(p_to,   'infinity'::timestamptz)
  ),
  adalar as (
    select gun, gun - (row_number() over (order by gun))::int as ada
    from gunler
  )
  select
    count(*)::int as streak_days,
    min(gun)      as streak_start,
    max(gun)      as streak_end
  from adalar
  group by ada
  order by streak_days desc, streak_end desc
  limit 1;
$$;

comment on function public.recap_longest_streak is
  'RECAP Kart 6: dönem içindeki EN UZUN ardışık dinleme serisi + başlangıç/bitiş tarihi (kartın "OCT 12 — FEB 11" etiketi için). user_streaks global ve tarihsiz olduğu için ayrı yazıldı.';

grant execute on function public.recap_longest_streak(uuid, timestamptz, timestamptz)
  to authenticated, service_role;


-- ── Kart 7: En Yoğun Gün ("The Radar Scan") ─────────────────────────────────
--
-- Dönemin en çok dinlenen günü + o günün ilk 3 şarkısı (kartta "pul" boyutunda
-- gösterilecek). Tek RPC iki iş yapar: gün seçimi + o günün top 3'ü.
create or replace function public.recap_peak_day(
  p_user_id uuid,
  p_from    timestamptz default null,
  p_to      timestamptz default null
)
returns table (
  day        date,
  total_ms   bigint,
  play_count bigint,
  track_id   uuid,
  title      text,
  artist     text,
  image_url  text,
  plays      bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  kapsam as (
    select pe.played_at::date as gun, pe.track_id, pe.ms_played
    from play_events pe, guard
    where pe.user_id = p_user_id
      and pe.played_at >= coalesce(p_from, '-infinity'::timestamptz)
      and pe.played_at <  coalesce(p_to,   'infinity'::timestamptz)
  ),
  zirve as (
    select gun, sum(coalesce(ms_played, 0))::bigint as toplam_ms,
           count(*)::bigint as calma
    from kapsam
    group by gun
    order by toplam_ms desc, calma desc
    limit 1
  ),
  o_gunun_sarkilari as (
    select k.track_id, count(*)::bigint as calma
    from kapsam k join zirve z on z.gun = k.gun
    group by k.track_id
    order by calma desc
    limit 3
  )
  select
    z.gun, z.toplam_ms, z.calma,
    t.id, t.title, t.artists[1], t.image_url, s.calma
  from zirve z
    left join o_gunun_sarkilari s on true
    left join tracks t on t.id = s.track_id
  order by s.calma desc nulls last;
$$;

comment on function public.recap_peak_day is
  'RECAP Kart 7: dönemin en yoğun günü (toplam dinleme süresine göre) + o günün ilk 3 şarkısı. Gün bilgisi her satırda tekrar eder (tek sorguda iki iş).';

grant execute on function public.recap_peak_day(uuid, timestamptz, timestamptz)
  to authenticated, service_role;
