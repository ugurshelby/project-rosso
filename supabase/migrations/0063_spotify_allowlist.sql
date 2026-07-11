-- FAZ 6 — Spotify kullanıcı kabulü (Dev Mode allowlist)
--
-- Bağlam: Spotify Dev Mode Client ID başına yalnız 5 kullanıcı kabul eder ve
-- allowlist'e ekleme YALNIZ Dashboard'dan, ELLE yapılır — API yoktur (B17).
-- Elle ekleme kalıyor; ortadan kalkan şey "kör arama": admin artık kimi, hangi
-- e-postayla ekleyeceğini kesin biliyor ve sonucu sistem doğruluyor.
--
-- Kritik ayrım: Spotify 403 ≠ 401. 403'te token SAĞLAMDIR, sorun izindir —
-- bu yüzden is_active'e dokunulmaz (B3).

-- 6.1 — Spotify kimliğini bağlantı anında sakla.
-- Kullanıcının Rosso e-postası ile Spotify e-postası aynı OLMAYABİLİR;
-- allowlist'e Spotify'daki gidecek. Tahmine yer bırakmıyoruz.
alter table public.platform_connections
  add column if not exists spotify_email text,
  add column if not exists spotify_user_id text;

comment on column public.platform_connections.spotify_email is
  'Spotify hesabının e-postası (/v1/me, user-read-email izni). Allowlist''e bu eklenir. /v1/me''nin kendisi 403 verirse null kalır.';
comment on column public.platform_connections.spotify_user_id is
  'Spotify kullanıcı kimliği (/v1/me → id).';

-- 6.2 — Erişim istekleri.
-- Kullanıcı Spotify'ı bağladığı an kayıt açılır (403 beklemez):
--   pending  → allowlist dışı ya da kapasite dolu, admin eklemeli
--   approved → admin Dashboard'a ekledi, ilk başarılı senkron bekleniyor
--   active   → veri akıyor, doğrulandı
--   rejected → alınmayacak
create table if not exists public.spotify_allowlist_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  spotify_email text,
  spotify_user_id text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'active', 'rejected')),
  note text,
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  activated_at timestamptz,
  unique (user_id)
);

comment on table public.spotify_allowlist_requests is
  'FAZ 6: Spotify Dev Mode allowlist kabul kuyruğu. Ekleme elle (API yok); bu tablo kimin hangi e-postayla ekleneceğini ve sonucun doğrulanmasını izler.';

create index if not exists idx_spotify_allowlist_status
  on public.spotify_allowlist_requests (status, requested_at desc);

alter table public.spotify_allowlist_requests enable row level security;

-- Kullanıcı yalnız kendi isteğinin durumunu görür ("sıradasın" mesajı için).
-- Yazma yalnız service_role'da (callback route + worker) — kullanıcı kendini
-- 'active' işaretleyemesin.
drop policy if exists "own allowlist request readable" on public.spotify_allowlist_requests;
create policy "own allowlist request readable"
  on public.spotify_allowlist_requests
  for select
  using (auth.uid() = user_id);

-- 6.4 — Kapasite göstergesi.
-- Dev Mode tavanı 5. "Dolu" sayılan: allowlist'e fiilen eklenmiş olanlar
-- (approved + active). pending henüz Spotify'a eklenmedi, yer işgal etmez.
create or replace function public.get_spotify_capacity()
returns table (used int, limit_total int, pending int)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    (select count(*)::int from public.spotify_allowlist_requests
      where status in ('approved', 'active')) as used,
    5 as limit_total,
    (select count(*)::int from public.spotify_allowlist_requests
      where status = 'pending') as pending
  where auth.role() = 'service_role';
$$;

comment on function public.get_spotify_capacity is
  'FAZ 6: Spotify Dev Mode kapasitesi (kaç/5 dolu). Yalnız admin paneli (service_role) çağırır.';

-- SECURITY DEFINER fonksiyon varsayılan olarak REST'te anon+authenticated'a açılır
-- (Supabase linter 0028/0029). İçindeki auth.role() kontrolü veri sızdırmasa da
-- fonksiyonun API yüzeyinde durmasına gerek yok — saldırı yüzeyini daraltıyoruz.
revoke execute on function public.get_spotify_capacity() from public, anon, authenticated;
grant execute on function public.get_spotify_capacity() to service_role;

-- Geriye dönük dolgu: bu tablo yokken bağlanmış kullanıcılar.
-- Onlar zaten allowlist'teler (Uğur + Ferzan) ama kuyrukta izleri yok — panel
-- "0/5 dolu" yalanını söylerdi. Kanıt: aktif bağlantı + son 14 günde Spotify
-- play_events → 403 yemiyorlar, yani erişimleri gerçekten var.
-- (spotify_email null kalır; user-read-email izni o bağlantılarda yoktu.)
insert into public.spotify_allowlist_requests
  (user_id, spotify_email, spotify_user_id, status, activated_at)
select pc.user_id, pc.spotify_email, pc.spotify_user_id, 'active', now()
from public.platform_connections pc
where pc.platform = 'spotify'
  and pc.is_active
  and exists (
    select 1 from public.play_events pe
    where pe.user_id = pc.user_id
      and pe.platform = 'spotify'
      and pe.played_at > now() - interval '14 days'
  )
on conflict (user_id) do nothing;
