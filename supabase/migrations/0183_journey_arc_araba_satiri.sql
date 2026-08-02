-- ============================================================================
-- 0183 — A6: araba dinlemesi journey anlatısına da girsin
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P3 (A6)
-- Plan metni: *"ayrı ekran YOK. Recap & Journey'de tek satır"*
--
-- Recap tarafı bağlandı (recap_runner.build_manifesto_payload, 2026-08-02).
-- **Journey tarafı eksikti** — bu migration onu kapatıyor.
--
-- ── NEDEN SAYFADA DEĞİL PAKETTE ────────────────────────────────────────────
-- /journey mimarisi paket-tabanlı: "PAKET YOKSA CANLI HESAP YAPILMAZ"
-- (§12.4-A bağlayıcı; page.tsx bunu açıkça uyguluyor). Sayfaya bir RPC daha
-- eklemek o kuralı delerdi. Doğru yer `build_journey_arc` payload'ı — cron
-- zaten üretiyor, bir alan daha eklemek ek sorgu maliyeti getirmiyor.
--
-- ── ÖLÇÜM (2026-08-02, canlı) ──────────────────────────────────────────────
-- car_sessions: 114 seans · 18,4 saat · 29 Mar–24 Haz 2026 · TEK kullanıcı.
-- Veri tek kullanıcıda olduğu için alan çoğu payload'da null olacak —
-- "veri yoksa özellik yok": UI null görünce satırı hiç basmaz.
--
-- ── schema_version 1 → 2 ───────────────────────────────────────────────────
-- Payload'a alan eklendi. Okuyucu taraf (src/lib/journey/read.ts) eski
-- payload'ları da okumaya devam eder: `car` yoksa null kabul edilir. Sürüm
-- numarası kırılma değil, "bu payload hangi alanları içerebilir" bilgisi.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Mevcut journey_arc
-- satırları dokunulmadan kalır; bir sonraki cron turunda `car` alanı dolar.

create or replace function public.build_journey_arc(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_payload jsonb;
  v_first jsonb;
  v_last jsonb;
  v_eras jsonb;
  v_total_years int;
  v_biggest_shift jsonb;
  v_car jsonb;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  -- ── 1) KRONOLOJİK AKIŞ: ilk ve son şarkı ──
  select jsonb_build_object(
    'title', t.title, 'artist', t.artists[1], 'played_at', pe.played_at
  ) into v_first
  from play_events pe join tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
  order by pe.played_at asc limit 1;

  select jsonb_build_object(
    'title', t.title, 'artist', t.artists[1], 'played_at', pe.played_at
  ) into v_last
  from play_events pe join tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
  order by pe.played_at desc limit 1;

  -- Hiç dinleme yoksa arc üretme (uydurma yok — dürüstlük ilkesi).
  if v_first is null then
    return null;
  end if;

  -- ── 2) ZEVK EVRİMİ + 3) DÖNEM OBSESYONLARI ──
  with yearly_genre as (
    select
      date_part('year', pe.played_at)::int as yil,
      g.genre,
      count(*) as n
    from play_events pe
      join tracks t on t.id = pe.track_id
      cross join lateral unnest(t.genres) as g(genre)
    where pe.user_id = p_user_id and t.genres is not null
    group by 1, 2
  ),
  yearly_totals as (
    select yil, sum(n) as total from yearly_genre group by yil
  ),
  yearly_entropy as (
    select yg.yil,
           -sum((yg.n::numeric / yt.total) * ln(yg.n::numeric / yt.total)) as entropy
    from yearly_genre yg join yearly_totals yt on yt.yil = yg.yil
    group by yg.yil
  ),
  yearly_dominant as (
    select distinct on (yg.yil)
      yg.yil, yg.genre, ye.entropy
    from yearly_genre yg join yearly_entropy ye on ye.yil = yg.yil
    order by yg.yil, yg.n desc
  ),
  labeled as (
    select yil, public.genre_to_label(genre, entropy) as label
    from yearly_dominant
    where yil in (select yil from yearly_totals where total >= 20)
  ),
  grouped as (
    select yil, label,
           row_number() over (order by yil)
             - row_number() over (partition by label order by yil) as grp
    from labeled
  ),
  eras as (
    select label, min(yil) as start_year, max(yil) as end_year
    from grouped group by label, grp
  ),
  eras_with_obsession as (
    select e.label, e.start_year, e.end_year,
      (select jsonb_build_object('title', t.title, 'artist', t.artists[1], 'plays', cnt)
       from (
         select pe.track_id, count(*) as cnt
         from play_events pe
         where pe.user_id = p_user_id
           and date_part('year', pe.played_at) between e.start_year and e.end_year
         group by pe.track_id order by count(*) desc limit 1
       ) top join tracks t on t.id = top.track_id
      ) as obsession
    from eras e
  )
  select
    jsonb_agg(
      jsonb_build_object(
        'label', label,
        'start_year', start_year,
        'end_year', end_year,
        'title', label || ' Dönemi',
        'obsession', obsession
      ) order by start_year
    ),
    count(*)::int
  into v_eras, v_total_years
  from eras_with_obsession;

  -- En büyük kayma: art arda gelen iki dönem arasındaki geçiş
  select jsonb_build_object(
    'from', (v_eras -> (i - 1) ->> 'label'),
    'to',   (v_eras -> i ->> 'label'),
    'year', (v_eras -> i ->> 'start_year')
  ) into v_biggest_shift
  from generate_series(1, coalesce(jsonb_array_length(v_eras), 1) - 1) as i
  order by i desc limit 1;

  -- ── A6 (0183): ARABA SEANSLARI — tüm zamanlar özeti ──
  -- Journey bir ZAMAN ÇİZGİSİ anlatısı, dönem filtresi yok: "şimdiye dek".
  -- Seans yoksa alan hiç eklenmez (null) — UI satırı basmaz.
  select jsonb_build_object(
    'sessions', count(*),
    'hours', round(sum(coalesce(cs.duration_seconds, 0)) / 3600.0, 1),
    'first_at', min(cs.connected_at),
    'last_at', max(cs.connected_at)
  ) into v_car
  from public.car_sessions cs
  where cs.user_id = p_user_id
  having count(*) > 0;

  v_payload := jsonb_build_object(
    'first_track', v_first,
    'last_track', v_last,
    'eras', coalesce(v_eras, '[]'::jsonb),
    'era_count', coalesce(v_total_years, 0),
    'biggest_shift', v_biggest_shift,
    -- A6: null olabilir; okuyucu tarafı bunu bekliyor.
    'car', v_car,
    'schema_version', 2
  );

  insert into public.journey_arc (user_id, payload, generated_at)
  values (p_user_id, v_payload, now())
  on conflict (user_id) do update
    set payload = excluded.payload, generated_at = now();

  return v_payload;
end;
$$;

comment on function public.build_journey_arc is
  'FAZ R6 + A6 (0183): Musical Journey omurgası — kronolojik akış, zevk '
  'evrimi, dönem obsesyonları, araba seansları. schema_version 2: payload''a '
  '`car` eklendi (seans yoksa null). Dinleme yoksa null döner.';

revoke execute on function public.build_journey_arc(uuid) from public, anon;
grant execute on function public.build_journey_arc(uuid) to authenticated, service_role;
