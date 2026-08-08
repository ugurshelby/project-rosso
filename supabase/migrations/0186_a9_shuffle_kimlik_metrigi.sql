-- ============================================================================
-- 0186 — A9: Shuffle kimlik metriği + eşleşme girdisi
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P2 (A9)
-- Plan metni: *"Ayrı kart DEĞİL; recap/journey/taste kimlik metriği +
-- eşleşme girdisi"*
--
-- ── ÖLÇÜM (2026-08-02, canlı) ──────────────────────────────────────────────
-- Plan "%99,5 veri hazır" diyordu; yeniden ölçtüm: **%99,41** (331.247/333.225).
-- Yakın, kullanılabilir. Ama asıl bulgu kapsama değil, AYRIŞTIRMA GÜCÜ:
--
--   Ferzan  %4,2   ← neredeyse hep sıralı dinliyor
--   Yankı   %73,5
--   Uğur    %83,7
--
-- Yıl bazında bakınca metriğin gürültü değil KİMLİK olduğu görülüyor:
--   Ferzan : 0,9 → 1,3 → 1,0 → 4,5 → 2,3 → 10,1 → 6,0   (altı yıl istikrarlı)
--   Uğur   : 72,3 → 76,7 → 85,4 → 85,5 → 82,4 → 89,7 → 93,1  (yavaş tırmanış)
--   Yankı  : 0,0 → 30,0 → 87,0 → 88,2 → 90,9 → 76,8 → 89,2   (2022'de sıçrama)
--
-- Yankı'nın 2021→2022 sıçraması gerçek bir davranış değişimi. Bu yüzden
-- metrik hem GENEL hem DÖNEMSEL hesaplanabilir olmalı.
--
-- ── NEDEN AYRI KART DEĞİL ──────────────────────────────────────────────────
-- Plan açıkça söylüyor. "%83 shuffle" tek başına bir ekranı taşımaz; ama
-- "sen sıralı dinleyen birisin" kimliğin parçasıdır. Bu yüzden RPC bir metrik
-- döndürür, UI onu mevcut yüzeylere yerleştirir.
--
-- ── ⚠ A9 KULLANICIYA ZATEN GÖRÜNÜYOR (uygulamadan önce bulundu) ────────────
-- `build_taste_identity` (0035) E1 davranış ekseninde shuffle'ı kullanıyor:
--     shuffle_reliance > 0,65 → 'Akışta'
--     shuffle_reliance < 0,35 → 'Yöneten'
-- Canlıda Ferzan (0,04) gerçekten **"Yöneten"** rozeti alıyor. Yani planın
-- istediği "taste kimlik metriği" koşulu SAĞLANMIŞ durumda; yeni bir rozet
-- eklemek aynı şeyi ikinci kez söylemek olurdu.
--
-- ⚠ AMA BİR BOŞLUK VAR — RAPOR EDİLİYOR, DEĞİŞTİRİLMİYOR:
-- E1'in öncelik sırası `exploration > completion > shuffle`. Uğur (shuffle
-- 0,83) ve Yankı (0,74) ikisi de 'Akışta' eşiğinin çok üstünde, ama ikisi de
-- `exploration_rate < 0,15` koşuluna önce takılıp **'Derin'** alıyor:
--     Ferzan  expl 0,165 · shuffle 0,040 → ['Yöneten','Sadık','Daimi']
--     Yankı   expl 0,060 · shuffle 0,736 → ['Derin','Sadık','Daimi']
--     Uğur    expl 0,091 · shuffle 0,828 → ['Derin','Gel Git','Daimi']
-- Sonuç: shuffle rozeti pratikte yalnız DÜŞÜK shuffle'da görünüyor.
--
-- Bu sırayı DEĞİŞTİRMİYORUM: kimlik kelimeleri Efendim'in onayladığı küratlı
-- bir sistem ve öncelik bilinçli bir tasarım kararı olabilir. Karar Efendim'in
-- (§7 — birden çok makul yol varsa sor).

-- ⚠ Bu fonksiyon şu an hiçbir üretim yolundan ÇAĞRILMIYOR. Neden yine de var:
-- A9'un asıl değeri dönemsel ölçüm (p_from/p_to) — mevcut `shuffle_reliance`
-- tek bir genel sayı tutar, dönem kıramaz. Recap "bu yıl nasıl dinledin"
-- diye sorduğunda gereken bu. Bugün okuyanı yok; hazır ve ölçülmüş bekliyor.
--
-- ── EŞİKLER NEREDEN ────────────────────────────────────────────────────────
-- Üç gerçek kullanıcının oluşturduğu doğal kümelenmeden:
--   <%25  → 'sequential'  (Ferzan %4,2 — albüm/playlist sırasıyla dinler)
--   %25-70 → 'mixed'
--   >%70  → 'shuffle'     (Uğur %83,7 · Yankı %73,5)
-- ⚠ Kalibrasyon parametresi, sabit değil. Bugün 3 gerçek kullanıcıdan
-- türetildi; kullanıcı sayısı artınca YENİDEN ÖLÇ (§6.1).
--
-- ⚠ MİN ÖRNEK: 100 olaydan az veriyle etiket verilmez — 20 dinlemenin %80'i
-- bir kimlik değil tesadüftür. Yetersizse null döner, UI hiçbir şey göstermez.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

