-- ============================================================================
-- 0196 — Rosetta: Müzik İşletim Sistemi şeması (Beta · v1)
-- ============================================================================
-- Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md
--
-- ── NE ─────────────────────────────────────────────────────────────────────
-- Playlist'lere anlamsal/duygusal/mekânsal bağlam ekleyen NİTEL katman.
-- Nicel taraf zaten var (`user_taste_profile`: intentionality, shuffle_reliance,
-- completion_loyalty, is_night_owl). Bu şema onun ÜSTÜNE biner, yerine geçmez.
--
-- ── ⚠ NEDEN "İMZA" MİMARİSİ (Audio Features yok) ───────────────────────────
-- Ölçüldü (2026-08-03): energy/valence/danceability/tempo/acousticness/
-- instrumentalness/speechiness/loudness için şemada SIFIR kolon. Spotify bu
-- API'yi Kasım 2024'te yeni uygulamalara kapattı; hiç çekilmedi.
--
-- Yani "kirli gitar tonu", "motive edici bassline" gibi tercihler DOĞRUDAN
-- ölçülemez. Uydurulmuş bir valence sayısı yazmak yerine, kullanıcının
-- işaretlediği MİHENK TAŞI şarkılardan imza çıkarıyoruz (0197).
--
-- Bağlayıcı sonuç: `rosetta_tag.anchor_count = 0` olan etiket skorlamaya
-- GİRMEZ. Örneksiz etiket yalnız anlatıdır, kural değildir.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız CREATE TABLE/INDEX/POLICY. Mevcut hiçbir tablo/RPC/trigger'a
-- DOKUNULMUYOR. DROP/DELETE/ALTER yok. İki kez çalışsa patlamaz (idempotent).
-- ============================================================================

