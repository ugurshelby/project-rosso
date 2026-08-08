-- ═══════════════════════════════════════════════════════════════════════════
-- 0255 — Mood çalışma alanı: kullanıcı düzenlemesi + export izi
--
-- EFENDİM'İN İSTEĞİ (2026-08-08):
--   "mood listeleri Rosso içinde düzenlenemiyor (yenile / sil / şarkı çıkar
--    → sonra Spotify'a ekle)" ve "CTA durumu kalıcı olsun (sayfa yenilenince
--    kaybolmasın)".
--
-- ÖLÇÜLEN SORUN:
--   `mood_pkg` yalnız CRON'un ürettiği paketi tutuyor (payload jsonb).
--   Kullanıcının çıkardığı şarkıların ve "Spotify'a eklendi" bilgisinin
--   HİÇBİR kalıcı izi yok — `MoodHero`'daki `addState` sadece React
--   state'inde yaşıyor, sayfa yenilenince kayboluyor.
--
-- TASARIM KARARI — neden `mood_pkg`'a kolon EKLENMEDİ:
--   `mood_pkg` cron'un çıktısı; her tazelemede `payload` yeniden yazılır.
--   Kullanıcı düzenlemesini oraya koymak, bir sonraki cron turunda sessizce
--   silinmesi demekti. Kullanıcı verisi ile üretilmiş veri AYRI tablolarda
--   durmalı — cron biri üzerinde, kullanıcı diğeri üzerinde çalışır.
--
-- ⚠ VERİ KAYBI YOK: bu migration yalnız YENİ tablo ekler. Mevcut hiçbir
--   tablo/kolon/politika değişmiyor, hiçbir satır silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.mood_workspace (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  mood_key    text        not null,

  -- Kullanıcının listeden ÇIKARDIĞI şarkılar (track_id dizisi).
  -- Neden "çıkarılanlar" tutuluyor da "kalanlar" değil: paket cron'la
  -- tazelenir ve yeni şarkılar gelir. Kalanları tutsaydık, tazeleme sonrası
  -- yeni şarkılar listede GÖRÜNMEZDİ (kullanıcı onları hiç seçmemişti).
  -- Çıkarılanları tutunca: yeni şarkılar otomatik görünür, kullanıcının
  -- reddettikleri gizli kalır. Niyet korunur.
  hidden_track_ids uuid[] not null default '{}',

  -- Spotify'a en son ne zaman aktarıldı. NULL = hiç aktarılmadı.
  -- CTA mantığı buna bakar: NULL ise "Spotify'a ekle", doluysa "Eklendi ✓".
  exported_at timestamptz,

  -- Aktarılan Spotify playlist'inin kimliği — "Spotify'da aç" bağlantısı için.
  exported_playlist_id text,

  updated_at  timestamptz not null default now(),

  primary key (user_id, mood_key),

  -- Mood anahtarı sözleşmesi: `MOODS` sabiti (lib/analytics/mood.ts) ve
  -- `build_mood_pkg` (0169) ile AYNI beş anahtar. Ayrışırsa yazma reddedilir.
  constraint mood_workspace_key_gecerli
    check (mood_key in ('gece3','gecesurus','gunduz','odak','sabah'))
);

comment on table public.mood_workspace is
  'Mood listelerinin KULLANICI tarafı: gizlenen şarkılar + Spotify export izi. '
  'mood_pkg cron üretimidir, burası kullanıcı niyetidir — ikisi ayrı tutulur '
  'ki cron tazelemesi kullanıcı düzenlemesini silmesin.';

comment on column public.mood_workspace.hidden_track_ids is
  'Kullanıcının çıkardığı şarkılar. "Kalanlar" değil "çıkarılanlar" tutulur: '
  'cron yeni şarkı getirince otomatik görünsün, reddedilenler gizli kalsın.';

-- ── RLS — mevcut desenle birebir aynı (playlists tablosundaki dört politika)
alter table public.mood_workspace enable row level security;

create policy "Kullanici kendi mood calisma alanini gorebilir"
  on public.mood_workspace for select
  using ((select auth.uid()) = user_id);

create policy "Kullanici kendi mood calisma alanini ekleyebilir"
  on public.mood_workspace for insert
  with check ((select auth.uid()) = user_id);

create policy "Kullanici kendi mood calisma alanini guncelleyebilir"
  on public.mood_workspace for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Kullanici kendi mood calisma alanini silebilir"
  on public.mood_workspace for delete
  using ((select auth.uid()) = user_id);

-- ── Okuma: tek çağrıda çalışma alanını getir (yoksa boş varsayılan döner)
create or replace function public.get_mood_workspace(p_mood_key text)
returns table (
  hidden_track_ids uuid[],
  exported_at timestamptz,
  exported_playlist_id text
)
language sql
stable
security invoker           -- RLS uygulansın: kullanıcı yalnız kendisini görür
set search_path = public
as $$
  select
    coalesce(w.hidden_track_ids, '{}'::uuid[]),
    w.exported_at,
    w.exported_playlist_id
  from (select 1) dummy
  left join public.mood_workspace w
    on w.user_id = (select auth.uid()) and w.mood_key = p_mood_key;
$$;

comment on function public.get_mood_workspace(text) is
  'Mood çalışma alanı — kayıt yoksa boş dizi + NULL döner (çağıran taraf '
  'ayrıca "var mı" kontrolü yapmasın diye LEFT JOIN).';

-- ── Yazma: şarkı gizle / geri getir
create or replace function public.set_mood_hidden_tracks(
  p_mood_key text,
  p_hidden uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.mood_workspace (user_id, mood_key, hidden_track_ids, updated_at)
  values ((select auth.uid()), p_mood_key, coalesce(p_hidden, '{}'::uuid[]), now())
  on conflict (user_id, mood_key) do update
    set hidden_track_ids = excluded.hidden_track_ids,
        updated_at = now();
end;
$$;

-- ── Yazma: export damgası (Spotify'a aktarıldı)
create or replace function public.mark_mood_exported(
  p_mood_key text,
  p_playlist_id text default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.mood_workspace
    (user_id, mood_key, exported_at, exported_playlist_id, updated_at)
  values
    ((select auth.uid()), p_mood_key, now(), p_playlist_id, now())
  on conflict (user_id, mood_key) do update
    set exported_at = now(),
        exported_playlist_id = coalesce(excluded.exported_playlist_id,
                                        mood_workspace.exported_playlist_id),
        updated_at = now();
end;
$$;

comment on function public.mark_mood_exported(text, text) is
  'Spotify aktarımını damgalar. CTA durumu buna bakar: exported_at NULL ise '
  '"Spotify''a ekle", doluysa "Eklendi" + "Spotify''da aç".';
