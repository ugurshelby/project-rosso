-- ============================================================================
-- 0188 — A11: Daylist → öneri adı havuzu + Rosso kimlik kıyası
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P2 (A11)
-- Plan metni: *"A11 — Daylist → öneri adı havuzu + Rosso kimlik metinleriyle
-- kıyas. **UI yok.**"*
--
-- ── ÖLÇÜM (2026-08-02, canlı) ──────────────────────────────────────────────
-- 84 daylist · 50 farklı kelime. Ama kelimeler İKİ AYRI TÜRDEN:
--
--   TAKVİM GÜRÜLTÜSÜ            KARAKTER (asıl değer)
--   morning 40 · monday 17      metal 18 · rock 16 · alternative 14
--   afternoon 17 · tuesday 16   weird 6 · angst 5 · silent 5
--   evening 16 · friday 11      melancholic 4 · turkish 9
--
-- Spotify daylist adları "monday morning metal" kalıbında. Gün ve saat
-- kelimeleri kullanıcı hakkında hiçbir şey söylemez — her kullanıcıda aynı
-- 7 gün + 6 zaman dilimi geçer. Havuz onları ELEMELİ.
--
-- ⚠ Ayrıca gün dağılımı iki dilde birden sayılmış (`morning` 31 · `sabah` 1,
-- `evening` 16 · `akşam` 2). Parser dili normalize etmiyor. Havuz için önemsiz
-- (kelime frekansı ayrı alandan geliyor) ama not düşülüyor.
--
-- ── NEDEN UI YOK ───────────────────────────────────────────────────────────
-- Plan açıkça söylüyor. Bu havuz öneri motoruna girdi: otomatik playlist'e ad
-- verirken "kullanıcının kendi dünyasından" kelime seçmek için. Kullanıcıya
-- "Spotify sana şu kelimeleri yakıştırmış" demek plan §Değişmez ilkeler'e
-- aykırı — Spotify verisi ürün yüzeyi değil, motor yakıtı.
--
-- ── UYGULAMA SONRASI ÖLÇÜM (2026-08-02) ────────────────────────────────────
-- Havuz (50 kelimeden süzülen 35):
--   metal 18 · rock 16 · alternative 14 · turkish 9 · international 6 ·
--   metalcore 6 · pop 6 · tuba 6 · weird 6 · angst 5 · silent 5 · rap 5 ·
--   t-pop 5 · bendir 4 · melancholic 4
-- Takvim kelimelerinin TAMAMI elendi ✓
--
-- Kıyas sonucu:
--   Rosso  : ['Derin', 'Gel Git', 'Daimi']
--   Spotify: ['metal','rock','alternative','turkish',...]
--   Örtüşme: 0
--
-- Sıfır örtüşme BEKLENEN sonuç ve iyi bir işaret: iki sistem farklı sorulara
-- cevap veriyor. Spotify "ne dinliyorsun" (tür), Rosso "nasıl dinliyorsun"
-- (davranış) diyor. Örtüşme yüksek çıksaydı Rosso'nun tür etiketini davranış
-- diye sunduğundan şüphelenirdim.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Takvim kelimeleri — havuzdan elenecekler
-- ─────────────────────────────────────────────────────────────────────────────
-- Sabit liste, çünkü bunlar Spotify'ın şablonundan geliyor; kullanıcıya göre
-- değişmez. İki dil de var: export dili hesap diline göre değişebiliyor.
create or replace function public.is_calendar_word(p_word text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select lower(trim(p_word)) in (
    -- günler
    'monday','tuesday','wednesday','thursday','friday','saturday','sunday',
    'pazartesi','salı','sali','çarşamba','carsamba','perşembe','persembe',
    'cuma','cumartesi','pazar',
    -- zaman dilimleri
    'morning','afternoon','evening','night','early','late','noon','midnight',
    'sabah','öğle','ogle','öğleden','ogleden','sonra','akşam','aksam','gece',
    'geç','gec','saatlerde','erken',
    -- şablon dolgusu
    'daylist','mix','the','and','of','a','an','your','de','da','ve','ile'
  )
$$;

comment on function public.is_calendar_word(text) is
  'A11 — Spotify daylist şablonundan gelen takvim/dolgu kelimesi mi? '
  'Bunlar her kullanıcıda aynı geçer, kimlik taşımaz → havuzdan elenir.';

grant execute on function public.is_calendar_word(text) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Öneri adı havuzu
-- ─────────────────────────────────────────────────────────────────────────────
-- Kullanıcının daylist adlarında geçen KARAKTER kelimeleri, sıklıkla birlikte.
-- Öneri motoru bir playlist'e ad ararken buradan çeker.
create or replace function public.daylist_name_pool(
  p_user_id uuid,
  p_min_count int default 2
)
returns table(
  word text,
  occurrences int,
  share numeric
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

  return query
  with ham as (
    select t.k as w, t.v::int as n
    from public.user_export_signals s,
         lateral jsonb_each_text(s.signal_data->'title_word_frequency') as t(k,v)
    where s.user_id = p_user_id
      and s.signal_source = 'daylist_aggregate'
  ),
  suzulmus as (
    select w, n from ham
    where not public.is_calendar_word(w)
      and length(w) >= 3        -- "a", "de" gibi artıklar
      and n >= p_min_count      -- tek kez geçen kelime kalıp değil, tesadüf
  ),
  toplam as (select coalesce(sum(n),0) as t from suzulmus)
  select s.w,
         s.n,
         round(100.0 * s.n / nullif((select t from toplam),0), 1)
  from suzulmus s
  order by s.n desc, s.w;
end;
$$;

comment on function public.daylist_name_pool(uuid, int) is
  'A11 — daylist adlarından süzülmüş KARAKTER kelime havuzu. Takvim/dolgu '
  'kelimeleri elenir (her kullanıcıda aynı geçer, kimlik taşımaz). '
  'UI YOK: öneri motoruna girdi, kullanıcıya gösterilmez.';

grant execute on function public.daylist_name_pool(uuid, int) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) Rosso kimlik metinleriyle KIYAS — planın ikinci yarısı
-- ─────────────────────────────────────────────────────────────────────────────
-- Soru: Spotify'ın kullanıcıya yakıştırdığı kelimeler, bizim ürettiğimiz
-- kimlik kelimeleriyle aynı yöne mi bakıyor?
--
-- Bu bir DOĞRULAMA aracı (A10'un kardeşi): kendi kimlik motorumuzu dış bir
-- referansla sınar. Eşleşme yoksa mutlaka hata demek değil — Spotify tür
-- odaklı ("metal", "rock"), biz davranış odaklıyız ("Derin", "Sadık").
-- Ama sistematik zıtlık varsa bakmaya değer.
create or replace function public.daylist_identity_contrast(p_user_id uuid)
returns table(
  rosso_words text[],
  spotify_top_words text[],
  spotify_word_count int,
  overlap_count int
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_rosso text[];
  v_pool text[];
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  select coalesce(identity_words, '{}') into v_rosso
  from public.user_taste_profile where user_id = p_user_id;
  v_rosso := coalesce(v_rosso, '{}');

  select coalesce(array_agg(word), '{}') into v_pool
  from (select word from public.daylist_name_pool(p_user_id, 2) limit 10) q;
  v_pool := coalesce(v_pool, '{}');

  rosso_words := v_rosso;
  spotify_top_words := v_pool;
  spotify_word_count := (select count(*)::int from public.daylist_name_pool(p_user_id, 2));
  -- Kelime bazlı örtüşme: bizim kelimeler Türkçe, Spotify'ınki çoğunlukla
  -- İngilizce → doğrudan örtüşme BEKLENMİYOR. Ölçüldü: 0 (normal).
  -- Alan ileride bir eşleme sözlüğü eklenirse anlam kazanır.
  overlap_count := (
    select count(*)::int
    from unnest(v_pool) p(w)
    where exists (select 1 from unnest(v_rosso) r(x) where lower(x) = lower(p.w))
  );
  return next;
end;
$$;

comment on function public.daylist_identity_contrast(uuid) is
  'A11 — Spotify daylist kelimeleri ile Rosso kimlik kelimelerinin kıyası. '
  'DOĞRULAMA aracı, ürün yüzeyi değil. ⚠ Doğrudan örtüşme beklenmiyor: '
  'Spotify tür odaklı (metal/rock), Rosso davranış odaklı (Derin/Sadık). '
  'Sistematik zıtlık ararken kullanılır.';

grant execute on function public.daylist_identity_contrast(uuid) to authenticated, service_role;
