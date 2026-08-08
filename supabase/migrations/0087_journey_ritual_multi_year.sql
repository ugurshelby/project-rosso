-- ============================================================
-- 0087_journey_ritual_multi_year.sql
-- Ritüel sorularına ÇOKLU yıl seçimi (Efendim şikayeti, 2026-07-14).
-- Otorite: bu oturumun kararı — "tek yıl yetmiyor bazı sorulara".
--
-- 0085'te her (question_key) yalnız BİR yıla bağlanabiliyordu (PK
-- user_id+question_key, year NOT NULL tek sütun). Kullanıcı örn.
-- "kendini kaybettiğin yıl?" sorusuna birden fazla yıl işaretleyebilmeli.
--
-- Çözüm: PK'ye year eklenir (bir soru → çoklu satır = çoklu yıl).
-- Kilit eşiği DEĞİŞMEDİ: hâlâ "5 sorudan HER BİRİNE en az 1 yıl seçilmiş mi".
-- ============================================================

alter table public.journey_ritual_answers drop constraint journey_ritual_answers_pkey;
alter table public.journey_ritual_answers add primary key (user_id, question_key, year);

-- Tek-yıl upsert yerine: toggle (satır yoksa ekle, varsa sil — istemci
-- "seçili" state'i böylece kendi tarafında yönetir, sunucu sadece kapı tutar).
create or replace function public.toggle_ritual_answer(
  p_user_id      uuid,
  p_question_key text,
  p_year         int
)
returns boolean -- true = eklendi, false = kaldırıldı
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_existed boolean;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  if p_question_key not in ('career_peak', 'lost_year', 'found_year', 'love_year', 'inward_year') then
    raise exception 'invalid_question_key';
  end if;

  select exists(
    select 1 from public.journey_ritual_answers
    where user_id = p_user_id and question_key = p_question_key and year = p_year
  ) into v_existed;

  if v_existed then
    delete from public.journey_ritual_answers
    where user_id = p_user_id and question_key = p_question_key and year = p_year;
    return false;
  end if;

  if not public.year_has_enough_data(p_user_id, p_year) then
    raise exception 'insufficient_data_for_year';
  end if;

  insert into public.journey_ritual_answers (user_id, question_key, year)
  values (p_user_id, p_question_key, p_year);
  return true;
end;
$$;

comment on function public.toggle_ritual_answer is
  'JOURNEY-RITUAL (0087, çoklu-yıl): bir soruya bir yılı ekler/kaldırır (toggle). Bir soru artık N yıla bağlanabilir.';

-- get_ritual_state: artık her soru için TEK year değil, years[] dizisi döner
-- (return type değişti, önce DROP gerekiyor — Postgres 42P13).
drop function if exists public.get_ritual_state(uuid);
create or replace function public.get_ritual_state(p_user_id uuid)
returns table (question_key text, years int[], answered boolean)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  keys as (
    select unnest(array['career_peak','lost_year','found_year','love_year','inward_year']) as k
    from guard
  ),
  agg as (
    select question_key, array_agg(year order by year) as years
    from public.journey_ritual_answers
    where user_id = p_user_id
    group by question_key
  )
  select
    keys.k,
    coalesce(agg.years, '{}'::int[]),
    (agg.years is not null and array_length(agg.years, 1) > 0) as answered
  from keys
  left join agg on agg.question_key = keys.k
  order by keys.k;
$$;

comment on function public.get_ritual_state is
  'JOURNEY-RITUAL (0087, çoklu-yıl): ritüelin 5 sorusunun durumu — her biri artık years[] (birden fazla yıl olabilir).';

-- get_journey_lock_status: eşik aynı kalır — 5 sorudan HER BİRİNE en az 1 yıl
-- seçilmiş mi (distinct question_key sayısı >= 5, satır sayısı değil).
create or replace function public.get_journey_lock_status(p_user_id uuid)
returns table (
  unlocked           boolean,
  questions_total    int,
  questions_answered int
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  a as (
    select count(distinct jra.question_key)::int as n
    from public.journey_ritual_answers jra, guard
    where jra.user_id = p_user_id
  )
  select
    ((select n from a) >= 5) as unlocked,
    5 as questions_total,
    (select n from a) as questions_answered
  from guard;
$$;

comment on function public.get_journey_lock_status is
  'JOURNEY-RITUAL (0087, çoklu-yıl): kilit hâlâ "5 sorudan her birine en az 1 yıl seçilmiş mi" — distinct question_key sayısı.';

revoke execute on function public.toggle_ritual_answer(uuid, text, int) from public, anon;
grant execute on function public.toggle_ritual_answer(uuid, text, int) to authenticated, service_role;

-- save_ritual_answer artık kullanılmıyor (toggle_ritual_answer yerini aldı) —
-- imzası farklı (year tekil) olduğu için ayrı bırakılır, çağıran kalmaz.
drop function if exists public.save_ritual_answer(uuid, text, int);
