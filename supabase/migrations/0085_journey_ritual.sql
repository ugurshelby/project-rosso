-- ============================================================
-- 0085_journey_ritual.sql
-- Journey kilidi — yeni ritüel konsepti (Efendim'in fikri, 2026-07-14).
-- Otorite: docs/plans/active/recap-journey-buyuk-revizyon-plani.md §1
--
-- Eski akış: recap içinde yıl-bazlı Milestones anketi 6. kart olarak
-- gösteriliyordu, kilit "her yılın recap'i izlenmiş + anketi dolu" idi.
--
-- Yeni akış: recap'ten anket tamamen kalkıyor. Journey varsayılan kilitli
-- gelir. Kilit ikonuna tıklanınca tam ekran RİTÜEL açılır — sabit KATEGORİ
-- soruları ("kariyer zirve yılın?", "kendini kaybettiğin yıl?" vb.), her
-- soruya kullanıcı veri-yeterli yıllardan BİR YIL seçer (ters yön: eski
-- sistemde yıl sabit, kategori seçiliyordu). Ritüel bir kez tamamlanınca
-- Journey kalıcı açılır (yıl bazlı yeniden kilitlenme YOK).
--
-- journey_year_milestones (0069) DOKUNULMUYOR — hâlâ anlatı motorunu besliyor
-- (narratives.ts career/love/social/vibe eksenleri). Bu, tamamen ayrı bir
-- katman: yalnızca kilidi açan ritüel.
-- ============================================================

-- ─────────────────────────────────────────────────────────────────────────
-- 1) Ritüel soru kataloğu — sabit 5 kategori (kod tarafında da senkron
--    tutulur, bkz. src/lib/journey/ritual-questions.ts)
-- ─────────────────────────────────────────────────────────────────────────
-- career_peak   — Kariyer/okul zirve yılın hangisiydi?
-- lost_year     — Kendini kaybettiğin yıl?
-- found_year    — Kendini bulduğun yıl?
-- love_year     — Aşkı bulduğun yıl?
-- inward_year   — Kendi içine kapandığın yıl?

create table if not exists public.journey_ritual_answers (
  user_id      uuid not null references auth.users(id) on delete cascade,
  question_key text not null check (question_key in (
    'career_peak', 'lost_year', 'found_year', 'love_year', 'inward_year'
  )),
  year         int  not null,
  answered_at  timestamptz not null default now(),
  primary key (user_id, question_key)
);

comment on table public.journey_ritual_answers is
  'JOURNEY-RITUAL: Journey kilidini açan ritüel ekranının cevapları. Sabit kategori sorusu → kullanıcının seçtiği yıl. journey_year_milestones''tan (anlatı içeriği) tamamen ayrı bir amaç — yalnızca kilit tetikleyicisi.';

alter table public.journey_ritual_answers enable row level security;

drop policy if exists "own ritual answers readable" on public.journey_ritual_answers;
create policy "own ritual answers readable"
  on public.journey_ritual_answers for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────
-- 2) RPC'ler
-- ─────────────────────────────────────────────────────────────────────────

-- Bir ritüel sorusunu cevapla (upsert — kullanıcı fikrini değiştirebilir).
create or replace function public.save_ritual_answer(
  p_user_id      uuid,
  p_question_key text,
  p_year         int
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  if p_question_key not in ('career_peak', 'lost_year', 'found_year', 'love_year', 'inward_year') then
    raise exception 'invalid_question_key';
  end if;

  -- Veri yetersiz bir yıl seçilemez — istemciye güvenilmez, kapı burada.
  if not public.year_has_enough_data(p_user_id, p_year) then
    raise exception 'insufficient_data_for_year';
  end if;

  insert into public.journey_ritual_answers (user_id, question_key, year)
  values (p_user_id, p_question_key, p_year)
  on conflict (user_id, question_key) do update
    set year = excluded.year,
        answered_at = now();
end;
$$;

-- Ritüelin durumu: 5 sorudan kaçı cevaplanmış + her birinin cevabı.
create or replace function public.get_ritual_state(p_user_id uuid)
returns table (question_key text, year int, answered boolean)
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
  )
  select
    keys.k,
    jra.year,
    (jra.year is not null) as answered
  from keys
  left join public.journey_ritual_answers jra
    on jra.user_id = p_user_id and jra.question_key = keys.k
  order by keys.k;
$$;

comment on function public.get_ritual_state is
  'JOURNEY-RITUAL: ritüelin 5 sorusunun durumu (cevaplanmış mı + hangi yıl). UI ritüel ekranında ilerleme göstermek için kullanır.';

-- Kilit durumu — ARTIK "tüm yılların recap'i izlenmiş + anketi dolu" değil,
-- "ritüelin 5 sorusu da cevaplanmış mı" (bir kez açılınca kalıcı kalır).
create or replace function public.get_journey_lock_status(p_user_id uuid)
returns table (
  unlocked         boolean,
  questions_total  int,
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
    select count(*)::int as n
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
  'JOURNEY-RITUAL (2026-07-14 revizyonu): kilit artık ritüelin 5 sabit kategori sorusunun tamamı cevaplanmış mı sorusuna dönüyor (eski "her yılın recap''i izlenmiş + anketi dolu" mantığının yerini aldı). Bir kez unlocked=true olunca kalıcı kalır — yeni yıl/recap geldikçe tekrar kilitlenmez.';

revoke execute on function public.save_ritual_answer(uuid, text, int) from public, anon;
revoke execute on function public.get_ritual_state(uuid) from public, anon;
grant execute on function public.save_ritual_answer(uuid, text, int) to authenticated, service_role;
grant execute on function public.get_ritual_state(uuid) to authenticated, service_role;
-- get_journey_lock_status zaten 0069'da grant edilmişti, CREATE OR REPLACE imzayı korudu.