-- ── 1. Global Müzik Manifestosu (kullanıcı başına TEK satır) ───────────────
create table if not exists public.rosetta_manifesto (
  user_id    uuid        not null primary key references auth.users(id) on delete cascade,
  -- { audio_prefs: [{tag,note}], hard_filters: [{type,value,note}],
  --   vocal_pref: 'male'|'female'|'any', era_bias: {from,to} }
  payload    jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.rosetta_manifesto is
  'Rosetta: kullanici basina global muzik manifestosu (0196). Tum playlistlerin ustunde gecerli ses tercihleri ve sert filtreler. Beta: yalniz allowlist kullanici.';

-- ── 2. Playlist Anayasası ──────────────────────────────────────────────────
-- Playlist basina 5 soru + SINIF. Sinif kritik: her sinifin FARKLI basari
-- olcutu var (koleksiyon/sanatci arsivinde dusuk cesitlilik ERDEM, tur
-- listesinde KUSUR). Motor esigi sinifa gore uygular.
create table if not exists public.rosetta_constitution (
  user_id       uuid        not null references auth.users(id) on delete cascade,
  playlist_id   uuid        not null references public.playlists(id) on delete cascade,
  class         text        not null default 'mood'
                            check (class in ('mood','activity','collection','artist','dynamic','genre')),
  purpose       text,                                   -- "Bu playlist neden var?"
  red_lines     jsonb       not null default '[]'::jsonb, -- [{type,value,note}] KESIN RED
  seeking       jsonb       not null default '[]'::jsonb, -- [{tag,weight}] aranan his
  dna_statement text,                                   -- "Silinirse ne kaybolur?"
  siblings      jsonb       not null default '[]'::jsonb, -- [{playlist_id,difference}]
  updated_at    timestamptz not null default now(),
  primary key (user_id, playlist_id)
);

comment on table public.rosetta_constitution is
  'Rosetta: playlist anayasasi (0196). class = basari olcutunu belirler; koleksiyon/artist icin dusuk cesitlilik kusur DEGIL. red_lines KESIN red, seeking olasiliksal skor.';

create index if not exists idx_rosetta_constitution_user
  on public.rosetta_constitution (user_id);

-- ── 3. Etiket sözlüğü + ÜRETİLEN imza ──────────────────────────────────────
-- ⚠ `signature` ELLE YAZILMAZ — 0197'deki rosetta_build_tag_signature() uretir.
-- `anchor_count = 0` ise etiket skorlamaya girmez (bkz. basliktaki not).
create table if not exists public.rosetta_tag (
  user_id      uuid        not null references auth.users(id) on delete cascade,
  tag_key      text        not null,
  facet        text        not null
                           check (facet in ('emotion','context','technical','color','space','season')),
  label        text        not null,
  is_system    boolean     not null default false,
  signature    jsonb,                                   -- URETILEN; elle dokunma
  anchor_count integer     not null default 0,
  computed_at  timestamptz,
  primary key (user_id, tag_key)
);

comment on table public.rosetta_tag is
  'Rosetta: etiket sozlugu + URETILEN imza (0196). signature 0197 hesaplar, elle yazilmaz. anchor_count=0 ise etiket SKORLAMAYA GIRMEZ - orneksiz etiket kural degil anlatidir.';

create index if not exists idx_rosetta_tag_facet
  on public.rosetta_tag (user_id, facet);

-- ── 4. Etiketleme (sarki / sanatci / playlist — TEK tablo) ─────────────────
-- Uc ayri tablo ayni kolonlari tasirdi; sorgu ve RLS uce katlanirdi.
-- target_id FK TASIMAZ (uc farkli tabloyu isaret ediyor) — butunluk uygulama
-- katmaninda ve 0197 sorgularinda join ile saglanir.
create table if not exists public.rosetta_annotation (
  id             uuid        not null default gen_random_uuid() primary key,
  user_id        uuid        not null references auth.users(id) on delete cascade,
  target_type    text        not null check (target_type in ('track','artist','playlist')),
  target_id      uuid        not null,
  tags           text[]      not null default '{}',
  energy         integer     check (energy is null or energy between 1 and 10),
  hour_hint      integer     check (hour_hint is null or hour_hint between 0 and 23),
  season         text        check (season is null or season in ('yaz','sonbahar','kis','ilkbahar')),
  story          text,
  is_anchor      boolean     not null default false,   -- MIHENK TASI → imza bundan cikar
  is_exception   boolean     not null default false,   -- aykiri / kopru sarki
  exception_note text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

comment on table public.rosetta_annotation is
  'Rosetta: etiketleme (0196). Uc hedef tipi TEK tabloda. is_anchor=true olanlar 0197 imza cikaricisinin girdisidir. target_id FK TASIMAZ (uc farkli tablo).';

create index if not exists idx_rosetta_annotation_user_type
  on public.rosetta_annotation (user_id, target_type);

-- Imza cikarici `is_anchor` uzerinden tarar — kismi indeks ucuz ve yeterli.
create index if not exists idx_rosetta_annotation_anchor
  on public.rosetta_annotation (user_id, target_type) where is_anchor;

-- Etiket bazli arama (hangi sarkilar [bassline] tasiyor?)
create index if not exists idx_rosetta_annotation_tags
  on public.rosetta_annotation using gin (tags);

-- ── 5. RLS — dordu de: kullanici YALNIZ kendi verisi ───────────────────────
-- Bu tablolar paket tablolarindan FARKLI: kullanici hem OKUR hem YAZAR
-- (mood_pkg'de yazma yoktu, cron yaziyordu). Rosetta'nin girdisi kullanicinin
-- kendisi, o yuzden insert/update/delete acik.
alter table public.rosetta_manifesto    enable row level security;
alter table public.rosetta_constitution enable row level security;
alter table public.rosetta_tag          enable row level security;
alter table public.rosetta_annotation   enable row level security;

drop policy if exists rosetta_manifesto_own on public.rosetta_manifesto;
create policy rosetta_manifesto_own
  on public.rosetta_manifesto for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists rosetta_constitution_own on public.rosetta_constitution;
create policy rosetta_constitution_own
  on public.rosetta_constitution for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists rosetta_tag_own on public.rosetta_tag;
create policy rosetta_tag_own
  on public.rosetta_tag for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists rosetta_annotation_own on public.rosetta_annotation;
create policy rosetta_annotation_own
  on public.rosetta_annotation for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── 6. Sistem etiket sozlugunu kuran fonksiyon ─────────────────────────────
-- Cipler KODDA degil DB'de: 0197 imza cikarici ve gate fonksiyonu bunlari
-- okuyor. Kodda tutulsaydi DB tarafi etiketin var olup olmadigini bilemezdi.
create or replace function public.rosetta_seed_tags(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_n integer := 0;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  insert into public.rosetta_tag (user_id, tag_key, facet, label, is_system)
  values
    -- Emotional DNA
    (p_user_id,'ozlem',      'emotion','Özlem',        true),
    (p_user_id,'guc',        'emotion','Güç',          true),
    (p_user_id,'huzur',      'emotion','Huzur',        true),
    (p_user_id,'ofke',       'emotion','Öfke',         true),
    (p_user_id,'gece-hissi', 'emotion','Gece',         true),
    (p_user_id,'seksapalite','emotion','Seksapalite',  true),
    (p_user_id,'ozgurluk',   'emotion','Özgürlük',     true),
    (p_user_id,'zafer',      'emotion','Zafer',        true),
    (p_user_id,'caresizlik', 'emotion','Çaresizlik',   true),
    -- Environment & Context
    (p_user_id,'arabada',       'context','Arabada',          true),
    (p_user_id,'gece-yuruyusu', 'context','Gece Yürüyüşü',    true),
    (p_user_id,'spor',          'context','Spor',             true),
    (p_user_id,'yagmur',        'context','Yağmur',           true),
    (p_user_id,'yatakta-kulaklik','context','Yatakta Kulaklık',true),
    (p_user_id,'ucak',          'context','Uçak',             true),
    -- Technical / Audio
    (p_user_id,'bassline',   'technical','Bassline',          true),
    (p_user_id,'kirli-gitar','technical','Kirli Gitar / Tone', true),
    (p_user_id,'vokal',      'technical','Vokal',             true),
    (p_user_id,'atmosfer-drop','technical','Atmosfer / Drop', true),
    (p_user_id,'nostalji',   'technical','Nostalji',          true),
    (p_user_id,'synthwave',  'technical','Synthwave',         true),
    -- Color
    (p_user_id,'siyah',   'color','Siyah',   true),
    (p_user_id,'mor',     'color','Mor',     true),
    (p_user_id,'turuncu', 'color','Turuncu', true),
    (p_user_id,'lacivert','color','Lacivert',true),
    (p_user_id,'altin',   'color','Altın',   true),
    (p_user_id,'kirmizi', 'color','Kırmızı', true),
    -- Spatial
    (p_user_id,'bos-otoyol','space','Boş Otoyol', true),
    (p_user_id,'neon-sehir','space','Neon Şehir', true),
    (p_user_id,'cati-kati', 'space','Çatı Katı',  true),
    (p_user_id,'sahil',     'space','Sahil',      true),
    (p_user_id,'eski-bar',  'space','Eski Bar',   true),
    (p_user_id,'orman',     'space','Orman',      true),
    -- Season
    (p_user_id,'yaz',      'season','Yaz',       true),
    (p_user_id,'sonbahar', 'season','Sonbahar',  true),
    (p_user_id,'kis',      'season','Kış',       true),
    (p_user_id,'ilkbahar', 'season','İlkbahar',  true)
  on conflict (user_id, tag_key) do nothing;

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

comment on function public.rosetta_seed_tags(uuid) is
  'Rosetta sistem cip sozlugunu kurar (37 cip / 6 facet). Idempotent: on conflict do nothing. Cipler DB de cunku 0197 imza/gate fonksiyonlari bunlari okur.';

-- ── 7. Izinler (CLAUDE.md §4.5) ────────────────────────────────────────────
-- Normal RPC: yalniz GRANT. Default privilege'ler 0107-0109 ile soküldü,
-- PUBLIC ve anon zaten yok — REVOKE satiri GEREKMEZ.
grant execute on function public.rosetta_seed_tags(uuid) to authenticated, service_role;
