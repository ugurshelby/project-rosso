-- ============================================================================
-- 0189 — A13.9: Wrapped motor girdileri
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P2 (A13.9)
-- Plan metni: *"Motor girdileri: `avgTrackPopularityScore`,
-- `percentListenedExplicit`, `multilinguistRankingScore`."*
--
-- ── ÖLÇÜM (2026-08-02, canlı) ──────────────────────────────────────────────
--   avgTrackPopularityScore   : 0,5694   (0-1 arası; Spotify'ın popülerlik ort.)
--   percentListenedExplicit   : 17,96 %
--   multilinguistRankingScore : 6,4492   (ölçek belgelenmemiş)
-- Bonus, aynı bloktan: absoluteChaosRankingScore 233,0 · topArtist %6,9
--
-- ── ⚠ BU ÜÇÜ KENDİMİZ HESAPLAYAMAYIZ ───────────────────────────────────────
-- Uygulamadan önce kontrol ettim: `tracks` tablosunda **ne `popularity` ne
-- `explicit` sütunu var**. Spotify API'sinden de çekmiyoruz. Yani bu üç değer
-- YALNIZ Wrapped'ten gelir, başka kaynağı yok.
--
-- Sonucu şu: A13.9 tamamen Wrapped'e bağımlı ve Wrapped **yılda bir kez**
-- yayımlanıyor. Değerler yıl boyunca DONUK kalır. Bu bir kusur değil ama
-- motorun bunu bilmesi gerek — bu yüzden fonksiyon `source_year` ve
-- `is_stale` döndürüyor: iki yıldan eski veri sessizce kullanılmaz.
--
-- ── NEDEN AYRI KART DEĞİL ──────────────────────────────────────────────────
-- Plan bunları "motor girdileri" başlığı altında sayıyor, A13.1-A13.8'deki
-- kartlardan ayırarak. §Değişmez ilkeler: *"Inferences ve Wrapped motor
-- yakıtı, ürün yüzeyi değil."* Kullanıcıya "Spotify popülerlik skorun 0,57"
-- demeyiz — bu sayı bir öneri ağırlığı olarak yaşar.
--
-- ⚠ `multilinguistRankingScore` ölçeği Spotify tarafından belgelenmemiş.
-- 6,449 neyin içinde 6,449 bilmiyoruz. Bu yüzden ham değer olarak taşınır,
-- normalize EDİLMEZ — uydurma bir üst sınıra bölmek yanlış olurdu.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

create or replace function public.wrapped_engine_inputs(p_user_id uuid)
returns table(
  avg_track_popularity numeric,
  percent_explicit numeric,
  multilinguist_score numeric,
  chaos_score numeric,
  percent_top_artist numeric,
  source_year int,
  is_stale boolean
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_year int;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- signal_source 'wrapped_2025' biçiminde; yıl adın içinde.
  return query
  with kaynak as (
    select s.signal_data as d,
           nullif(regexp_replace(s.signal_source, '\D', '', 'g'), '')::int as yil
    from public.user_export_signals s
    where s.user_id = p_user_id
      and s.signal_source like 'wrapped_%'
    order by s.signal_source desc
    limit 1
  )
  select
    (k.d->'party'->>'avgTrackPopularityScore')::numeric,
    (k.d->'party'->>'percentListenedExplicit')::numeric,
    -- ⚠ Ham değer: ölçeği belgelenmemiş, normalize edilmez.
    (k.d->'party'->>'multilinguistRankingScore')::numeric,
    (k.d->'party'->>'absoluteChaosRankingScore')::numeric,
    (k.d->'party'->>'percentListenedTopArtist')::numeric,
    k.yil,
    -- Wrapped yılda bir gelir; iki yıldan eskisi karar vermek için fazla donuk.
    (k.yil is null or k.yil < date_part('year', current_date)::int - 1)
  from kaynak k;
end;
$$;

comment on function public.wrapped_engine_inputs(uuid) is
  'A13.9 — Wrapped motor girdileri (popularity, explicit, multilinguist, chaos). '
  '⚠ KULLANICIYA GÖSTERİLMEZ: motor yakıtı (plan §Değişmez ilkeler). '
  'Bu değerler kendimiz hesaplanamaz — tracks tablosunda popularity/explicit '
  'sütunu YOK. Wrapped yılda bir gelir → is_stale bayrağı ile taşınır. '
  'multilinguist ölçeği belgelenmemiş, ham taşınır.';

grant execute on function public.wrapped_engine_inputs(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Eşleşme girdisi: popülerlik ve explicit eğilimi ne kadar benziyor?
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠ NULL/0 ayrımı (0185 dersi) burada da geçerli: Wrapped'i olmayan
-- kullanıcıda NULL döner, çağıran ağırlık vermez.
--
-- ⚠ MOTORA BAĞLANMADI — sebebi A12 ile aynı: Wrapped verisi bugün tek
-- kullanıcıda. İki tarafı da Wrapped'li çift YOK, dolayısıyla ağırlık vermek
-- her skoru karşılıksız düşürürdü. Ölçülebilir hâle gelince bağlanır.
create or replace function public.wrapped_taste_similarity(a uuid, b uuid)
returns real
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  pop_a numeric; pop_b numeric;
  exp_a numeric; exp_b numeric;
  stale_a boolean; stale_b boolean;
begin
  select avg_track_popularity, percent_explicit, is_stale
  into pop_a, exp_a, stale_a from public.wrapped_engine_inputs(a);

  select avg_track_popularity, percent_explicit, is_stale
  into pop_b, exp_b, stale_b from public.wrapped_engine_inputs(b);

  -- Biri yoksa veya bayatsa ölçülemez.
  if pop_a is null or pop_b is null or coalesce(stale_a, true) or coalesce(stale_b, true) then
    return null;
  end if;

  -- İki eksenin ortalaması. popularity 0-1, explicit 0-100 → aynı ölçeğe çek.
  return (
    ( (1.0 - abs(pop_a - pop_b))
    + (1.0 - abs(exp_a - exp_b) / 100.0)
    ) / 2.0
  )::real;
end;
$$;

comment on function public.wrapped_taste_similarity(uuid, uuid) is
  'A13.9 — popülerlik + explicit eğilimi benzerliği. ⚠ Bugün motora BAĞLI '
  'DEĞİL: Wrapped tek kullanıcıda, iki tarafı da olan çift yok (A12 ile aynı '
  'durum — sabit ağırlık her skoru karşılıksız düşürürdü). Bayat veri NULL.';

grant execute on function public.wrapped_taste_similarity(uuid, uuid) to authenticated, service_role;
