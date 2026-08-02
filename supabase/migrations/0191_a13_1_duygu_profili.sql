-- ============================================================================
-- 0191 — A13.1: Duygu profili (party / love / sad / angry)
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P6 (A13.1) ⭐
-- Plan metni: *"Önce kalibrasyon, sonra UI (yıllık + aylık). Kaynak
-- `play_events`; Spotify'ın sayısı **kopyalanmaz**."*
--
-- ── KALİBRASYON (scripts/wrapped-duygu-kalibrasyon.mjs, 2026-08-02) ────────
-- Referans: Wrapped 2025 (ZIP'ten, user_export_signals'ta)
--   party 32,68 · love 25,79 · sad 18,04 · angry 11,07   (toplam %87,57)
--
-- Beş aday tür→duygu haritası denendi. Sonuçlar (ortalama mutlak hata):
--   A geniş kova                 7,64  (en kötü: sad −12,15)
--   B alternatif love'a         11,29  (en kötü: love +26,05)
--   C ağırlıklı bölüşüm          6,41  (en kötü: love +17,40)
--   D ölçüme göre düzeltilmiş    4,52  (en kötü: party +10,79)
--   **E dengeli                  2,62  (en kötü: sad +5,86)**  ← SEÇİLDİ
--
-- E'nin sonucu:  party 33,34 (+0,66) · love 26,56 (+0,77) ·
--                sad 23,90 (+5,86) · angry 14,25 (+3,18)
--
-- ⚠ NEDEN ORTALAMA TEK BAŞINA YETMEZ: D'nin ortalaması C'den iyiydi ama
-- party eksenini +0,66'dan +10,79'a bozmuştu. Kullanıcı ortalamayı görmez,
-- TEK BİR SAYIYI görür. Bu yüzden ölçüt "ortalama + en kötü eksen" oldu.
--
-- ── PAY BÖLÜŞÜMÜ — ilk denemede yapısal hata vardı ─────────────────────────
-- Önce tür bazında düz sayım yapıyordum: bir şarkı hem "pop" hem "alternatif"
-- taşıyınca iki duyguya BİRDEN tam pay veriyordu → toplam %165 çıktı, oysa
-- referansın toplamı %87,57. İmkânsız bir sonuçla kıyaslıyordum.
-- Doğrusu: her DİNLEME 1 birimdir, şarkının türleri arasında BÖLÜŞÜLÜR.
-- Bu düzeltme tek başına hatayı 21,61'den 6,41'e indirdi.
--
-- ── SPOTIFY'IN SAYISI KOPYALANMIYOR ────────────────────────────────────────
-- Plan bunu şart koşuyor. Bu fonksiyon `play_events` + `tracks.genres`'ten
-- hesaplar; Wrapped yalnız KALİBRASYON referansıydı, veri kaynağı değil.
-- Sonuç olarak her yıl ve her ay için hesaplanabilir — Wrapped ise yılda bir.
--
-- ⚠ Kalibrasyon TEK kullanıcının verisiyle yapıldı (Efendim'in kararı:
-- "tek hesap şu an yeterli, mükemmeli değil iyiyi yapıyoruz"). İkinci bir
-- Wrapped geldiğinde scripti YENİDEN ÇALIŞTIR (§6.1).
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

-- ─────────────────────────────────────────────────────────────────────────────
-- Tür → duygu ağırlıkları (HARİTA E)
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠ Bu tablo scripts/wrapped-duygu-kalibrasyon.mjs'deki HARITA_E ile BİREBİR
-- aynı olmalı. Biri değişirse diğeri de değişmeli, yoksa script artık
-- üretimde çalışanı ölçmez.
create or replace function public.genre_mood_weight(p_genre text, p_mood text)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case p_mood
    when 'party' then case lower(p_genre)
      when 'dance' then 1.0 when 'elektronik' then 1.0 when 'electropop' then 1.0
      when 'house' then 1.0 when 'dubstep' then 1.0 when 'hardstyle' then 1.0
      when 'trap' then 1.0 when 'drill' then 1.0 when 'pop rap' then 1.0
      when 'hip-hop' then 1.0 when 'reggae' then 1.0 when 'latin' then 1.0
      when 't-pop' then 1.0 when 'synthwave' then 1.0 when 'funk' then 0.5
      else 0 end
    when 'love' then case lower(p_genre)
      when 'pop' then 0.6 when 'r&b' then 0.7 when 'soul' then 0.6
      when 'indie pop' then 0.5 when 'funk' then 0.5 when 'art pop' then 0.4
      when 'alternatif' then 0.3 when 'indie rock' then 0.4 when 'rock' then 0.3
      else 0 end
    when 'sad' then case lower(p_genre)
      when 'klasik' then 1.0 when 'ambient' then 1.0 when 'instrumental' then 1.0
      when 'film müzikleri' then 1.0 when 'folk' then 1.0 when 'indie folk' then 1.0
      when 'downtempo' then 1.0 when 'post-rock' then 1.0 when 'lo-fi hip-hop' then 1.0
      when 'blues' then 1.0 when 'jazz' then 1.0 when 'pop' then 0.4
      when 'alternatif' then 0.45 when 'indie pop' then 0.5 when 'indie rock' then 0.25
      when 'r&b' then 0.3 when 'soul' then 0.4 when 'art pop' then 0.6
      else 0 end
    when 'angry' then case lower(p_genre)
      when 'metal' then 1.0 when 'metalcore' then 1.0 when 'hard rock' then 1.0
      when 'punk' then 1.0 when 'pop punk' then 1.0 when 'black metal' then 1.0
      when 'death metal' then 1.0 when 'industrial metal' then 1.0
      when 'alternative rock' then 1.0 when 'rock' then 0.7
      when 'indie rock' then 0.35 when 'alternatif' then 0.25
      else 0 end
    else 0
  end::numeric