create or replace function public.shuffle_identity(
  p_user_id uuid,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns table(
  measurable_events bigint,
  shuffle_pct numeric,
  style text
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  -- Altında etiket verilmeyen örneklem eşiği.
  min_sample constant int := 100;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with olcum as (
    select count(*) filter (where pe.shuffle is not null) as n,
           count(*) filter (where pe.shuffle is true) as n_shuffle
    from public.play_events pe
    where pe.user_id = p_user_id
      and (p_from is null or pe.played_at >= p_from)
      and (p_to   is null or pe.played_at <  p_to)
  )
  select
    o.n,
    case when o.n >= min_sample
         then round(100.0 * o.n_shuffle / o.n, 1)
         else null end,
    case
      -- Yetersiz örneklemde etiket YOK: uydurma kimlik vermeyiz.
      when o.n < min_sample then null
      when (100.0 * o.n_shuffle / o.n) < 25 then 'sequential'
      when (100.0 * o.n_shuffle / o.n) > 70 then 'shuffle'
      else 'mixed'
    end
  from olcum o;
end;
$$;

comment on function public.shuffle_identity(uuid, timestamptz, timestamptz) is
  'A9 — shuffle kimlik metriği. Ayrı kart DEĞİL: recap/journey/taste içinde '
  'kimlik sinyali. <%25 sequential · %25-70 mixed · >%70 shuffle. '
  '100 olaydan az örneklemde null (uydurma kimlik yok). Eşikler kalibrasyon '
  'parametresi — 3 gerçek kullanıcıdan türetildi, artınca YENİDEN ÖLÇ.';

grant execute on function public.shuffle_identity(uuid, timestamptz, timestamptz) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Dinleme biçimi benzerliği — ⚠ MOTORA EKLENMEDİ, sebebi aşağıda
-- ─────────────────────────────────────────────────────────────────────────────
-- Plan A9 için *"eşleşme girdisi"* diyor. Eklemeden önce mevcut motoru
-- okudum ve şunu buldum: `behavior_similarity` (0044/0051) DÖRT bileşen
-- kullanıyor ve biri zaten **`shuffle_reliance`**.
--
-- Aynı sayı mı? Ölçtüm (2026-08-02):
--   kullanıcı   taste_profile.shuffle_reliance   A9 ölçümü
--   Ferzan               0,0402                   %4,2
--   Yankı                0,7364                   %73,5
--   Uğur                 0,8282                   %83,7
-- Birebir aynı sinyal. Küçük fark yalnız dönem penceresinden.
--
-- **Yani A9 eşleşme motorunda ZATEN VAR** — s_behav'ın dörtte biri olarak.
-- İkinci kez eklemek çift sayma olurdu: shuffle iki kanaldan birden puana
-- girer, ağırlığı sessizce iki katına çıkardı. Plan maddesi "eşleşme girdisi"
-- diyor ve bu koşul zaten SAĞLANMIŞ durumda.
--
-- `shuffle_similarity` yine de üretiliyor çünkü ölçülebilir ve okunabilir bir
-- ifade: 528 çiftin 528'inde hesaplanabiliyor (A12'nin tersine). Teşhis,
-- admin görünürlüğü ve ileride ağırlıklar yeniden kalibre edilirken kullanılır.
-- Bugün pair_match_score onu ÇAĞIRMAZ.
--
-- ⚠ NULL/0 ayrımı (0185'in dersi): taraflardan biri ölçülemiyorsa NULL döner.
-- 0 = ölçüldü ve tamamen zıt.
--
-- Ölçüm: Uğur×Yankı 0,898 (ikisi de shuffle) · Uğur×Ferzan 0,205 (zıt).
create or replace function public.shuffle_similarity(a uuid, b uuid)
returns real
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  pct_a numeric;
  pct_b numeric;
begin
  select shuffle_pct into pct_a from public.shuffle_identity(a);
  select shuffle_pct into pct_b from public.shuffle_identity(b);

  -- Biri bile ölçülemiyorsa sinyal yok → NULL (0 değil).
  if pct_a is null or pct_b is null then
    return null;
  end if;

  return (1.0 - abs(pct_a - pct_b) / 100.0)::real;
end;
$$;

comment on function public.shuffle_similarity(uuid, uuid) is
  'A9 — iki kullanıcının dinleme BİÇİMİ benzerliği (1 - |fark|). '
  '⚠ NULL = taraflardan biri ölçülemez (100 olay altı); 0 = tam zıt. '
  'Çağıran bu ikisini AYIRMALI (0185 dersi).';

grant execute on function public.shuffle_similarity(uuid, uuid) to authenticated, service_role;
