-- ============================================================================
-- 0203 — Rosetta çip sözlüğü sadeleştirmesi (Efendim'in kararı, 2026-08-03)
-- ============================================================================
-- SORUN (Efendim ölçtü + kullanarak yaşadı):
--   1. MEVSİM İKİ YERDE: hem `facet='season'` çipleri hem `annotation.season`
--      sütunu. Ölçüldü — çakışma GERÇEKLEŞTİ: bir şarkıda çip olarak
--      'ilkbahar,kis' ikisi seçili, sütunda 'ilkbahar' yazılı. Hangisi doğru
--      belli değil; iki kaynak birbirini yalanlıyor.
--   2. RENK (6) + MEKÂN (6) = 12 çip aynı şeyi anlatıyor: ATMOSFER. İkiye
--      bölünmesi paneli uzatıyor, ayrım kullanıcıya bir şey kazandırmıyor.
--   3. `nostalji` 'technical' altındaydı — o teknik bir ses özelliği değil,
--      DUYGU. Yanlış panelde durması "teknik" panelinin anlamını bulandırıyor.
--   4. Ortalama 10,25 çip/şarkı ölçüldü. 37 çip eşit ağırlıkta serilince
--      kullanıcı hepsini basıyor; imza bulanıklaşıyor.
--
-- KARAR: 6 facet → 4 facet · 37 çip → 31 çip · mevsim TEK kaynakta.
--   emotion (10) · context (6) · atmosphere (12) · sound (5)
--
-- ── VERİ KAYBI RİSKİ ve NASIL ÖNLENDİ ──────────────────────────────────────
-- Bu migration DELETE içeriyor (season çipleri). Silmeden ÖNCE ölçüldü:
--   · 3 anotasyon season çipi taşıyor
--   · 1 anayasa (Summer Hits) `yaz` çipi arıyor — 0199'un ad'dan üretimi
--   · imzalı (anchor_count>0) season çipi YOK
-- Bu yüzden §3 ve §4 sırayla ÖNCE bilgiyi taşır, sonra çip silinir:
--   · anotasyondaki mevsim çipi → `annotation.season` sütununa yazılır
--     (sütun zaten doluysa DOKUNULMAZ — kullanıcının açık seçimi kazanır)
--   · anayasadaki mevsim çipi `seeking`'ten düşer ama `purpose` boşsa oraya
--     insan okur bir not düşülür — niyet kaybolmaz
--
-- ── IDEMPOTENT ─────────────────────────────────────────────────────────────
-- İki kez çalışsa patlamaz: CHECK yeniden kurulur, update'ler no-op olur,
-- delete zaten silinmişi bulamaz, seed `on conflict do nothing`.
-- ============================================================================

-- ── 1. facet CHECK'ini genişlet ────────────────────────────────────────────
-- GENİŞLETME (daraltma değil): eski 6 değer + yeni 2 değer birlikte kabul
-- edilir. Bu ara adım şart — §2'deki UPDATE'ler yeni değeri yazacak, kısıt
-- önce genişlemezse UPDATE kısıt ihlaliyle patlar.
alter table public.rosetta_tag drop constraint if exists rosetta_tag_facet_check;
alter table public.rosetta_tag add constraint rosetta_tag_facet_check
  check (facet in ('emotion','context','technical','color','space','season',
                   'atmosphere','sound'));

-- ── 2. Facet taşımaları ────────────────────────────────────────────────────
-- Renk + Mekân → Atmosfer (ikisi de "bu şarkı hangi sahnede geçiyor" sorusunu
-- cevaplıyor; ayrı panel olmaları suni bir ayrım).
update public.rosetta_tag set facet = 'atmosphere'
  where facet in ('color','space');

-- Teknik → Ses. Ad değişikliği: "teknik" kullanıcıya prodüksiyon bilgisi
-- gerekiyormuş gibi geliyordu; sorulan şey aslında "nasıl duyuluyor".
update public.rosetta_tag set facet = 'sound'
  where facet = 'technical' and tag_key <> 'nostalji';

-- Nostalji duygudur, ses özelliği değil.
update public.rosetta_tag set facet = 'emotion'
  where tag_key = 'nostalji';

-- ── 3. Mevsim bilgisini ÇİPTEN SÜTUNA taşı (silmeden ÖNCE) ─────────────────
-- ⚠ Sıra kritik: önce taşı, sonra sil. Ters sırada bilgi kaybolur.
-- `season is null` koşulu: kullanıcı alt bölümden açıkça bir mevsim seçtiyse
-- onun seçimi kazanır, çip onu EZMEZ. Çip yalnız boşluğu doldurur.
update public.rosetta_annotation a
set    season = case
         when 'yaz'      = any(a.tags) then 'yaz'
         when 'sonbahar' = any(a.tags) then 'sonbahar'
         when 'kis'      = any(a.tags) then 'kis'
         when 'ilkbahar' = any(a.tags) then 'ilkbahar'
       end,
       updated_at = now()
where  a.season is null
  and  a.tags && array['yaz','sonbahar','kis','ilkbahar'];

-- Sütun DOLU ama çip BAŞKA/FAZLA bir mevsim söylüyorsa: sütun kazanır
-- (Efendim'in kararı), ama düşen bilgi sessizce kaybolmaz — anı kutusuna
-- not düşülür. Ölçüldü: 2 şarkıda çift mevsim var ("kış + sonbahar",
-- "kış + ilkbahar"); sütun tek değer tuttuğu için biri düşecekti.
update public.rosetta_annotation a
set    story = btrim(coalesce(a.story,'') || ' (0203: ' ||
                array_to_string(array(
                  select unnest(a.tags)
                  intersect select unnest(array['yaz','sonbahar','kis','ilkbahar'])
                  except select a.season
                ), ', ') || ' çipi de seçiliydi)'),
       updated_at = now()
where  a.season is not null
  and  exists (select 1 from (
         select unnest(a.tags)
         intersect select unnest(array['yaz','sonbahar','kis','ilkbahar'])
         except select a.season
       ) x);

-- Artık sütun doğruyu tutuyor — çipleri dizilerden düşür.
update public.rosetta_annotation
set    tags = array(select unnest(tags) except select unnest(array['yaz','sonbahar','kis','ilkbahar'])),
       updated_at = now()
where  tags && array['yaz','sonbahar','kis','ilkbahar'];

-- ── 4. Anayasalardaki mevsim çipini koru, sonra düşür ──────────────────────
-- Ölçüldü: Summer Hits `yaz` arıyor (0199 ad'dan üretmiş). Çip skorlamaya
-- zaten girmiyordu (anchor_count=0) ama NİYET bilgisi değerli — `purpose`
-- boşsa oraya insan okur not düşülür ki kullanıcı ne demek istediğini görsün.
update public.rosetta_constitution c
set    purpose = 'Mevsim odağı: ' || (
         select string_agg(distinct s.value->>'tag', ', ')
         from jsonb_array_elements(c.seeking) s
         where s.value->>'tag' in ('yaz','sonbahar','kis','ilkbahar')
       ) || ' (0203 taşıması — çip sözlüğünden düştü, dilediğin gibi düzelt)',
       updated_at = now()
where  (c.purpose is null or c.purpose = '')
  and  exists (select 1 from jsonb_array_elements(c.seeking) s
               where s.value->>'tag' in ('yaz','sonbahar','kis','ilkbahar'));

update public.rosetta_constitution c
set    seeking = coalesce((
         select jsonb_agg(s.value)
         from jsonb_array_elements(c.seeking) s
         where s.value->>'tag' not in ('yaz','sonbahar','kis','ilkbahar')
       ), '[]'::jsonb),
       updated_at = now()
where  exists (select 1 from jsonb_array_elements(c.seeking) s
               where s.value->>'tag' in ('yaz','sonbahar','kis','ilkbahar'));

-- ── 5. Season çiplerini sil ────────────────────────────────────────────────
-- Bilgi §3-§4'te taşındı. Yalnız SİSTEM çipleri silinir; kullanıcı kendi
-- eliyle 'yaz' adında özel bir çip yarattıysa ona dokunulmaz.
delete from public.rosetta_tag
where  facet = 'season' and is_system = true;

-- ── 6. CHECK'i son hâline daralt ───────────────────────────────────────────
-- ⚠ DARALTMA — ama güvenli: §2 ve §5'ten sonra eski değerleri taşıyan SATIR
-- KALMADI. Kısıt yalnız ileride yanlış facet yazılmasını engeller.
-- Yine de savunmacı davran: hâlâ eski facet'te satır varsa DARALTMA (kısıt
-- ihlaliyle migration'ın yarısı uygulanmış hâlde patlamasın).
do $$
begin
  if not exists (
    select 1 from public.rosetta_tag
    where facet in ('technical','color','space','season')
  ) then
    alter table public.rosetta_tag drop constraint if exists rosetta_tag_facet_check;
    alter table public.rosetta_tag add constraint rosetta_tag_facet_check
      check (facet in ('emotion','context','atmosphere','sound'));
  else
    raise warning '0203: eski facet tasiyan satir kaldi — CHECK daraltilmadi';
  end if;
end $$;

comment on table public.rosetta_tag is
  'Rosetta: etiket sozlugu + URETILEN imza (0196, facet sadelestirme 0203). 4 facet: emotion/context/atmosphere/sound. MEVSIM burada DEGIL — annotation.season sutununda (tek kaynak). signature 0197 hesaplar, elle yazilmaz. anchor_count=0 ise etiket SKORLAMAYA GIRMEZ.';

-- ── 7. Seed fonksiyonunu yeni sözlüğe göre yeniden yaz ─────────────────────
-- ⚠ Bu fonksiyon 0196'da tanımlandı; orayı DÜZENLEMİYORUZ (§4.4 append-only).
-- `create or replace` ile ileri doğru değiştiriyoruz.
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
    -- DUYGU (10) — sarkinin sende birak tigi his
    (p_user_id,'ozlem',        'emotion','Özlem',            true),
    (p_user_id,'guc',          'emotion','Güç',              true),
    (p_user_id,'huzur',        'emotion','Huzur',            true),
    (p_user_id,'ofke',         'emotion','Öfke',             true),
    (p_user_id,'gece-hissi',   'emotion','Gece',             true),
    (p_user_id,'seksapalite',  'emotion','Seksapalite',      true),
    (p_user_id,'ozgurluk',     'emotion','Özgürlük',         true),
    (p_user_id,'zafer',        'emotion','Zafer',            true),
    (p_user_id,'caresizlik',   'emotion','Çaresizlik',       true),
    (p_user_id,'nostalji',     'emotion','Nostalji',         true),
    -- ORTAM (6) — nerede/ne yaparken
    (p_user_id,'arabada',        'context','Arabada',         true),
    (p_user_id,'gece-yuruyusu',  'context','Gece Yürüyüşü',   true),
    (p_user_id,'spor',           'context','Spor',            true),
    (p_user_id,'yagmur',         'context','Yağmur',          true),
    (p_user_id,'yatakta-kulaklik','context','Yatakta Kulaklık',true),
    (p_user_id,'ucak',           'context','Uçak',            true),
    -- ATMOSFER (12) — hangi sahnede geciyor (eski renk + mekan)
    (p_user_id,'neon-sehir',   'atmosphere','Neon Şehir',     true),
    (p_user_id,'bos-otoyol',   'atmosphere','Boş Otoyol',     true),
    (p_user_id,'sahil',        'atmosphere','Sahil',          true),
    (p_user_id,'cati-kati',    'atmosphere','Çatı Katı',      true),
    (p_user_id,'eski-bar',     'atmosphere','Eski Bar',       true),
    (p_user_id,'orman',        'atmosphere','Orman',          true),
    (p_user_id,'siyah',        'atmosphere','Siyah',          true),
    (p_user_id,'mor',          'atmosphere','Mor',            true),
    (p_user_id,'lacivert',     'atmosphere','Lacivert',       true),
    (p_user_id,'altin',        'atmosphere','Altın',          true),
    (p_user_id,'kirmizi',      'atmosphere','Kırmızı',        true),
    (p_user_id,'turuncu',      'atmosphere','Turuncu',        true),
    -- SES (5) — nasil duyuluyor (eski "teknik")
    (p_user_id,'bassline',      'sound','Bassline',           true),
    (p_user_id,'kirli-gitar',   'sound','Kirli Gitar / Tone', true),
    (p_user_id,'vokal',         'sound','Vokal',              true),
    (p_user_id,'atmosfer-drop', 'sound','Atmosfer / Drop',    true),
    (p_user_id,'synthwave',     'sound','Synthwave',          true)
  on conflict (user_id, tag_key) do update
    -- Sozluk gelisirse mevcut kullanicida da guncellensin. signature ve
    -- anchor_count'a DOKUNULMAZ — onlar uretilen degerler.
    set facet = excluded.facet,
        label = excluded.label
    where public.rosetta_tag.is_system = true;

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

comment on function public.rosetta_seed_tags(uuid) is
  'Rosetta: sistem cip sozlugunu kurar/gunceller (0196, sadelestirme 0203). 31 cip / 4 facet. Mevsim cipi YOK — annotation.season sutunu tek kaynak.';

grant execute on function public.rosetta_seed_tags(uuid) to authenticated, service_role;

-- ── 8. Ozel cip ekleme (Efendim'in karari: serbest cip acik) ───────────────
-- Kullanici kendi cipini yaratabilir. Sistem cipleri 31'de sabit kalir;
-- ozel cipler ustune biner (is_system=false).
--
-- ⚠ tag_key GUVENLIGI: anahtar SERBEST METINDEN uretilir. Motor (0197) bu
-- anahtari dizi karsilastirmasinda kullaniyor; bosluk/buyuk harf/aksan
-- kacarsa ayni cip iki farkli anahtarla iki kez olusur ve imza boluner.
-- Bu yuzden normalizasyon DB tarafinda, tek yerde yapilir.
create or replace function public.rosetta_add_custom_tag(
  p_user_id uuid,
  p_label   text,
  p_facet   text
)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_key text;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  if p_facet not in ('emotion','context','atmosphere','sound') then
    raise exception 'gecersiz facet: %', p_facet;
  end if;

  if p_label is null or btrim(p_label) = '' then
    raise exception 'etiket adi bos olamaz';
  end if;

  if length(btrim(p_label)) > 40 then
    raise exception 'etiket adi cok uzun (max 40)';
  end if;

  -- Turkce aksanlari ASCII'ye indir, kucult, bosluklari tireye cevir.
  -- ⚠ `lower()` Turkce I/i'yi dogru cevirmez; once I→i eslemesi elle yapilir.
  v_key := lower(translate(btrim(p_label),
             'ÇĞİIÖŞÜçğıiöşü', 'cgiiosucgiiosu'));
  v_key := regexp_replace(v_key, '[^a-z0-9]+', '-', 'g');
  v_key := btrim(v_key, '-');

  if v_key = '' then
    raise exception 'etiket adindan gecerli anahtar uretilemedi';
  end if;

  insert into public.rosetta_tag (user_id, tag_key, facet, label, is_system)
  values (p_user_id, v_key, p_facet, btrim(p_label), false)
  on conflict (user_id, tag_key) do nothing;  -- ayni cip iki kez eklenirse sessiz gec

  return v_key;
end;
$function$;

comment on function public.rosetta_add_custom_tag(uuid, text, text) is
  'Rosetta: kullanici kendi cipini ekler (0203). tag_key serbest metinden NORMALIZE edilerek uretilir (Turkce aksan + bosluk) — ayni cipin iki anahtarla bolunmesini onler. is_system=false.';

grant execute on function public.rosetta_add_custom_tag(uuid, text, text) to authenticated, service_role;