$$;

comment on function public.genre_mood_weight(text, text) is
  'A13.1 — tür→duygu ağırlığı (kalibrasyon haritası E). ⚠ '
  'scripts/wrapped-duygu-kalibrasyon.mjs HARITA_E ile BİREBİR aynı olmalı.';

grant execute on function public.genre_mood_weight(text, text) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Duygu profili — dönem filtreli
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.mood_profile(
  p_user_id uuid,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns table(
  party_pct numeric,
  love_pct numeric,
  sad_pct numeric,
  angry_pct numeric,
  unclassified_pct numeric,
  total_plays bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  -- Altında profil üretilmeyen örneklem. 50 dinlemenin dağılımı kimlik değil.
  min_sample constant int := 50;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with dinleme as (
    select coalesce(t.genres, '{}'::text[]) as gs, count(*)::numeric as n
    from public.play_events pe
    join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id
      and (p_from is null or pe.played_at >= p_from)
      and (p_to   is null or pe.played_at <  p_to)
    group by coalesce(t.genres, '{}'::text[])
  ),
  -- Her dinleme grubunun duygu paylarını hesapla.
  paylar as (
    select
      d.n,
      coalesce((select sum(public.genre_mood_weight(g, 'party')) from unnest(d.gs) g), 0) as w_party,
      coalesce((select sum(public.genre_mood_weight(g, 'love'))  from unnest(d.gs) g), 0) as w_love,
      coalesce((select sum(public.genre_mood_weight(g, 'sad'))   from unnest(d.gs) g), 0) as w_sad,
      coalesce((select sum(public.genre_mood_weight(g, 'angry')) from unnest(d.gs) g), 0) as w_angry
    from dinleme d
  ),
  -- ⚠ Dinlemenin 1 birimi ağırlıklar oranında BÖLÜŞÜLÜR. Düz toplama
  -- çok etiketli şarkıyı birden çok sayar ve toplam %100'ü aşar (ölçüldü: %165).
  bolusmus as (
    select
      p.n,
      (p.w_party + p.w_love + p.w_sad + p.w_angry) as w_top,
      p.w_party, p.w_love, p.w_sad, p.w_angry
    from paylar p
  ),
  toplam as (
    select
      sum(n) as n_all,
      sum(case when w_top > 0 then n * w_party / w_top else 0 end) as party,
      sum(case when w_top > 0 then n * w_love  / w_top else 0 end) as love,
      sum(case when w_top > 0 then n * w_sad   / w_top else 0 end) as sad,
      sum(case when w_top > 0 then n * w_angry / w_top else 0 end) as angry,
      sum(case when w_top = 0 then n else 0 end) as siniflanmamis
    from bolusmus
  )
  select
    case when t.n_all >= min_sample then round(100.0 * t.party / t.n_all, 2) end,
    case when t.n_all >= min_sample then round(100.0 * t.love  / t.n_all, 2) end,
    case when t.n_all >= min_sample then round(100.0 * t.sad   / t.n_all, 2) end,
    case when t.n_all >= min_sample then round(100.0 * t.angry / t.n_all, 2) end,
    case when t.n_all >= min_sample then round(100.0 * t.siniflanmamis / t.n_all, 2) end,
    t.n_all::bigint
  from toplam t;
end;
$$;

comment on function public.mood_profile(uuid, timestamptz, timestamptz) is
  'A13.1 — duygu profili (party/love/sad/angry), dönem filtreli. Kaynak '
  'play_events + tracks.genres; Spotify''nın sayısı KOPYALANMAZ (yalnız '
  'kalibrasyon referansıydı). Kalibrasyon hatası ort. 2,62 puan (harita E, '
  '2026-08-02). 50 dinlemeden az örneklemde null. ⚠ Tek kullanıcıyla '
  'kalibre edildi — ikinci Wrapped gelince YENİDEN ÖLÇ.';

grant execute on function public.mood_profile(uuid, timestamptz, timestamptz) to authenticated, service_role;
