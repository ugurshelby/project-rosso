-- FAZ RECAP-R6 — Musical Journey
--
-- Anlatı motoru (24 modül → 256 kombinasyon) Oturum 23'te kodlandı ama hiçbir yere
-- bağlı değildi. Girdisi dinleme verisinden TÜRETİLMİYOR — MILESTONES anketiyle
-- SORULUYOR (rosso-recap-module.md §5.1). Kimsenin kariyerinin "kaotik" mi geçtiğini
-- Spotify verisinden çıkaramayız; anlatı kuralları da "olay uydurma yasak" diyor.
--
-- Bu migration modülün eksik omurgasını kurar: izleme takibi + anket + arc.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) recap_views — "bu recap'i sonuna kadar izledi mi"
--
-- ŞU AN BÖYLE BİR KAYIT HİÇ YOK. Kilit kuralı (§5.2) "tüm yıllık recap'ler izlenmiş
-- olmalı" diyor → izlemeyi bilmeden kilidi açamayız.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.recap_views (
  user_id   uuid not null references auth.users(id) on delete cascade,
  recap_id  uuid not null references public.recaps(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, recap_id)
);

comment on table public.recap_views is
  'FAZ R6: hangi recap sonuna kadar izlendi. Musical Journey kilidi buna bakar (§5.2).';

alter table public.recap_views enable row level security;

drop policy if exists "own recap views readable" on public.recap_views;
create policy "own recap views readable"
  on public.recap_views for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) journey_milestones — 4 anket cevabı (Kariyer · Aşk · Sosyal · Vibe)
--
-- CHECK değerleri anlatı motorunun tiplerine (src/lib/journey/narratives.ts) ve
-- data/narrative-modules.json anahtarlarına BİREBİR bağlı. DB'ye motorun bilmediği
-- bir değer girerse assembleJourneyNarrative() "Missing narrative module" atar —
-- bu yüzden kısıt burada, veri kapısında duruyor.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.journey_milestones (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  career     text not null check (career in ('focused', 'chaotic', 'static', 'searching')),
  love       text not null check (love   in ('stormy', 'peaceful', 'lone_wolf', 'complicated')),
  social     text not null check (social in ('lone_ranger', 'crowded', 'safe_harbor', 'selective')),
  vibe       text not null check (vibe   in ('transformation', 'struggle', 'pause', 'discovery')),
  answered_at timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.journey_milestones is
  'FAZ R6: MILESTONES anketinin 4 cevabı. Anlatı motorunun (narratives.ts) preset tipleriyle birebir — CHECK''ler o sözleşmeyi korur. KVKK: kullanıcının beyan ettiği kişisel yıl değerlendirmesi, gizlilik metninde beyan edilir.';

alter table public.journey_milestones enable row level security;

drop policy if exists "own milestones readable" on public.journey_milestones;
create policy "own milestones readable"
  on public.journey_milestones for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) journey_arc — kullanıcı başına anlatı özeti (§10.3)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.journey_arc (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  payload      jsonb not null,
  generated_at timestamptz not null default now()
);

comment on table public.journey_arc is
  'FAZ R6: kronolojik akış (ilk→son şarkı), zevk evrimi/drift, dönem obsesyonları, deterministik dönem isimleri (§10.5).';

alter table public.journey_arc enable row level security;

drop policy if exists "own arc readable" on public.journey_arc;
create policy "own arc readable"
  on public.journey_arc for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- RPC'ler
-- ─────────────────────────────────────────────────────────────────────────────

-- Story-deck sonuna gelince çağrılır.
create or replace function public.mark_recap_viewed(p_user_id uuid, p_recap_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;
  -- Recap gerçekten bu kullanıcının mı? Başkasının recap'ini "izledim" diyemesin.
  if not exists (select 1 from public.recaps r where r.id = p_recap_id and r.user_id = p_user_id) then
    raise exception 'not_found';
  end if;

  insert into public.recap_views (user_id, recap_id)
  values (p_user_id, p_recap_id)
  on conflict (user_id, recap_id) do nothing;
end;
$$;

-- 4 anket cevabı. Tekrar cevaplanabilir (fikir değişebilir) — upsert.
create or replace function public.save_journey_milestones(
  p_user_id uuid,
  p_career text,
  p_love text,
  p_social text,
  p_vibe text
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

  insert into public.journey_milestones (user_id, career, love, social, vibe)
  values (p_user_id, p_career, p_love, p_social, p_vibe)
  on conflict (user_id) do update
    set career = excluded.career,
        love = excluded.love,
        social = excluded.social,
        vibe = excluded.vibe,
        updated_at = now();
  -- Geçersiz preset gelirse CHECK kısıtı patlar — bilinçli. Motorun bilmediği bir
  -- değer DB'ye girerse anlatı üretimi "Missing narrative module" ile çöker.
end;
$$;

-- Kilit durumu: açık mı, değilse EKSİK NE? (UI dürüst bir "şunlar kaldı" gösterebilsin)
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
  y as (
    select r.id
    from public.recaps r, guard
    where r.user_id = p_user_id and r.period_type = 'year'
  ),
  v as (
    select count(*)::int as n
    from y join public.recap_views rv
      on rv.recap_id = y.id and rv.user_id = p_user_id
  ),
  m as (
    select exists (
      select 1 from public.journey_milestones jm, guard
      where jm.user_id = p_user_id
    ) as answered
  )
  select
    -- Kilit (§5.2): SAHİP OLDUĞU tüm yıllık recap'ler izlenmiş + anket cevaplanmış.
    -- Hiç yıllık recap yoksa kilit AÇILMAZ (0 = 0 tuzağına düşme) — anlatacak yıl yok.
    ((select count(*) from y) > 0
      and (select n from v) = (select count(*) from y)
      and (select answered from m)) as unlocked,
    (select count(*)::int from y) as yearly_total,
    (select n from v) as yearly_viewed,
    (select answered from m) as milestones_answered
  from guard;
$$;

comment on function public.get_journey_lock_status is
  'FAZ R6 kilit (§5.2): sahip olunan TÜM yıllık recap''ler izlenmiş + 4 anket sorusu cevaplanmış. Eksik ne olduğunu da döndürür ki UI dürüst bir ilerleme gösterebilsin.';

-- SECURITY DEFINER fonksiyonlar REST'te varsayılan olarak anon'a açılır (linter 0028).
-- Bunlar kullanıcının kendi verisi — anon'a kapalı.
revoke execute on function public.mark_recap_viewed(uuid, uuid) from public, anon;
revoke execute on function public.save_journey_milestones(uuid, text, text, text, text) from public, anon;
revoke execute on function public.get_journey_lock_status(uuid) from public, anon;
grant execute on function public.mark_recap_viewed(uuid, uuid) to authenticated, service_role;
grant execute on function public.save_journey_milestones(uuid, text, text, text, text) to authenticated, service_role;
grant execute on function public.get_journey_lock_status(uuid) to authenticated, service_role;
