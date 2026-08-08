-- FAZ JOURNEY-1 — Yıl bazlı anket + minimum veri eşiği + çoklu seçim
--
-- ÜÇ SORUN (Efendim bildirdi 2026-07-12, canlı ölçümle doğrulandı):
--
-- 1) ANKET YIL BİLMİYOR. journey_milestones user_id PRIMARY KEY — kullanıcı başına
--    TEK satır. Ama soru "O YIL nasıl geçti?" diyor. 8,7 yıllık hayat tek cevap
--    setine indirgeniyordu; 2020'nin açlığı ile 2025'in yerleşmesi aynı anlatıyı
--    alıyordu. Kullanıcı "kendime yakın cevabı bulamadım" diyor — haklı: soru bir
--    yılı soruyor, sistem tüm hayatı kaydediyor. Doğru cevap YOKTU.
--
-- 2) BOŞ YILA RECAP ÜRETİLİYOR. Canlı: 2018 recap'i var, içinde 0 şarkı.
--    2017 = 11 şarkı, 2019 = 56. Kilit "TÜM yıllık recap'ler izlensin" dediği için
--    kullanıcı BOŞ bir yılı izlemeye ve hakkında anket doldurmaya zorlanıyordu.
--    Olmayan verinin üstüne soru sorulmaz.
--
-- 3) SEÇENEKLER BİRBİRİNİ DIŞLIYOR. "Kaotik" mi "Arayış içinde" mi? İkisi de
--    olabilir. Tek seçim, 4 seçenek → kimse kendini tam bulamıyor.
--
-- ── ÇÖZÜM (Efendim kararı) ──
-- • Minimum eşik: >= 500 dinleme VE >= 3 aktif ay. Veri bunu kendi gösteriyor —
--   uçurum var: 2019 = 73 dinleme, 2020 = 10.432. Eşik ikisinin arasında.
-- • Anket YIL BAZLI: (user_id, year) primary key. Yalnız eşiği geçen yıllar sorulur.
-- • ÇOKLU SEÇİM: her eksen text[] (1-2 değer). Anlatı motoru harmanlar.
--
-- Geriye dönük: mevcut tek-satır cevap SİLİNMEZ; en çok dinlenen yıla taşınır.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Yıllık veri yeterliliği — TEK OTORİTE
--
-- Hem recap üretimi hem Journey kilidi buradan sorar. İki yerde iki farklı eşik
-- olursa (B19 deseni) sistem kendi kendine yalan söyler.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.year_has_enough_data(p_user_id uuid, p_year int)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(
    (select count(*) >= 500
        and count(distinct date_trunc('month', pe.played_at)) >= 3
     from public.play_events pe
     where pe.user_id = p_user_id
       and pe.played_at >= make_date(p_year, 1, 1)
       and pe.played_at <  make_date(p_year + 1, 1, 1)),
    false);
$$;

comment on function public.year_has_enough_data is
  'JOURNEY-1: bir yıl recap/anket için yeterli veriye sahip mi (>=500 dinleme VE >=3 aktif ay). Eşik verinin kendisinden: 2019=73 dinleme, 2020=10.432 — arada uçurum var. TEK OTORİTE: recap üretimi de kilit de buraya sorar.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Anket → YIL BAZLI + ÇOKLU SEÇİM
--
-- Eski tablo (tek satır) yeni tabloya taşınır, sonra düşürülür.
-- text[] + CHECK: her eksende 1-2 değer, hepsi bilinen preset olmalı.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.journey_year_milestones (
  user_id     uuid not null references auth.users(id) on delete cascade,
  year        int  not null,
  career      text[] not null,
  love        text[] not null,
  social      text[] not null,
  vibe        text[] not null,
  answered_at timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, year),

  -- 1-2 seçim (çoklu seçim kararı: "Kaotik AMA arayışta" diyebilmeli)
  constraint career_len check (array_length(career, 1) between 1 and 2),
  constraint love_len   check (array_length(love,   1) between 1 and 2),
  constraint social_len check (array_length(social, 1) between 1 and 2),
  constraint vibe_len   check (array_length(vibe,   1) between 1 and 2),

  -- Motorun BİLDİĞİ değerler (narratives.ts + narrative-modules.json ile birebir).
  -- Kapı burada: motorun tanımadığı bir değer DB'ye girerse anlatı üretimi çöker.
  constraint career_vals check (career <@ array[
    'focused','chaotic','static','searching','new_start','burnt_out']::text[]),
  constraint love_vals check (love <@ array[
    'stormy','peaceful','lone_wolf','complicated','new_love','healing']::text[]),
  constraint social_vals check (social <@ array[
    'lone_ranger','crowded','safe_harbor','selective','drifting','rebuilding']::text[]),
  constraint vibe_vals check (vibe <@ array[
    'transformation','struggle','pause','discovery','momentum','reckoning']::text[])
);

