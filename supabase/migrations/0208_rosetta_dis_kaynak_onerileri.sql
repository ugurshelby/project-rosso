-- ============================================================================
-- 0208 — Rosetta: KÜTÜPHANE DIŞI öneriler (Last.fm → Spotify)
-- ============================================================================
-- Efendim: "asıl olay zaten hiç dinlemediğim şarkıları sen bana önereceksin,
-- şu playliste bu şarkılar iyi gider... bunları senin önermen lazım, veride
-- yok bunlar."
--
-- ── ÖLÇÜM ÖNCE (2026-08-04, canlı) ─────────────────────────────────────────
-- Spotify'ın hazır keşif uçları KAPALI. Doküman "var" diyordu, ölçüm çürüttü
-- (CLAUDE.md §4.1 — son sözü ölçüm söyler):
--   /recommendations           → 404 (kaldırılmış)
--   /artists/{id}/related-artists → 403
--   /artists/{id}/top-tracks   → 403
--   /browse/new-releases       → 403
--   /search                    → 200 ✅ TEK açık kapı
--
-- Last.fm ÇALIŞIYOR (anahtar projede zaten var):
--   artist.getsimilar   → benzerlik skorlu liste (Sade → Erykah Badu 1.00)
--   artist.gettoptracks → sanatçının en iyileri
--
-- Amalfi denemesi: 5 DNA sanatçısı → 50 benzer sanatçı → 30 aday şarkı;
-- bunların **17'si veritabanında bile yoktu** (gerçekten hiç duyulmamış),
-- 7'si zaten dinlenmişti (elenmeli).
--
-- ⚠ Last.fm zayıflığı ölçüldü: küçük Türkçe sanatçılarda `track.getsimilar`
-- BOŞ dönüyor (Chef Bi — Olman Gerekli). Türkçe ağırlıklı listelerde kapsama
-- düşük olabilir; bu tabloda `source` kolonu o yüzden var.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız CREATE TABLE/INDEX/POLICY. Mevcut hiçbir şeye DOKUNULMUYOR.
-- İki kez çalışsa patlamaz.
-- ============================================================================

-- ── 1. Dış kaynak aday havuzu ──────────────────────────────────────────────
-- Bir playlist için "kütüphanende olmayan ama yakışacak" şarkılar.
--
-- ⚠ `track_id` YOK ve OLMAMALI: bu şarkılar `tracks` tablosunda yok — zaten
-- bütün mesele o. Kimlik `spotify_id` ile taşınır; kullanıcı "ekle" derse
-- Spotify'a o id ile gider.
create table if not exists public.rosetta_external_candidate (
  id            uuid        not null default gen_random_uuid() primary key,
  user_id       uuid        not null references auth.users(id) on delete cascade,
  playlist_id   uuid        not null references public.playlists(id) on delete cascade,
  title         text        not null,
  artist_name   text        not null,
  -- Spotify'da bulunmuş id. ⚠ NULL kayıt YAZILMAZ (Efendim'in kararı:
  -- "bulamazsan gösterme") — ekleyemeyeceğin şarkıyı göstermek boş umut.
  spotify_id    text        not null,
  album         text,
  image_url     text,
  release_year  integer,
  preview_url   text,
  -- NEDEN önerildi: "Sade'ye benziyor" — kullanıcıya GÖSTERİLİR.
  -- Gerekçesiz öneri, Spotify'ın kara kutusundan farksız olurdu.
  reason_artist text,
  similarity    numeric,
  source        text        not null default 'lastfm'
                            check (source in ('lastfm','spotify_search')),
  fetched_at    timestamptz not null default now(),
  -- Aynı şarkı aynı listeye iki kez düşmesin.
  unique (user_id, playlist_id, spotify_id)
);

