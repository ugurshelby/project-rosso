-- ============================================================
-- 0074_migration_queue_and_plans.sql
-- FAZ YT-2 — Taşıma kuyruğu + plan limitleri + eşleşme önbelleği
--
-- SORUN: YouTube taşıma "50'den fazlaysa REDDET" diyordu. Efendim'in 233
-- şarkılık playlist'i hiç taşınamıyordu.
--
-- ÇÖZÜM: Reddetme yok — KUYRUĞA al, günlere yay. Kullanıcı ne kadar süreceğini
-- ÖNCEDEN görür, ilerlemeyi izler, iptal/erteleyebilir, sırayı değiştirebilir.
--
-- ⚠ İKİ TAVAN VAR (kritik):
--   1. PLAN LİMİTİ  — kullanıcı başına (pro 65 / free 30), kullanıcıya GÖRÜNÜR
--   2. UYGULAMA HAVUZU — YouTube'un ~66 şarkı/gün kotası, TÜM Rosso paylaşır
--   İkincisi birincisinden küçük. Havuz boşsa kullanıcı "YouTube kotası" değil,
--   "Bugünlük kapasite doldu" görür (Efendim: Rosso'nun kendi limiti gibi sunulsun).
--
-- KOTA MUHASEBESİ (ölçüldü):
--   search.list = 100 birim  ← kotanın %99'unu bu yiyor
--   playlistItems.insert = 50 birim
--   → 1 şarkı = 150 birim → 10.000/150 = 66 şarkı/gün
--   EŞLEŞME ÖNBELLEĞİ ile: arama atlanır → 50 birim → ~200 şarkı/gün (3 KAT)
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. KULLANICI PLANLARI
-- ─────────────────────────────────────────────────────────────
create table if not exists public.user_plans (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan       text not null default 'free',
  -- Kalıcı pro (Efendim + Ferzan Bey): plan değişikliği bunları ETKİLEMEZ.
  is_locked  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_plans_plan_check check (plan in ('free', 'pro'))
);

alter table public.user_plans enable row level security;

-- Kullanıcı KENDİ planını görebilir (UI limiti göstermeli). Yazamaz.
drop policy if exists user_plans_select_own on public.user_plans;
create policy user_plans_select_own on public.user_plans
  for select using (auth.uid() = user_id);

comment on column public.user_plans.is_locked is
  'true → plan kalıcı (Efendim + Ferzan). Toplu plan güncellemeleri bunları atlamalı.';

-- Günlük taşıma limiti — TEK OTORİTE. Kod bu sayıyı kendi hesaplamasın.
create or replace function public.plan_daily_migration_limit(p_plan text)
returns integer
language sql
immutable
as $$
  select case p_plan
    when 'pro'  then 65
    when 'free' then 30
    else 30                  -- bilinmeyen plan → en kısıtlı (güvenli taraf)
  end;
$$;

-- Kullanıcının planı (satırı yoksa 'free').
create or replace function public.get_user_plan(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(
    (select plan from public.user_plans where user_id = p_user_id),
    'free'
  );
$$;

-- ─────────────────────────────────────────────────────────────
-- 2. TAŞIMA KUYRUĞU
-- ─────────────────────────────────────────────────────────────
create table if not exists public.migration_queue (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  playlist_id    uuid not null references public.playlists(id) on delete cascade,
  source         text not null,
  target         text not null,
  playlist_name  text not null,

  status         text not null default 'queued',
  -- Kullanıcının belirlediği sıra (Efendim: "sırasını seçebileyim taşınacakların").
  position       integer not null default 0,

  total_tracks   integer not null default 0,
  done_tracks    integer not null default 0,
  failed_tracks  integer not null default 0,

  -- Hedef platformda oluşturulan playlist (ilk parti oluşturur, sonrakiler EKLER).
  target_playlist_id text,

  -- auto_sync isteği (taşıma bitince sync_rules'a yazılır).
  auto_sync      boolean not null default false,

  error_message  text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  started_at     timestamptz,
  completed_at   timestamptz,
  last_batch_at  timestamptz,

  constraint mq_status_check check (
    status in ('queued', 'running', 'paused', 'completed', 'failed', 'cancelled')
  ),
  constraint mq_target_check check (target in ('spotify', 'apple_music', 'yt_music')),
  constraint mq_source_check check (source in ('spotify', 'apple_music', 'yt_music')),
  constraint mq_done_le_total check (done_tracks <= total_tracks)
);

alter table public.migration_queue enable row level security;

-- Kullanıcı yalnızca KENDİ kuyruğunu görür ve yönetir.
drop policy if exists mq_select_own on public.migration_queue;
create policy mq_select_own on public.migration_queue
  for select using (auth.uid() = user_id);

drop policy if exists mq_insert_own on public.migration_queue;
create policy mq_insert_own on public.migration_queue
  for insert with check (auth.uid() = user_id);

-- Güncelleme: kullanıcı iptal/ertele/sıra değiştirebilir.
drop policy if exists mq_update_own on public.migration_queue;
create policy mq_update_own on public.migration_queue
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists mq_delete_own on public.migration_queue;
create policy mq_delete_own on public.migration_queue
  for delete using (auth.uid() = user_id);

-- Worker sıradaki işi bulacak → (status, position) indeksi.
create index if not exists migration_queue_pending_idx
  on public.migration_queue (status, position, created_at)
  where status in ('queued', 'running');

create index if not exists migration_queue_user_idx
  on public.migration_queue (user_id, status);

-- Aynı playlist aynı hedefe İKİ KEZ kuyruğa girmesin (bitmemiş iş varken).
create unique index if not exists migration_queue_no_dupe_idx
  on public.migration_queue (user_id, playlist_id, target)
  where status in ('queued', 'running', 'paused');

-- ─────────────────────────────────────────────────────────────
-- 3. HANGİ ŞARKI TAŞINDI? (parti parti ilerleme — yeniden taşımayı önler)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.migration_queue_items (
  queue_id   uuid not null references public.migration_queue(id) on delete cascade,
  track_id   uuid not null references public.tracks(id) on delete cascade,
  status     text not null default 'pending',
  -- Hedef platformdaki kimlik (bulunduysa).
  target_id  text,
  reason     text,     -- not_found | quota | error
  updated_at timestamptz not null default now(),
  primary key (queue_id, track_id),
  constraint mqi_status_check check (status in ('pending', 'added', 'not_found', 'failed'))
);

alter table public.migration_queue_items enable row level security;

-- Kullanıcı kendi işinin kalemlerini görebilir (UI "hangi şarkı bulunamadı" der).
drop policy if exists mqi_select_own on public.migration_queue_items;
create policy mqi_select_own on public.migration_queue_items
  for select using (
    exists (
      select 1 from public.migration_queue q
      where q.id = queue_id and q.user_id = auth.uid()
    )
  );

create index if not exists mqi_pending_idx
  on public.migration_queue_items (queue_id, status)
  where status = 'pending';

-- ─────────────────────────────────────────────────────────────
-- 4. GÜNLÜK KOTA — kullanıcı bazlı (havuz sayacı 0026'da zaten var)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.user_migration_quota (
  user_id     uuid not null references auth.users(id) on delete cascade,
  quota_date  date not null default current_date,
  used_count  integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (user_id, quota_date)
);

alter table public.user_migration_quota enable row level security;

-- Kullanıcı kendi kotasını GÖRÜR (UI "bugün 45 hakkın kaldı" der). Yazamaz.
drop policy if exists umq_select_own on public.user_migration_quota;
create policy umq_select_own on public.user_migration_quota
  for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 5. KAPASİTE HESABI — iki tavanın KÜÇÜĞÜ
-- ─────────────────────────────────────────────────────────────

-- YouTube havuzunun bugün kaç şarkılık yeri kaldı?
--   Havuz 10.000 birim. Ölçüm: 1 şarkı = 150 birim (arama 100 + ekleme 50).
--   Önbellekten gelen şarkı 50 birim → gerçek kapasite bundan YÜKSEK olur.
--   BURADA KÖTÜMSER (150) davranıyoruz: kullanıcıya söz verip tıkanmaktansa,
--   az söyleyip fazla vermek iyidir.
create or replace function public.yt_pool_remaining_tracks()
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  select greatest(
    0,
    -- 0026 sayacı ARAMA sayısını tutuyor (çağrı adedi, birim değil).
    -- Günlük tavan: 10.000 birim / 150 birim = 66 şarkı.
    66 - coalesce(
      (select used_count from public.yt_search_quota where quota_date = current_date),
      0
    )
  );
$$;

/*
 * Kullanıcının BUGÜN kaç şarkı taşıyabileceği.
 *
 * min(plan limiti − bugün kullandığı, havuzda kalan)
 *
 * Havuz TÜM uygulamanın (YouTube kotası proje geneli). Bu yüzden kullanıcının
 * plan hakkı dolmamış olsa bile havuz boşsa 0 döner — ve UI dürüstçe
 * "bugünlük kapasite doldu" der.
 */
create or replace function public.user_migration_capacity_today(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where auth.uid() = p_user_id or auth.role() = 'service_role'
  ),
  plan_limit as (
    select public.plan_daily_migration_limit(public.get_user_plan(p_user_id)) as lim
    from guard
  ),
  used as (
    select coalesce(
      (select used_count from public.user_migration_quota
        where user_id = p_user_id and quota_date = current_date),
      0
    ) as n
    from guard
  )
  select greatest(
    0,
    least(
      (select lim from plan_limit) - (select n from used),
      public.yt_pool_remaining_tracks()
    )
  );
$$;

-- Kullanıcı kotasını artır (worker çağırır) — yeni değeri döner.
create or replace function public.user_migration_quota_increment(
  p_user_id uuid, p_count integer
)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_used integer;
begin
  insert into public.user_migration_quota (user_id, quota_date, used_count, updated_at)
  values (p_user_id, current_date, p_count, now())
  on conflict (user_id, quota_date) do update
    set used_count = public.user_migration_quota.used_count + p_count,
        updated_at = now()
  returning used_count into v_used;
  return v_used;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 6. KUYRUK ÖZETİ — UI tek çağrıda her şeyi alsın
-- ─────────────────────────────────────────────────────────────

/*
 * Kullanıcının kuyruğu + kapasitesi + TAHMİNİ BİTİŞ.
 *
 * Efendim: "233 şarkılık playlistim var, bunu taşımak günler sürer, bunu
 * görmeliyim, günlük limitim doğrultusunda şarkıların şu tarihte hazır olacak
 * denmeli."
 *
 * eta_days = ceil(kalan / günlük limit)
 *   Kalan bugünkü kapasiteye sığıyorsa → bugün biter (0 gün).
 *   ⚠ Bu bir TAHMİN: havuz başkalarıyla paylaşılıyor, gerçek süre uzayabilir.
 *     UI bunu "yaklaşık" diye sunmalı — kesin söz vermemeli.
 */
create or replace function public.get_migration_queue(p_user_id uuid)
returns table (
  id                 uuid,
  playlist_id        uuid,
  playlist_name      text,
  source             text,
  target             text,
  status             text,
  queue_position     integer,
  total_tracks       integer,
  done_tracks        integer,
  failed_tracks      integer,
  daily_limit        integer,
  capacity_today     integer,
  eta_days           integer,
  created_at         timestamptz
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where auth.uid() = p_user_id or auth.role() = 'service_role'
  ),
  lim as (
    select public.plan_daily_migration_limit(public.get_user_plan(p_user_id)) as daily
    from guard
  ),
  cap as (
    select public.user_migration_capacity_today(p_user_id) as today from guard
  )
  select
    q.id,
    q.playlist_id,
    q.playlist_name,
    q.source,
    q.target,
    q.status,
    q.position,
    q.total_tracks,
    q.done_tracks,
    q.failed_tracks,
    (select daily from lim),
    (select today from cap),
    case
      when q.status in ('completed', 'cancelled', 'failed') then 0
      when (q.total_tracks - q.done_tracks) <= (select today from cap) then 0
      else ceil(
        (q.total_tracks - q.done_tracks - (select today from cap))::numeric
        / greatest((select daily from lim), 1)
      )::integer
    end as eta_days,
    q.created_at
  from public.migration_queue q, guard
  where q.user_id = p_user_id
    and q.status <> 'completed'
  order by
    case q.status when 'running' then 0 when 'queued' then 1 else 2 end,
    q.position,
    q.created_at;
$$;

-- ─────────────────────────────────────────────────────────────
-- 7. YETKİLER — anon HİÇBİRİNİ çağıramaz (bkz. 0073 güvenlik dersi)
-- ─────────────────────────────────────────────────────────────
revoke execute on function public.plan_daily_migration_limit(text)         from public, anon;
revoke execute on function public.get_user_plan(uuid)                      from public, anon;
revoke execute on function public.yt_pool_remaining_tracks()               from public, anon;
revoke execute on function public.user_migration_capacity_today(uuid)      from public, anon;
revoke execute on function public.user_migration_quota_increment(uuid,int) from public, anon, authenticated;
revoke execute on function public.get_migration_queue(uuid)                from public, anon;

-- Sayfalar kullanıcı oturumuyla çağırıyor → authenticated KALMALI.
grant execute on function public.plan_daily_migration_limit(text)      to authenticated, service_role;
grant execute on function public.get_user_plan(uuid)                   to authenticated, service_role;
grant execute on function public.yt_pool_remaining_tracks()            to authenticated, service_role;
grant execute on function public.user_migration_capacity_today(uuid)   to authenticated, service_role;
grant execute on function public.get_migration_queue(uuid)             to authenticated, service_role;
-- Kota artırma YALNIZCA worker'ın işi — kullanıcı kendi kotasını sıfırlayamamalı.
grant execute on function public.user_migration_quota_increment(uuid,int) to service_role;

-- ─────────────────────────────────────────────────────────────
-- 8. KALICI PRO (Efendim'in kararı) — e-postayla eşleştirilir
-- ─────────────────────────────────────────────────────────────
insert into public.user_plans (user_id, plan, is_locked)
select u.id, 'pro', true
from auth.users u
where u.email in ('holocraftai@gmail.com', 'slowandreverbaby@gmail.com')
on conflict (user_id) do update
  set plan = 'pro', is_locked = true, updated_at = now();

-- Diğer mevcut kullanıcılar → free (yeni kullanıcı varsayılanıyla aynı).
insert into public.user_plans (user_id, plan, is_locked)
select u.id, 'free', false
from auth.users u
on conflict (user_id) do nothing;
