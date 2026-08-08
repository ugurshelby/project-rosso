-- ============================================================================
-- 0179 — A7: YourLibrary'nin `albums` + `artists` bölümleri
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P4
--
-- Bugün parser yalnız `tracks`'i okuyor (`account_data_parser.py:54`);
-- `albums` ve `artists` sessizce atılıyor.
--
-- ── NEDEN DEĞERLİ ──────────────────────────────────────────────────────────
-- Plan: *"albüm kaydetmek beğenmekten güçlü niyet sinyali"*. Tek şarkı
-- beğenmek anlık bir tepkidir; bir albümü kütüphaneye eklemek "bunu bütün
-- olarak istiyorum" demektir. Sanatçı takibi de benzer: kalıcı bağlılık.
--
-- ── NEDEN AYRI TABLO (liked_songs_events'e sıkıştırmak yerine) ─────────────
-- `liked_songs_events.spotify_uri` bir TRACK uri'si varsayıyor ve tüm
-- tüketiciler (A2, A4, taste) bunu böyle okuyor. Albüm/sanatçı uri'lerini
-- oraya karıştırmak, bugün doğru çalışan üç sorguyu sessizce bozardı.
--
-- ── SNAPSHOT, OLAY DEĞİL ───────────────────────────────────────────────────
-- YourLibrary.json bir ANLIK GÖRÜNTÜ: "şu an kütüphanemde bunlar var" der,
-- ne zaman eklendiğini söylemez. Bu yüzden tablo olay değil DURUM tutar;
-- her içe aktarımda o kaynak için satırlar tazelenir.

create table if not exists public.user_saved_library (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  -- 'album' | 'artist' — track'ler liked_songs_events'te kalır
  item_type     text not null check (item_type in ('album', 'artist')),
  spotify_uri   text not null,
  name          text,
  platform      text not null default 'spotify',
  import_job_id uuid,
  imported_at   timestamptz not null default now(),
  unique (user_id, item_type, spotify_uri)
);

comment on table public.user_saved_library is
  'A7 — YourLibrary.json albums/artists bölümü. SNAPSHOT (durum), olay değil: '
  'ZIP ne zaman eklendiğini söylemez. Track''ler liked_songs_events''te kalır.';

create index if not exists user_saved_library_user_type_idx
  on public.user_saved_library (user_id, item_type);

-- ── RLS: kullanıcı yalnız kendi kütüphanesini görür ────────────────────────
alter table public.user_saved_library enable row level security;

drop policy if exists user_saved_library_select_own on public.user_saved_library;
create policy user_saved_library_select_own
  on public.user_saved_library
  for select
  using (user_id = auth.uid());

-- Yazma yalnız worker (service_role) — RLS'i bypass eder, ayrı politika yok.

-- ─────────────────────────────────────────────────────────────────────────────
-- Okuma RPC'si — sayfalı, IDOR guard'lı
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.saved_library_page(
  p_user_id uuid,
  p_item_type text,
  p_limit int default 50,
  p_offset int default 0
)
returns table(
  spotify_uri text,
  name text,
  imported_at timestamptz,
  total_count bigint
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

  if p_item_type not in ('album', 'artist') then
    raise exception 'gecersiz item_type: %', p_item_type;
  end if;

  return query
  with rows_ as (
    select l.spotify_uri, l.name, l.imported_at
    from public.user_saved_library l
    where l.user_id = p_user_id and l.item_type = p_item_type
  ),
  counted as (select count(*) as total from rows_)
  select r.spotify_uri, r.name, r.imported_at, c.total
  from rows_ r cross join counted c
  order by r.name asc nulls last
  limit greatest(p_limit, 1)
  offset greatest(p_offset, 0);
end;
$$;

grant execute on function public.saved_library_page(uuid, text, int, int) to authenticated, service_role;
