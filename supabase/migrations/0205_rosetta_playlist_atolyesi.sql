-- ============================================================================
-- 0205 — Rosetta PLAYLIST ATÖLYESİ (Efendim'in kararı, 2026-08-04)
-- ============================================================================
-- YÖN DEĞİŞİKLİĞİ. Efendim: "hâlâ çok uzun mesai."
--
-- Ölçüldü (2026-08-04): eski akış 130 kart önüne koyuyordu (40 şarkı + 30
-- sanatçı + 60 playlist), kart başına 33 çip. ~65 dakika. Oysa:
--   · 39 listenin yalnız 14'ü CANLI (son 90 günde 50+ dinleme)
--   · 40 aday şarkının 10'u HİÇBİR listede yok — etiketlemek hiçbir anayasayı
--     beslemiyordu, saf israf
--   · sanatçı/playlist etiketi motoru zaten HİÇ beslemiyor (0197 yalnız
--     `is_anchor` + `track` okur)
--
-- YENİ MODEL: soru sorulmuyor, SEÇİM yaptırılıyor.
--   /rosetta            → playlist ızgarası (dönemsel 73 arşiv HARİÇ = 39 liste)
--   /rosetta/[id]       → detay: yakışanlar · bozanlar · ad önerisi · yenile
--   Kullanıcı "bu kalsın / bu gitsin / bunu bir daha önerme" der. Bitti.
--
-- ── İKİ AŞAMALI ÇIKARMA (Efendim'in açık kararı) ───────────────────────────
-- "önce onay ister sonra Rosso'dan çıkar, senkron et diyince Spotify'da da
-- çıkartılır." Yani Rosso'daki işaret ile dış dünya AYRI iki adım:
--   1. `pending_removal` işaretlenir → Rosso'da çıkmış görünür, Spotify AYNI
--   2. Kullanıcı "senkron et" der → Spotify'dan gerçekten silinir
-- Bu yüzden `synced_at` ayrı bir kolon: işaret ≠ uygulanmış.
-- ⚠ Silme geri alınamaz; tek adımda olsaydı yanlış tık playlist bozardı.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız CREATE TABLE/INDEX/POLICY. Mevcut hiçbir tabloya/RPC'ye DOKUNULMUYOR.
-- 0196-0204 motoru DURUYOR — "bozan şarkılar" listesini `rosetta_gate` üretecek.
-- İki kez çalışsa patlamaz.
-- ============================================================================

-- ── 1. Öneri geri bildirimi (şarkı × playlist) ─────────────────────────────
-- Kullanıcının bir öneri hakkındaki KALICI kararı. Öneri algoritması sonra
-- kurulacak (Efendim: "öneri algoritmasını şimdi kurma") ama kararlar kalıcı
-- olmalı — algoritma değişince kullanıcının "bunu bir daha önerme"si silinmez.
--
-- ⚠ `decision` ile `pending_removal` AYRI şeyler:
--   `decision`      = kullanıcının görüşü (kalıcı, algoritmaya girdi)
--   `pending_removal` = dış dünyaya uygulanacak eylem (geçici, senkronla biter)
create table if not exists public.rosetta_track_decision (
  id            uuid        not null default gen_random_uuid() primary key,
  user_id       uuid        not null references auth.users(id) on delete cascade,
  playlist_id   uuid        not null references public.playlists(id) on delete cascade,
  track_id      uuid        not null references public.tracks(id) on delete cascade,
  -- never_suggest : "bu şarkıyı bu listeye BİR DAHA ÖNERME"
  -- keep          : "bu KALICI, bozuyor deme" (bekçi ne derse desin)
  -- remove        : "bu gitsin" — Rosso'da çıkmış sayılır
  -- add           : "bunu ekle" — öneriden seçildi, Spotify'a eklenmeyi bekliyor
  -- ⚠ `add` da `remove` gibi İKİ AŞAMALI: işaretlenir, sonra senkronlanır.
  -- Aynı `synced_at` kolonunu paylaşırlar; tek "senkron et" düğmesi hem
  -- eklemeleri hem çıkarmaları uygular (Efendim: "istediğim ekleme
  -- çıkarmalar yapılacak" — tek işlem).
  decision      text        not null check (decision in ('never_suggest','keep','remove','add')),
  -- Spotify'a uygulandı mı? `remove` için anlamlı; null = henüz senkronlanmadı.
  -- ⚠ Bu kolon "işaretledim" ile "dış dünyada oldu"yu AYIRIR. Tek boolean
  -- olsaydı senkron hatası sessizce "oldu" görünürdü.
  synced_at     timestamptz,
  note          text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, playlist_id, track_id)
);

comment on table public.rosetta_track_decision is
  'Rosetta atolyesi (0205): kullanicinin sarki x playlist karari. never_suggest/keep/remove. synced_at = Spotify''a UYGULANDI (isaret != uygulanmis - iki asamali cikarma, Efendim karari 2026-08-04).';

create index if not exists idx_rosetta_decision_playlist
  on public.rosetta_track_decision (user_id, playlist_id);

-- Senkron bekleyenleri bulmak icin kismi indeks — ucuz ve sik sorgulanacak.
create index if not exists idx_rosetta_decision_pending_sync
  on public.rosetta_track_decision (user_id, playlist_id)
  where decision in ('remove','add') and synced_at is null;

-- ── 2. Önerilen YENİ playlist'ler ──────────────────────────────────────────
-- Kütüphanede olmayan, sistemin önerdiği listeler. Kullanıcı içinden şarkı
-- atar, sonra "Spotify'a ekle" der.
--
-- ⚠ `source` kaynağı söyler çünkü Efendim iki kaynağı da istedi:
--   'library'  = kendi dinlediklerinden farklı kesit (dış API YOK)
--   'discovery'= Spotify'dan yeni keşif (⚠ dış API — 250ms geçit + cooldown,
--                CLAUDE.md §4.2; 6,4 saat ceza dersi)
--   'weekly'   = HAFTALIK DISCOVER (aşağıda §2b)
-- Kaynak kolonu olmasa kullanıcı "bunu hiç duymadım" ile "bunu unutmuşum"u
-- ayırt edemezdi — ikisi çok farklı duygular.
create table if not exists public.rosetta_suggested_playlist (
  id            uuid        not null default gen_random_uuid() primary key,
  user_id       uuid        not null references auth.users(id) on delete cascade,
  name          text        not null,
  description   text,
  -- Neden bu liste önerildi? Kullanıcıya GÖSTERİLİR ("02:00-05:00 arası
  -- dinlediklerin"). Boş bırakılırsa liste keyfi görünür.
  rationale     text,
  source        text        not null default 'library'
                            check (source in ('library','discovery','weekly')),
  status        text        not null default 'draft'
                            check (status in ('draft','dismissed','exported')),
  -- Haftalık Discover'ın hangi haftaya ait olduğu (o haftanın pazartesisi).
  -- ⚠ `week_of` + `source='weekly'` benzersiz: aynı hafta iki liste üretilirse
  -- kullanıcı hangisinin güncel olduğunu bilemez. Cron iki kez koşarsa
  -- (yeniden deneme, elle tetikleme) ikinci koşu ÜZERİNE yazar, yenisini
  -- yaratmaz.
  week_of       date,
  -- Spotify'a aktarıldıysa oradaki id — tekrar aktarımı önler.
  spotify_id    text,
  exported_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ⚠ Kısmi UNIQUE: yalnız haftalık listede tekillik zorlanır. Normal öneriler
-- (library/discovery) aynı anda birden çok olabilir.
create unique index if not exists uq_rosetta_weekly_per_week
  on public.rosetta_suggested_playlist (user_id, week_of)
  where source = 'weekly';

comment on table public.rosetta_suggested_playlist is
  'Rosetta atolyesi (0205): sistemin onerdigi YENI playlist. source=library (kendi kutuphanesi, dis API yok) | discovery (Spotify kesfi, DIS API - 250ms gecit sart). status=draft|dismissed|exported.';

create index if not exists idx_rosetta_suggested_user
  on public.rosetta_suggested_playlist (user_id, status);

-- ── 3. Önerilen playlist'in şarkıları ──────────────────────────────────────
-- ⚠ `track_id` NULLABLE: keşif önerisi henüz kütüphanede olmayan bir şarkı
-- olabilir (`tracks` tablosunda satırı yok). O durumda `spotify_track_id` +
-- görünen ad taşınır. FK zorunlu olsaydı keşif hiç kaydedilemezdi.
create table if not exists public.rosetta_suggested_track (
  id               uuid        not null default gen_random_uuid() primary key,
  suggestion_id    uuid        not null references public.rosetta_suggested_playlist(id) on delete cascade,
  track_id         uuid        references public.tracks(id) on delete cascade,
  spotify_track_id text,
  title            text        not null,
  artist_name      text,
  position         integer     not null default 0,
  -- Haftalık Discover kovası (Efendim'in karışım kararı, 2026-08-04):
  --   fresh    %40 — hiç dinlemediğin yeni şarkılar
  --   adjacent %30 — sevdiğin sanatçılara benzeyen keşifler
  --   revisit  %20 — 1-2 kez dinleyip bıraktığın, tekrar şans hak edenler
  --   release  %10 — yeni çıkanlar (takip ettiklerin ve benzerleri)
  -- ⚠ Kova KAYITLI tutulur, çalışma anında hesaplanmaz: kullanıcı "bu neden
  -- burada?" diye sorunca cevap verebilmeli, ayrıca hangi kovanın tuttuğunu
  -- ölçüp oranları ilerde ayarlayabilelim. Oran koda gömülseydi bu ölçüm
  -- imkânsız olurdu.
  bucket           text        check (bucket is null or bucket in
                                ('fresh','adjacent','revisit','release')),
  -- Kullanıcı listeden attıysa: satır SİLİNMEZ, işaretlenir. Silinseydi
  -- yenilemede aynı şarkı geri gelirdi.
  is_removed       boolean     not null default false,
  created_at       timestamptz not null default now(),
  -- En az bir kimlik olmali: ne track_id ne spotify_track_id varsa satir
  -- Spotify'a AKTARILAMAZ, sessizce kaybolurdu.
  constraint rosetta_suggested_track_kimlik
    check (track_id is not null or spotify_track_id is not null)
);

comment on table public.rosetta_suggested_track is
  'Rosetta atolyesi (0205): onerilen playlist icerigi. track_id NULLABLE - kesif onerisi henuz kutuphanede olmayabilir, o zaman spotify_track_id tasir. bucket = haftalik Discover karisim kovasi (fresh/adjacent/revisit/release). is_removed: kullanici atti (satir silinmez, yoksa yenilemede geri gelir).';

create index if not exists idx_rosetta_suggested_track_parent
  on public.rosetta_suggested_track (suggestion_id, position);

-- ── 3b. KÜRESEL "bir daha önerme" ──────────────────────────────────────────
-- ⚠ `rosetta_track_decision.never_suggest` bir PLAYLIST'e bağlıdır ("bunu bu
-- listeye önerme"). Ama haftalık Discover'ın playlist'i YOK — kullanıcı orada
-- "bir daha önerme" derse hangi playlist'e yazılacaktı?
--
-- Bu yüzden ayrı bir küresel liste: "bu şarkıyı bana HİÇBİR YERDE önerme."
-- İki tabloyu birleştirmek NULL playlist_id gerektirirdi ve unique kısıt
-- NULL'larda çalışmadığı için aynı şarkı defalarca eklenebilirdi.
create table if not exists public.rosetta_never_suggest (
  user_id          uuid        not null references auth.users(id) on delete cascade,
  -- track_id NULL olabilir: henüz kütüphanede olmayan bir keşif reddedilebilir.
  track_id         uuid        references public.tracks(id) on delete cascade,
  spotify_track_id text,
  title            text,
  reason           text,
  created_at       timestamptz not null default now(),
  constraint rosetta_never_suggest_kimlik
    check (track_id is not null or spotify_track_id is not null)
);

comment on table public.rosetta_never_suggest is
  'Rosetta atolyesi (0205): KURESEL "bir daha onerme" - playlistten bagimsiz. Haftalik Discover''in playlisti yoktur, bu yuzden rosetta_track_decision (playlist-bagli) yetmez. track_id NULLABLE: kutuphanede olmayan kesif de reddedilebilir.';

-- İki ayrı kısmi unique: NULL'lar unique kısıtta eşleşmediği için tek bir
-- (track_id, spotify_track_id) unique'i aynı şarkının iki kez girmesine izin
-- verirdi.
create unique index if not exists uq_rosetta_never_track
  on public.rosetta_never_suggest (user_id, track_id) where track_id is not null;

create unique index if not exists uq_rosetta_never_spotify
  on public.rosetta_never_suggest (user_id, spotify_track_id) where spotify_track_id is not null;

-- ── 4. RLS — kullanıcı yalnız kendi verisini görür ─────────────────────────
alter table public.rosetta_track_decision      enable row level security;
alter table public.rosetta_suggested_playlist  enable row level security;
alter table public.rosetta_suggested_track     enable row level security;
alter table public.rosetta_never_suggest       enable row level security;

drop policy if exists rosetta_never_suggest_own on public.rosetta_never_suggest;
create policy rosetta_never_suggest_own
  on public.rosetta_never_suggest for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists rosetta_track_decision_own on public.rosetta_track_decision;
create policy rosetta_track_decision_own
  on public.rosetta_track_decision for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists rosetta_suggested_playlist_own on public.rosetta_suggested_playlist;
create policy rosetta_suggested_playlist_own
  on public.rosetta_suggested_playlist for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ⚠ Alt tablonun sahipligi PARENT uzerinden: `rosetta_suggested_track` kendi
-- `user_id` tasimaz (tekrar olurdu ve iki kolon birbirinden sapabilirdi).
drop policy if exists rosetta_suggested_track_own on public.rosetta_suggested_track;
create policy rosetta_suggested_track_own
  on public.rosetta_suggested_track for all
  to authenticated
  using (exists (select 1 from public.rosetta_suggested_playlist s
                  where s.id = suggestion_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.rosetta_suggested_playlist s
                  where s.id = suggestion_id and s.user_id = (select auth.uid())));

-- ── 5. Atölye ızgarası — el yapımı playlist'ler + sağlık göstergesi ────────
-- ⚠ Dönemsel arşiv HARİÇ (Efendim: "top dönemseller hariç"). Ölçüldü: 112
-- playlist'in 73'ü `description = 'Rosso · kişisel arşiv'` (Rosso üretti),
-- 39'u el yapımı — anayasa sayısıyla birebir uyuşuyor.
create or replace function public.rosetta_workshop_playlists(p_user_id uuid)
returns table (
  playlist_id    uuid,
  name           text,
  image_url      text,
  track_count    integer,
  class          text,
  purpose        text,
  recent_plays   bigint,
  pending_removals bigint,
  decided_count  bigint
)
language sql
stable
security definer
set search_path = public
as $function$
  with yetki as (
    select case when p_user_id is distinct from auth.uid()
                 and auth.role() <> 'service_role'
                then null else p_user_id end as uid
  ),
  -- Son 90 gunun dinlenmesi: liste CANLI mi ARSIV mi?
  -- ⚠ Gurultu filtresi sart (CLAUDE.md dersi): reason_start='unknown' ve
  -- 30sn alti dinlemeler gercek dinleme degil.
  son as (
    select pt.playlist_id, count(*) n
    from public.play_events pe
    join public.playlist_tracks pt on pt.track_id = pe.track_id
    join yetki y on y.uid = pe.user_id
    where pe.played_at > now() - interval '90 days'
      and coalesce(pe.reason_start,'') <> 'unknown'
      and pe.ms_played >= 30000
    group by pt.playlist_id
  ),
  kararlar as (
    select d.playlist_id,
           count(*) as toplam,
           count(*) filter (where d.decision='remove' and d.synced_at is null) as bekleyen
    from public.rosetta_track_decision d
    join yetki y on y.uid = d.user_id
    group by d.playlist_id
  )
  select p.id, p.name, p.image_url, p.track_count,
         c.class, c.purpose,
         coalesce(s.n, 0)        as recent_plays,
         coalesce(k.bekleyen, 0) as pending_removals,
         coalesce(k.toplam, 0)   as decided_count
  from public.playlists p
  join yetki y on y.uid = p.user_id
  left join public.rosetta_constitution c
         on c.playlist_id = p.id and c.user_id = p.user_id
  left join son s on s.playlist_id = p.id
  left join kararlar k on k.playlist_id = p.id
  where coalesce(p.description,'') <> 'Rosso · kişisel arşiv'
  order by coalesce(s.n,0) desc, p.name;
$function$;

comment on function public.rosetta_workshop_playlists(uuid) is
  'Rosetta atolyesi (0205): el yapimi playlistler + saglik gostergesi. Donemsel Rosso arsivi HARIC (description filtresi - olculdu: 112 listenin 73u arsiv). recent_plays 90 gun, gurultu filtreli.';

grant execute on function public.rosetta_workshop_playlists(uuid) to authenticated, service_role;

-- ── 6. Senkron bekleyenler — "Spotify'a uygula" butonunu besler ────────────
-- İKİ YÖNLÜ: hem eklenecekler hem çıkarılacaklar. Tek düğme ikisini de
-- uygular (Efendim: "istediğim ekleme çıkarmalar yapılacak").
--
-- ⚠ SPOTIFY id doner (`tracks.spotify_id`) — bizim uuid'imiz Spotify'a
-- gonderilemez. platform_id NULL olan sarki senkronlanamaz; cagiran taraf
-- bunu kullaniciya SOYLEMELI, sessizce atlamamali.
create or replace function public.rosetta_pending_sync(
  p_user_id     uuid,
  p_playlist_id uuid
)
returns table (
  track_id           uuid,
  spotify_track_id   text,
  title              text,
  artist_name        text,
  decision           text
)
language sql
stable
security definer
set search_path = public
as $function$
  select t.id, t.spotify_id, t.title,
         case when array_length(t.artists,1) > 0 then t.artists[1] else null end,
         d.decision
  from public.rosetta_track_decision d
  join public.tracks t on t.id = d.track_id
  where d.user_id = p_user_id
    and d.playlist_id = p_playlist_id
    and d.decision in ('remove','add')
    and d.synced_at is null
    and (p_user_id is not distinct from auth.uid() or auth.role() = 'service_role')
  order by d.decision, t.title;
$function$;

comment on function public.rosetta_pending_sync(uuid, uuid) is
  'Rosetta atolyesi (0205): Spotify senkronunu bekleyen sarkilar - IKI YONLU (add + remove), isaretli ama synced_at null. spotify_id doner; NULL ise senkronlanamaz, cagiran kullaniciya SOYLEMELI.';

grant execute on function public.rosetta_pending_sync(uuid, uuid) to authenticated, service_role;