comment on table public.journey_year_milestones is
  'JOURNEY-1: MILESTONES anketi ARTIK YIL BAZLI (eski journey_milestones kullanıcı başına tek satırdı ama soru "o yıl" diyordu — cevaplanamaz bir soruydu). Her eksen 1-2 seçim (çoklu). Yalnız year_has_enough_data() geçen yıllar sorulur. KVKK: kullanıcının beyan ettiği kişisel yıl değerlendirmesi.';

alter table public.journey_year_milestones enable row level security;

drop policy if exists "own year milestones readable" on public.journey_year_milestones;
create policy "own year milestones readable"
  on public.journey_year_milestones for select using (auth.uid() = user_id);

-- ── Geriye dönük taşıma: eski tek-satır cevabı EN ÇOK DİNLENEN yıla ata ───────
-- Kullanıcı o cevabı bir yıl düşünerek verdi; hangi yıl olduğunu bilemeyiz ama
-- en yoğun yılı en olası aday saymak, cevabı çöpe atmaktan iyidir. Kullanıcı
-- yeni ankette istediği gibi düzeltir (upsert).
do $$
declare
  r record;
  v_year int;
begin
  if exists (select 1 from information_schema.tables
             where table_schema='public' and table_name='journey_milestones') then
    for r in select * from public.journey_milestones loop
      select extract(year from pe.played_at)::int into v_year
      from public.play_events pe
      where pe.user_id = r.user_id
      group by 1 order by count(*) desc limit 1;

      if v_year is not null and public.year_has_enough_data(r.user_id, v_year) then
        insert into public.journey_year_milestones
          (user_id, year, career, love, social, vibe, answered_at)
        values
          (r.user_id, v_year, array[r.career], array[r.love], array[r.social],
           array[r.vibe], r.answered_at)
        on conflict (user_id, year) do nothing;
      end if;
    end loop;
  end if;
end $$;

drop table if exists public.journey_milestones cascade;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) RPC'ler
-- ─────────────────────────────────────────────────────────────────────────────

