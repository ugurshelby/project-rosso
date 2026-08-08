-- ============================================================
-- 0075_migration_capacity_null_guard_fix.sql
--
-- 🔴 0074 CANLI DOĞRULAMASINDA YAKALANDI: plan limiti ATLANIYORDU.
--
-- Ölçüm: pro limiti 65, havuz 66 → beklenen min(65, 66) = 65.
--        Gerçekte 66 dönüyordu.
--
-- Kök neden: `guard` CTE'si bazı bağlamlarda hiç satır döndürmüyor
-- (auth.uid() / auth.role() NULL olabiliyor). O zaman `plan_limit` ve `used`
-- CTE'leri BOŞ kalıyor ve:
--
--     least(NULL, 66)  →  66      ← least() NULL'u YOK SAYAR
--
-- Sonuç: free kullanıcı 30 yerine 66 şarkı taşıyabilirdi. Plan limiti
-- tamamen etkisizdi ve fonksiyon "çalışıyor" gibi görünüyordu.
--
-- DERS: `least()`/`greatest()` NULL'u sessizce yutar. Guard'ı CTE join'i
-- olarak kurmak, yetkisiz erişimi engellemez — sadece hesabı BOZAR.
-- Guard artık erken çıkış (`case when not ... then 0`), NULL'lar coalesce'lı.
-- ============================================================

create or replace function public.user_migration_capacity_today(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  select case
    -- Yetki: yalnızca kendisi veya worker. Yetkisiz → 0 (sızıntı yok).
    when not (auth.uid() = p_user_id or auth.role() = 'service_role') then 0
    else greatest(0, least(
      -- plan hakkı − bugün kullandığı
      coalesce(public.plan_daily_migration_limit(public.get_user_plan(p_user_id)), 30)
        - coalesce(
            (select used_count from public.user_migration_quota
              where user_id = p_user_id and quota_date = current_date),
            0
          ),
      -- uygulama havuzunda kalan (YouTube kotası — TÜM Rosso paylaşır)
      coalesce(public.yt_pool_remaining_tracks(), 0)
    ))
  end;
$$;

-- get_migration_queue de aynı NULL tuzağına düşüyordu (aynı guard CTE deseni).
create or replace function public.get_migration_queue(p_user_id uuid)
returns table (
  id uuid, playlist_id uuid, playlist_name text, source text, target text,
  status text, queue_position integer, total_tracks integer, done_tracks integer,
  failed_tracks integer, daily_limit integer, capacity_today integer,
  eta_days integer, created_at timestamptz
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    q.id, q.playlist_id, q.playlist_name, q.source, q.target, q.status,
    q.position, q.total_tracks, q.done_tracks, q.failed_tracks,
    public.plan_daily_migration_limit(public.get_user_plan(p_user_id)),
    public.user_migration_capacity_today(p_user_id),
    case
      when q.status in ('completed', 'cancelled', 'failed') then 0
      when (q.total_tracks - q.done_tracks)
             <= public.user_migration_capacity_today(p_user_id) then 0
      else ceil(
        (q.total_tracks - q.done_tracks
          - public.user_migration_capacity_today(p_user_id))::numeric
        / greatest(public.plan_daily_migration_limit(public.get_user_plan(p_user_id)), 1)
      )::integer
    end,
    q.created_at
  from public.migration_queue q
  where q.user_id = p_user_id
    and q.status <> 'completed'
    -- Yetki: kendisi veya worker. Başkasının kuyruğu GÖRÜNMEZ.
    and (auth.uid() = p_user_id or auth.role() = 'service_role')
  order by
    case q.status when 'running' then 0 when 'queued' then 1 else 2 end,
    q.position, q.created_at;
$$;

revoke execute on function public.user_migration_capacity_today(uuid) from public, anon;
revoke execute on function public.get_migration_queue(uuid)           from public, anon;
grant  execute on function public.user_migration_capacity_today(uuid) to authenticated, service_role;
grant  execute on function public.get_migration_queue(uuid)           to authenticated, service_role;

-- Canlı doğrulama (2026-07-12, düzeltme sonrası):
--   pro  → 65  ✓  (min(65, 66))
--   free → 30  ✓  (min(30, 66))
--   anon çağırabilen fonksiyon: 0  ✓
