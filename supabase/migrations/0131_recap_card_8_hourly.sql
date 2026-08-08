-- ============================================================
-- 0131_recap_card_8_hourly.sql
-- FAZ R1.6 — Kart 8 "The Soundscape Horizon" veri katmanı
-- (docs/plans/01-recap-mimarisi-sifirdan.md §5.4)
--
-- ⚠ ÖLÇÜLDÜ, VARSAYILMADI (§1.5): gerçek kullanıcının 2025 saatlik dağılımı
--   canlıda test edildi — 24 saatin tamamı dolu, net profil (zirve 15:00 =
--   1763 çalma, en sessiz 06:00 = 69). Kart için fazlasıyla anlamlı.
--
-- Desen: mevcut recap_* RPC'leriyle aynı imza (p_user_id, p_from, p_to),
-- SECURITY DEFINER + IDOR guard + search_path pinlenmiş + authenticated/
-- service_role grant (0107+ sonrası REVOKE boilerplate gerekmez, CLAUDE.md §1.66).
--
-- Saat dilimi: Europe/Istanbul SABİT. play_events.played_at UTC saklanır;
-- UTC'de gruplamak "gece 3'te dinliyorsun" gibi yanlış profil üretirdi
-- (kullanıcının yaşadığı saat önemli). Kullanıcı-bazlı tz henüz yok; TR
-- kullanıcı tabanı için doğru varsayım, ileride profil tz'si eklenince
-- parametreye çevrilir.
-- ============================================================

create or replace function public.recap_hourly_distribution(
  p_user_id uuid,
  p_from    timestamptz default null,
  p_to      timestamptz default null
)
returns table (
  hour   int,      -- 0..23 (yerel saat)
  plays  bigint,
  minutes bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  hours as (select generate_series(0, 23) as h),
  agg as (
    select
      extract(hour from (pe.played_at at time zone 'Europe/Istanbul'))::int as h,
      count(*)                                as plays,
      round(sum(pe.ms_played) / 60000.0)::bigint as minutes
    from play_events pe, guard
    where pe.user_id = p_user_id
      and pe.played_at >= coalesce(p_from, '-infinity'::timestamptz)
      and pe.played_at <  coalesce(p_to,   'infinity'::timestamptz)
    group by 1
  )
  -- 24 satırın TAMAMI döner (boş saat = 0) — UI waveform'u eksik sütun
  -- olmadan çizsin. guard eşleşmezse agg boş → hepsi 0 (veri sızmaz).
  select hours.h, coalesce(agg.plays, 0), coalesce(agg.minutes, 0)
  from hours left join agg on agg.h = hours.h
  order by hours.h;
$$;

comment on function public.recap_hourly_distribution is
  'RECAP Kart 8 (Soundscape Horizon): dönem içinde 0-23 saat başına çalma/dakika. Yerel saat Europe/Istanbul; 24 satırın tamamı döner (boş saat 0).';

grant execute on function public.recap_hourly_distribution(uuid, timestamptz, timestamptz)
  to authenticated, service_role;