comment on table public.rosetta_external_candidate is
  'Rosetta (0208): KUTUPHANE DISI oneri havuzu. Bu sarkilar tracks tablosunda YOK - kimlik spotify_id ile tasinir. spotify_id NOT NULL: Spotify''da bulunamayan aday hic yazilmaz (Efendim karari 2026-08-04). reason_artist = neden onerildi, kullaniciya gosterilir. Kaynak Last.fm (Spotify''in /recommendations ve /related-artists uclari 404/403 - olculdu).';

create index if not exists idx_rosetta_external_playlist
  on public.rosetta_external_candidate (user_id, playlist_id, similarity desc);

-- Bayat adaylari temizlemek icin: cekim zamanina gore
create index if not exists idx_rosetta_external_fetched
  on public.rosetta_external_candidate (user_id, fetched_at);

-- ── 2. Reddedilen dış adaylar ──────────────────────────────────────────────
-- ⚠ `rosetta_never_suggest` (0205) `track_id` bekliyor; dış aday henüz
-- `tracks`'ta olmadığı için oraya YAZILAMAZ. Ama 0205 `spotify_track_id`
-- kolonunu da taşıyor — dış adaylar ORAYA yazılır, ayrı tablo GEREKMEZ.
-- Bu yorum bilerek burada: ileride "dış red tablosu yok" diye yeni tablo
-- açılmasın.

-- ── 3. RLS ─────────────────────────────────────────────────────────────────
alter table public.rosetta_external_candidate enable row level security;

drop policy if exists rosetta_external_candidate_own on public.rosetta_external_candidate;
create policy rosetta_external_candidate_own
  on public.rosetta_external_candidate for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── 4. Okuma yolu — reddedilenler ELENİR ───────────────────────────────────
-- ⚠ Filtre DB tarafında: "bir daha önerme" kararı tek yerde uygulanır.
-- Çağırana bırakılsaydı bir gün biri unuturdu.
create or replace function public.rosetta_external_suggestions(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 20
)
returns table (
  id            uuid,
  title         text,
  artist_name   text,
  spotify_id    text,
  image_url     text,
  release_year  integer,
  reason_artist text,
  similarity    numeric,
  fetched_at    timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  -- ⚠ `coalesce`: auth.role() NULL olabilir; dogrudan karsilastirma NULL
  -- uretir ve kosul sessizce basarisiz olur (0207 dersi).
  if p_user_id is distinct from auth.uid()
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select c.id, c.title, c.artist_name, c.spotify_id, c.image_url,
         c.release_year, c.reason_artist, c.similarity, c.fetched_at
  from public.rosetta_external_candidate c
  where c.user_id = p_user_id
    and c.playlist_id = p_playlist_id
    -- Kullanicinin "bir daha onerme" dedigi sarkilar (0205, kuresel liste)
    and not exists (
      select 1 from public.rosetta_never_suggest n
      where n.user_id = p_user_id and n.spotify_track_id = c.spotify_id)
    -- Arada kutuphaneye girmis olabilir (kullanici Spotify'dan eklemis,
    -- senkron cekmis). O zaman "kesif" degil, normal oneri konusu.
    and not exists (
      select 1 from public.tracks t where t.spotify_id = c.spotify_id
        and exists (select 1 from public.play_events pe
                    where pe.track_id = t.id and pe.user_id = p_user_id))
    -- Zaten bu listede olan sarki onerilmez.
    and not exists (
      select 1 from public.tracks t
      join public.playlist_tracks pt on pt.track_id = t.id
      where t.spotify_id = c.spotify_id and pt.playlist_id = p_playlist_id)
  order by c.similarity desc nulls last, c.fetched_at desc
  limit greatest(p_limit, 1);
end;
$function$;

comment on function public.rosetta_external_suggestions(uuid, uuid, integer) is
  'Rosetta (0208): kutuphane disi oneriler. Reddedilenler (rosetta_never_suggest), arada dinlenmis olanlar ve zaten listede olanlar DB tarafinda ELENIR - kural tek yerde yasar. Yetkisiz cagri HATA firlatir.';

grant execute on function public.rosetta_external_suggestions(uuid, uuid, integer) to authenticated, service_role;
