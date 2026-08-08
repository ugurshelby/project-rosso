-- ============================================================================
-- 0177 — A6 "Araba seansı" özeti + A8 "Playlist büyüme" serisi
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P3 (A6) · P1 (A8)
-- Faz: 4 (car_sessions + playlist_track_events — Technical Log / Account Data)
--
-- ── A6: AYRI EKRAN YOK ─────────────────────────────────────────────────────
-- Plan açıkça diyor: *"ayrı ekran YOK. Recap & Journey'de tek satır:
-- 'Bu yıl/ay arabada X saat'"*. Bu yüzden RPC bir LİSTE değil, tek satırlık
-- ÖZET döndürür — UI'ın hesap yapmasına gerek kalmasın.
--
-- Ölçüm (2026-08-02, kimlikli): 114 seans · 18,4 saat · 29 Mar–24 Haz 2026 ·
-- tek kullanıcı · süresi boş kayıt YOK. Plandaki 114/18,4 rakamı DOĞRULANDI.
--
-- ⚠ Veri tek kullanıcıda: "veri yoksa özellik yok" (plan §Değişmez ilkeler) —
-- satır yalnız seans varsa gösterilir, sıfırda hiç render edilmez.
--
-- ── A8: playlist büyüme serisi ─────────────────────────────────────────────
-- `playlist_track_events.added_at` %100 dolu (7.614/7.614 — ölçüldü). Kümülatif
-- toplam DB'de hesaplanır: istemciye ay başına tek satır gider, 7.614 satır DEĞİL.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION.

-- ─────────────────────────────────────────────────────────────────────────────
-- A6 — Araba dinleme özeti (dönem filtreli, tek satır)
-- ─────────────────────────────────────────────────────────────────────────────
-- p_from / p_to NULL → tüm zamanlar. Recap aylık/yıllık kartı kendi
-- penceresini geçirir.
create or replace function public.car_listening_summary(
  p_user_id uuid,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns table(
  session_count bigint,
  total_hours numeric,
  first_session timestamptz,
  last_session timestamptz
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select
    count(*)::bigint,
    round(sum(coalesce(cs.duration_seconds, 0)) / 3600.0, 1)::numeric,
    min(cs.connected_at),
    max(cs.connected_at)
  from public.car_sessions cs
  where cs.user_id = p_user_id
    and (p_from is null or cs.connected_at >= p_from)
    and (p_to   is null or cs.connected_at <  p_to);
end;
$$;

comment on function public.car_listening_summary(uuid, timestamptz, timestamptz) is
  'A6 — "Bu yıl/ay arabada X saat" tek satırı. Ayrı ekran değil, recap/journey '
  'içinde bir cümle. Seans yoksa count=0 döner; UI hiç göstermez.';

-- ─────────────────────────────────────────────────────────────────────────────
-- A8 — Playlist büyüme grafiği (ay bazında kümülatif)
-- ─────────────────────────────────────────────────────────────────────────────
-- Tek playlist için: ay ay eklenen şarkı + o ana kadarki toplam.
-- p_playlist_uri NULL → kullanıcının TÜM playlist'leri birlikte.
create or replace function public.playlist_growth_series(
  p_user_id uuid,
  p_playlist_uri text default null
)
returns table(
  month date,
  added_count bigint,
  cumulative_count bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with monthly as (
    select date_trunc('month', pte.added_at)::date as m,
           count(*) as n
    from public.playlist_track_events pte
    where pte.user_id = p_user_id
      and pte.added_at is not null
      and (p_playlist_uri is null or pte.playlist_uri = p_playlist_uri)
    group by 1
  )
  select m,
         n,
         -- Kümülatif toplam DB'de: UI 7.614 satır alıp toplamasın.
         sum(n) over (order by m rows between unbounded preceding and current row)
  from monthly
  order by m;
end;
$$;

comment on function public.playlist_growth_series(uuid, text) is
  'A8 — Playlist büyümesi: ay başına eklenen + kümülatif. added_at %100 dolu '
  '(ölçüldü). Kümülatif DB tarafında hesaplanır.';

grant execute on function public.car_listening_summary(uuid, timestamptz, timestamptz) to authenticated, service_role;
grant execute on function public.playlist_growth_series(uuid, text) to authenticated, service_role;
