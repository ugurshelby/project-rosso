-- ============================================================
-- 0122 — Recap v2 veri katmanı (FAZ R3, 2026-07-20)
--
-- Efendim'in kararları (docs/plans/01-recap-mimarisi-sifirdan.md §4):
--   · Donmuş payload (canlı hesap değil)
--   · Tazeleme tetiği: cron
--   · ⚠ İKİ ZORUNLU KORUMA — eski model tam bu iki sınıftan veri kaybetti:
--       (a) COALESCE/kısmi güncelleme — payload BAŞTAN KURULMAZ, yalnız
--           hesaplanan alanlar yazılır. Eski `build_recap` payload'ı sıfırdan
--           kuruyordu; `year_extras` bu yüzden sessizce siliniyordu (2026-07-20).
--       (b) Satır sayısı nöbetçisi — 0 satır yazıldıysa `success` SAYILMAZ.
--           Eski sistemde fonksiyon yanlış rolle çağrılınca guard CTE'si hata
--           vermeden 0 satır dönüyordu; "success" alınıp sıfır yazılmıştı.
--
-- MODÜLERLİK (0117 notunun devamı): bu tablo/fonksiyonlar YALNIZ recap'e
-- aittir. `recap_listening_summary` vb. analytics fonksiyonlarına DOKUNULMAZ —
-- onlar Dashboard/Taste/sosyal profilin, adları yanıltıcı (bkz. plan §2).
-- ============================================================

-- ── 1) Tablo ──
create table if not exists public.recaps (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  period_type   text not null check (period_type in ('month', 'year')),
  period_label  text not null,              -- '2025' | 'Mayıs 2026'
  period_start  date not null,
  period_end    date not null,
  -- Kart verileri. Kısmi güncellenir (jsonb ||), asla baştan kurulmaz.
  payload       jsonb not null default '{}'::jsonb,
  generated_at  timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, period_type, period_label)
);

create index if not exists idx_recaps_user_period
  on public.recaps (user_id, period_type, period_start desc);

alter table public.recaps enable row level security;

-- Kullanıcı yalnız kendi recap'ini okur. Yazım service_role (cron) işidir.
drop policy if exists recaps_select_own on public.recaps;
create policy recaps_select_own on public.recaps
  for select using (user_id = auth.uid());

-- ── 2) Dönem envanteri — hangi dönemlerde gerçek dinleme var? ──
-- Cron bunu kullanarak hangi recap'lerin üretileceğini bulur.
-- ⚠ CLAUDE.md §1.65: DISTINCT iş DB tarafında yapılır, REST .limit() ile değil.
create or replace function public.recap_periods_with_data(p_user_id uuid)
returns table(period_type text, period_label text, period_start date, period_end date)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  -- Yıllık dönemler
  select
    'year'::text,
    to_char(date_trunc('year', pe.played_at), 'YYYY'),
    date_trunc('year', pe.played_at)::date,
    (date_trunc('year', pe.played_at) + interval '1 year - 1 day')::date
  from play_events pe
  where pe.user_id = p_user_id
    and pe.incognito_mode = false
  group by date_trunc('year', pe.played_at)
  having count(*) > 0

  union all

  -- Aylık dönemler
  select
    'month'::text,
    to_char(date_trunc('month', pe.played_at), 'TMMonth YYYY'),
    date_trunc('month', pe.played_at)::date,
    (date_trunc('month', pe.played_at) + interval '1 month - 1 day')::date
  from play_events pe
  where pe.user_id = p_user_id
    and pe.incognito_mode = false
  group by date_trunc('month', pe.played_at)
  having count(*) > 0

  order by 3 desc;
end;
$$;

grant execute on function public.recap_periods_with_data(uuid)
  to authenticated, service_role;

-- ── 3) Liste okuma (UI) ──
create or replace function public.list_recaps(p_user_id uuid, p_period_type text)
returns table(
  id uuid, period_type text, period_label text,
  period_start date, period_end date, generated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select r.id, r.period_type, r.period_label,
         r.period_start, r.period_end, r.generated_at
  from public.recaps r
  where r.user_id = p_user_id
    and r.period_type = p_period_type
  order by r.period_start desc;
end;
$$;

grant execute on function public.list_recaps(uuid, text) to authenticated, service_role;

-- ── 4) Tek recap okuma (detay sayfası) ──
create or replace function public.get_recap_by_label(p_user_id uuid, p_period_label text)
returns table(
  id uuid, period_type text, period_label text,
  period_start date, period_end date, payload jsonb, generated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select r.id, r.period_type, r.period_label,
         r.period_start, r.period_end, r.payload, r.generated_at
  from public.recaps r
  where r.user_id = p_user_id
    and r.period_label = p_period_label
  limit 1;
end;
$$;

grant execute on function public.get_recap_by_label(uuid, text) to authenticated, service_role;

-- ── 5) ⚠ KORUMA (a): COALESCE/kısmi güncelleme ──
-- Payload BAŞTAN KURULMAZ. `||` ile yalnız verilen anahtarlar üzerine yazılır;
-- p_payload'da olmayan anahtarlar DOKUNULMADAN kalır.
--
-- Eski `build_recap` payload'ı sıfırdan kuruyordu → yalnız onu çalıştırmak
-- `year_extras`'ı siliyordu (canlı yaşandı, 2026-07-20). Bu imza o sınıfı
-- yapısal olarak imkânsız kılar: SİLMEK için açıkça null yazmak gerekir.
create or replace function public.upsert_recap_partial(
  p_user_id uuid,
  p_period_type text,
  p_period_label text,
  p_period_start date,
  p_period_end date,
  p_payload jsonb
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  insert into public.recaps as r
    (user_id, period_type, period_label, period_start, period_end, payload)
  values
    (p_user_id, p_period_type, p_period_label, p_period_start, p_period_end,
     coalesce(p_payload, '{}'::jsonb))
  on conflict (user_id, period_type, period_label) do update
    set payload      = r.payload || coalesce(excluded.payload, '{}'::jsonb),
        period_start = coalesce(excluded.period_start, r.period_start),
        period_end   = coalesce(excluded.period_end,   r.period_end),
        updated_at   = now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.upsert_recap_partial(uuid, text, text, date, date, jsonb)
  to service_role;

-- ── 6) ⚠ KORUMA (b): satır sayısı nöbetçisi ──
-- Cron turunun sonunda çağrılır: beklenen dönem sayısıyla gerçekte yazılan
-- satır sayısı tutmuyorsa GÖRÜNÜR uyarı üretir.
--
-- Eski sistemde fonksiyon yanlış rolle çağrılınca guard CTE'si hata vermeden
-- 0 satır döndürüyordu; cron "success" yazıyordu ama hiçbir şey yazılmamıştı.
-- Bu fonksiyon o sessizliği kırar.
create or replace function public.audit_recap_coverage(p_user_id uuid)
returns table(
  expected_periods bigint,
  stored_periods   bigint,
  missing_labels   text[]
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with expected as (
    select p.period_label from public.recap_periods_with_data(p_user_id) p
  ),
  stored as (
    select r.period_label from public.recaps r where r.user_id = p_user_id
  )
  select
    (select count(*) from expected),
    (select count(*) from stored),
    coalesce(
      array(select e.period_label from expected e
            left join stored s on s.period_label = e.period_label
            where s.period_label is null),
      '{}'::text[]
    );
end;
$$;

grant execute on function public.audit_recap_coverage(uuid) to authenticated, service_role;