-- Bir yılın anketini kaydet (upsert — fikir değişebilir).
create or replace function public.save_year_milestones(
  p_user_id uuid,
  p_year    int,
  p_career  text[],
  p_love    text[],
  p_social  text[],
  p_vibe    text[]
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

  -- Veri yetersiz bir yıla anket YAZILAMAZ. Olmayan verinin üstüne soru sorulmaz —
  -- bu kural UI'da da var ama kapı burada duruyor (istemciye güvenilmez).
  if not public.year_has_enough_data(p_user_id, p_year) then
    raise exception 'insufficient_data_for_year';
  end if;

  insert into public.journey_year_milestones
    (user_id, year, career, love, social, vibe)
  values (p_user_id, p_year, p_career, p_love, p_social, p_vibe)
  on conflict (user_id, year) do update
    set career = excluded.career,
        love   = excluded.love,
        social = excluded.social,
        vibe   = excluded.vibe,
        updated_at = now();
end;
$$;

-- Kullanıcının anket doldurması GEREKEN yılları + doldurup doldurmadığını döndür.
-- UI "şu yıllar kaldı" diye dürüst bir ilerleme gösterebilsin.
create or replace function public.get_journey_survey_state(p_user_id uuid)
returns table (year int, answered boolean, play_count bigint)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  yrs as (
    select extract(year from pe.played_at)::int as y,
           count(*) as n,
           count(distinct date_trunc('month', pe.played_at)) as months
    from public.play_events pe, guard
    where pe.user_id = p_user_id
    group by 1
  )
  select yrs.y,
         exists (select 1 from public.journey_year_milestones m
                 where m.user_id = p_user_id and m.year = yrs.y),
         yrs.n
  from yrs
  where yrs.n >= 500 and yrs.months >= 3   -- year_has_enough_data ile AYNI eşik
  order by yrs.y;
$$;

comment on function public.get_journey_survey_state is
  'JOURNEY-1: anket sorulacak yıllar (veri eşiğini geçenler) + her biri cevaplandı mı. Veri yetersiz yıllar (Efendim: 2017=14, 2018=0, 2019=73 dinleme) HİÇ SORULMAZ.';

-- ── Kilit: yalnız VERİ YETERLİ yılların recap''i izlenmiş + o yılların anketi dolu ──
create or replace function public.get_journey_lock_status(p_user_id uuid)
returns table (
  unlocked boolean,
  yearly_total int,
  yearly_viewed int,
  milestones_answered boolean
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with guard as (
    select 1 where p_user_id = auth.uid() or auth.role() = 'service_role'
  ),
  -- YALNIZ veri yeterli yıllar sayılır. Boş 2018'in recap'ini izlemeye zorlamak
  -- kullanıcıyı olmayan verinin önünde bekletmekti (Efendim bildirdi).
  y as (
    select r.id, r.period_label::int as yr
    from public.recaps r, guard
    where r.user_id = p_user_id
      and r.period_type = 'year'
      and r.period_label ~ '^[0-9]{4}$'
      and public.year_has_enough_data(p_user_id, r.period_label::int)
  ),
  v as (
    select count(*)::int as n
    from y join public.recap_views rv
      on rv.recap_id = y.id and rv.user_id = p_user_id
  ),
  m as (
    select count(*)::int as n
    from public.journey_year_milestones jm, guard
    where jm.user_id = p_user_id
      and jm.year in (select yr from y)
  )
  select
    ((select count(*) from y) > 0
      and (select n from v) = (select count(*) from y)
      and (select n from m) = (select count(*) from y)) as unlocked,
    (select count(*)::int from y),
    (select n from v),
    -- "anket tamam" = veri yeterli TÜM yılların anketi dolu
    ((select count(*) from y) > 0 and (select n from m) = (select count(*) from y))
  from guard;
$$;

comment on function public.get_journey_lock_status is
  'JOURNEY-1 kilit: VERİ YETERLİ yılların recap''i izlenmiş + o yılların anketi dolu. Veri yetersiz yıllar (2017/2018/2019) kilidi ETKİLEMEZ — boş yıl hakkında soru sorulmaz. Efendim kararı: "olmayan veri üstüne ben ne soru cevaplayacağım ki?"';

-- Eski RPC (4 skaler parametre) artık geçersiz — yerini save_year_milestones aldı.
drop function if exists public.save_journey_milestones(uuid, text, text, text, text);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) Veri YETERSİZ yılların mevcut recap'lerini temizle (Efendim kararı)
--
-- Canlıda 2018 için 0 ŞARKILIK bir recap duruyor; 2017 (11 şarkı) ve 2019 (56)
-- da öyle. Kilit artık bunları saymıyor ama arşivde durup açılabiliyorlar →
-- kullanıcı boş bir ekranla karşılaşıyor.
--
-- Veri kaybı YOK: recap play_events'ten türetilmiş bir görünüm, her an yeniden
-- üretilebilir. Journey zaman çizgisinde bu yıllar "sessizlik" perdesi olarak
-- zaten gösterilecek — boşluk da hikâyenin parçası, ama SAHTE bir recap değil.
delete from public.recaps r
where r.period_type = 'year'
  and r.period_label ~ '^[0-9]{4}$'
  and not public.year_has_enough_data(r.user_id, r.period_label::int);

revoke execute on function public.year_has_enough_data(uuid, int) from public, anon;
revoke execute on function public.save_year_milestones(uuid, int, text[], text[], text[], text[]) from public, anon;
revoke execute on function public.get_journey_survey_state(uuid) from public, anon;
revoke execute on function public.get_journey_lock_status(uuid) from public, anon;
grant execute on function public.year_has_enough_data(uuid, int) to authenticated, service_role;
grant execute on function public.save_year_milestones(uuid, int, text[], text[], text[], text[]) to authenticated, service_role;
grant execute on function public.get_journey_survey_state(uuid) to authenticated, service_role;
grant execute on function public.get_journey_lock_status(uuid) to authenticated, service_role;
