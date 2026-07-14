-- ============================================================
-- 0088_journey_last_played_live.sql
-- "Bugün" kartı bayat kalıyordu (Efendim, 2026-07-14): journey_arc cache'i
-- yalnız satır YOKKEN yeniden üretiliyordu (build_journey_arc), bu yüzden
-- last_track ilk üretim anındaki şarkıda donuyordu (11 Temmuz'dan kalma).
--
-- Çözüm: last_track'ı arc cache'inden AYIR — ucuz bir sorgu, cache'e gerek
-- yok, her sayfa yüklemesinde taze çekilir. eras/biggest_shift gibi ağır
-- hesaplamalar journey_arc'ta cache'lenmeye devam eder. track_id de döner
-- (kapak görseli için, Efendim: "kapak görseli de kullanılarak").
-- ============================================================

drop function if exists public.get_journey_last_played(uuid);
create or replace function public.get_journey_last_played(p_user_id uuid)
returns table (track_id uuid, title text, artist text, played_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select t.id, t.title, t.artists[1] as artist, pe.played_at
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  order by pe.played_at desc
  limit 1;
$$;

comment on function public.get_journey_last_played is
  'JOURNEY "Bugün" kartı (0088): her zaman en son dinlenen şarkı + kapak için track_id, cache YOK.';

revoke execute on function public.get_journey_last_played(uuid) from public, anon;
grant execute on function public.get_journey_last_played(uuid) to authenticated, service_role;
