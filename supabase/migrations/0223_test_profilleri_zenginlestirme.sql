-- ============================================================
-- 0223_test_profilleri_zenginlestirme.sql
-- Plan 10 FAZ 2 — test profillerini Efendim'in profiline göre yeniden tasarla.
--
-- Efendim (2026-08-06): "Test kullanıcılarının profilleri de çok boş duruyor,
-- kendi profilime bakıyorum bir de onlar — arada devasa fark var. Amaç onları
-- organik kullanıcı gibi devasa binlerce veri kaydıyla değil, statik de olsa
-- DOLU profillerle görmek."
--
-- ⚠ ÖLÇÜLEN DURUM (2026-08-06): şablon tekrarı bariz —
--   · 13 kadın profilin tamamı yalnız 2 meslekten biri ("İçerik Editörü" /
--     "Mimarlık Öğrencisi"), bio'ları harfi harfine aynı
--   · yaşlar yalnız 27 ve 29 — Efendim 21 yaşında, hepsi 6-8 yaş büyük
--   · ilgi alanı 2-3 adet (Efendim'de 8)
--   · prompt 2 adet (havuzda 7 soru var)
--
-- MİHENK TAŞI — Efendim'in profili (ölçüldü):
--   21 yaş (2005-05-30) · Ankara · ODTÜ · 8 ilgi:
--   coding, coffee, formula1, gym, photography, production, tennis, travel
--
-- TASARIM: ilgi örtüşmesi KADEMELİ. Yakın profiller Efendim'in ilgilerinden
-- 5-6'sını paylaşır, uzaklar 1-2. Böylece "ortak ilgi" sıralaması test edilebilir.
-- Şehir: bir kısmı Ankara (same_city_only filtresi denenebilsin).
-- Yaş: 19-26 (Efendim 21) — yaş filtresi için gerçek bir yelpaze.
--
-- ⚠ ORGANİK KULLANICILARA DOKUNULMAZ (_is_test_profile kapısı, 0222).
-- ============================================================

-- ── 1) Kimlik: yaş / şehir / üniversite / meslek / bio ──────────────────────
-- Tek tek yazılıyor: rastgele üretim "dolu ama sahte" hissi verir, Efendim'in
-- istediği "gerçekçi olmasa da dolu dolu" ancak elle kurgulanmış metinle olur.
WITH yeni AS (
  SELECT * FROM (VALUES
    -- username, dogum, sehir, universite, meslek, bio
    ('selin_arslan', DATE '2005-02-11', 'Ankara', 'ODTÜ', 'Endüstri Müh. Öğrencisi',
     'ODTÜ kampüsünde kulaklık takılı gezen kişi benim. Türkçe rap ve gece stüdyo seansları.'),
    ('zeynep_koc', DATE '2004-09-23', 'Ankara', 'Hacettepe Üniversitesi', 'Grafik Tasarımcı',
     'Beat yapmayı yeni öğreniyorum, kahve içmeyi çoktan öğrendim. Konser arkadaşı arıyorum.'),
    ('melis_ozturk', DATE '2005-06-30', 'Ankara', 'Bilkent Üniversitesi', 'Bilgisayar Müh. Öğrencisi',
     'Kod yazarken rap, spor salonunda rock. F1 pazarları kutsaldır.'),
    ('gizem_turk', DATE '2003-12-05', 'Ankara', 'Gazi Üniversitesi', 'Fotoğrafçı',
     'Konser fotoğrafı çekiyorum, ön sırada olmayı severim. Analog makine ve uzun yürüyüşler.'),
    ('defne_yildiz', DATE '2004-04-17', 'İstanbul', 'Boğaziçi Üniversitesi', 'Müzik Prodüktörü',
     'Kadıköy''de plak avcısı. Ürettiğim beat''leri kimseye dinletmiyorum ama bir gün.'),
    ('pelin_kurt', DATE '2006-01-08', 'Ankara', 'Atılım Üniversitesi', 'Mimarlık Öğrencisi',
     'Maket keserken alt-rock, sabaha karşı Türkçe rap. Tenis kortunda bulunabilirim.'),
    ('nisa_erol', DATE '2005-11-19', 'Eskişehir', 'Anadolu Üniversitesi', 'İletişim Öğrencisi',
     'Festival sezonunu iple çekerim. Kamp ateşi + gitar kombinasyonuna zaafım var.'),
    ('sude_aydin', DATE '2003-07-02', 'İzmir', 'Dokuz Eylül Üniversitesi', 'UX Tasarımcı',
     'Sahil koşusu ve podcast bağımlısı. Müzik zevkim mevsime göre tamamen değişir.'),
    ('irem_bulut', DATE '2002-03-26', 'Muğla', 'Muğla Sıtkı Koçman Üniversitesi', 'Deniz Biyoloğu',
     'Dalış sonrası kulaklık takıp sessiz kalmayı severim. Ambient ve post-rock.'),
    ('nazli_kara', DATE '2004-10-14', 'Kayseri', 'Erciyes Üniversitesi', 'Psikoloji Öğrencisi',
     'Şarkı sözlerini fazla ciddiye alan tip. Kitap kulübü ve uzun otobüs yolculukları.'),
    ('deniz_ozkan', DATE '2001-05-09', 'Bursa', 'Uludağ Üniversitesi', 'Veri Analisti',
     'Tablo yaparken lo-fi, hafta sonu metal. İkisi arasında bir denge kurdum sayılır.'),
    ('elif_sahin', DATE '2000-08-21', 'Adana', 'Çukurova Üniversitesi', 'Öğretmen',
     'Klasik gitar çalıyorum, öğrencilerime de öğretiyorum. Sinema salonunda en arka sıra.'),
    ('aylin_demir', DATE '2002-12-30', 'Antalya', 'Akdeniz Üniversitesi', 'Freelance Çevirmen',
     'Çeviri yaparken enstrümantal, sonra ödül olarak konser bileti. Yoga ve deniz.')
  ) AS t(username, dogum, sehir, universite, meslek, bio)
)
UPDATE public.social_profiles sp
SET birth_date = y.dogum,
    city       = y.sehir,
    country    = 'TR',
    university = y.universite,
    occupation = y.meslek,
    bio        = y.bio,
    updated_at = now()
FROM yeni y
WHERE sp.username = y.username
  AND public._is_test_profile(sp.user_id);

-- ── 2) İlgi alanları — Efendim'in 8 ilgisiyle KADEMELİ örtüşme ──────────────
-- Efendim: coding, coffee, formula1, gym, photography, production, tennis, travel
-- Kademe A (5-6 ortak) → "aynı dünyadan" hissi
-- Kademe B (3-4 ortak) → makul yakınlık
-- Kademe C (1-2 ortak) → uzak ama boş değil
DELETE FROM public.profile_interests
WHERE public._is_test_profile(user_id);

INSERT INTO public.profile_interests (user_id, interest_key)
SELECT sp.user_id, k.interest_key
FROM public.social_profiles sp
JOIN (VALUES
  -- ── Kademe A: Efendim'in ilgilerinden 5-6 tanesi ──
  ('selin_arslan', ARRAY['production','coding','coffee','gym','concerts','songwriting','vinyl']),
  ('zeynep_koc',   ARRAY['production','coffee','photography','concerts','design','djing','record_shops']),
  ('melis_ozturk', ARRAY['coding','formula1','gym','coffee','gaming','esports','tech']),
  ('gizem_turk',   ARRAY['photography','music_photography','concerts','travel','coffee','cinema','festivals']),
  -- ── Kademe B: 3-4 ortak ──
  ('defne_yildiz', ARRAY['production','vinyl','record_shops','coffee','songwriting','cinema','thrifting']),
  ('pelin_kurt',   ARRAY['tennis','design','concerts','coffee','books','city_walks','painting']),
  ('nisa_erol',    ARRAY['festivals','concerts','camping','guitar','travel','photography','hiking']),
  ('sude_aydin',   ARRAY['running','podcasts','design','travel','beach','coffee','yoga']),
  -- ── Kademe C: 1-2 ortak, kendi dünyaları ──
  ('irem_bulut',   ARRAY['swimming','astronomy','books','travel','meditation','pets','hiking']),
  ('nazli_kara',   ARRAY['books','poetry','podcasts','writing','cinema','tea','volunteering']),
  ('deniz_ozkan',  ARRAY['coding','board_games','gaming','cooking','craft_beer','tech','chess']),
  ('elif_sahin',   ARRAY['guitar','classical','cinema','theatre','books','languages','piano']),
  ('aylin_demir',  ARRAY['yoga','languages','beach','travel','cooking','museums','vegan'])
) AS src(username, keys) ON src.username = sp.username::text
CROSS JOIN LATERAL unnest(src.keys) AS k(interest_key)
WHERE public._is_test_profile(sp.user_id);

-- ── 3) Prompt cevapları — havuzda 7 soru var, her profile 3-4 tane ──────────
-- ⚠ `prompt_key` PROMPTS sabitinden gelmeli (src/lib/social/profile-constants.ts):
--   guilty_pleasure · three_am · on_repeat · first_song · cried_live ·
--   first_album · desert_island
-- `track_id` NULL bırakılıyor: sahte track bağlamak yerine metin cevap yeterli;
-- UI `kind:'track'` olanlarda kapak yoksa metni gösterir.
DELETE FROM public.profile_prompts
WHERE public._is_test_profile(user_id);

INSERT INTO public.profile_prompts (user_id, prompt_key, answer, position)
SELECT sp.user_id, src.prompt_key, src.answer, src.pos
FROM public.social_profiles sp
JOIN (VALUES
  ('selin_arslan','on_repeat','Ay — Elyas & Taha',1),
  ('selin_arslan','three_am','Vazgeçtim Senden — Mavi Gri',2),
  ('selin_arslan','desert_island','Ati242 — ne çıkarsa',3),
  ('zeynep_koc','on_repeat','Hanımefendi — Motive',1),
  ('zeynep_koc','first_song','Olman Gerekli — Chef Bi',2),
  ('zeynep_koc','cried_live','Madrigal — ilk sıradaydım',3),
  ('melis_ozturk','on_repeat','Ya Yoksan — Kiofly',1),
  ('melis_ozturk','guilty_pleasure','Sabaha karşı Pop Smoke',2),
  ('melis_ozturk','desert_island','Falling In Reverse — hepsi',3),
  ('gizem_turk','cried_live','Palaye Royale — ön sıra, objektif elimde',1),
  ('gizem_turk','on_repeat','Chase Atlantic gecesi',2),
  ('gizem_turk','first_album','Currents — Tame Impala',3),
  ('defne_yildiz','first_album','Kadıköy''den aldığım ilk plak',1),
  ('defne_yildiz','three_am','Aspova — stüdyo saatleri',2),
  ('defne_yildiz','guilty_pleasure','Kimseye söylemediğim bir Türkçe pop şarkısı',3),
  ('pelin_kurt','on_repeat','Adamlar — Dedublüman arası',1),
  ('pelin_kurt','three_am','Maket keserken Imminence',2),
  ('nisa_erol','first_song','Kamp ateşinde çalınan ilk gitar',1),
  ('nisa_erol','cried_live','Dolu Kadehi Ters Tut — festival',2),
  ('nisa_erol','desert_island','Bir festival kayıt albümü',3),
  ('sude_aydin','on_repeat','Sahil koşusu playlist''i',1),
  ('sude_aydin','guilty_pleasure','Koşarken açtığım eurodance',2),
  ('irem_bulut','three_am','Dalış sonrası ambient',1),
  ('irem_bulut','desert_island','April Rain — sessizlik gibi',2),
  ('nazli_kara','first_song','Sözlerini ezberlediğim ilk şarkı',1),
  ('nazli_kara','three_am','Otobüste camdan bakarken',2),
  ('nazli_kara','cried_live','Şiir gibi söyleyen herkes',3),
  ('deniz_ozkan','guilty_pleasure','Tablo yaparken lo-fi',1),
  ('deniz_ozkan','on_repeat','Hafta sonu metal listesi',2),
  ('elif_sahin','first_song','Klasik gitarla çaldığım ilk parça',1),
  ('elif_sahin','first_album','Öğretmenimin verdiği kaset',2),
  ('aylin_demir','three_am','Çeviri biterken enstrümantal',1),
  ('aylin_demir','cried_live','Denize bakan bir sahne',2)
) AS src(username, prompt_key, answer, pos) ON src.username = sp.username::text
WHERE public._is_test_profile(sp.user_id);

-- ── Doğrulama nöbetçisi ─────────────────────────────────────────────────────
DO $$
DECLARE
  v_az_ilgi   INT;
  v_az_prompt INT;
  v_kisa_bio  INT;
  v_ayni_bio  INT;
  v_gecersiz  INT;
  v_yas_min   INT;
  v_yas_max   INT;
  v_ankara    INT;
BEGIN
  -- Efendim'de 8 ilgi var; test profilleri en az 6 taşımalı ("dolu" ölçütü).
  SELECT count(*) INTO v_az_ilgi FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND (SELECT count(*) FROM public.profile_interests i WHERE i.user_id=sp.user_id) < 6;

  SELECT count(*) INTO v_az_prompt FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND (SELECT count(*) FROM public.profile_prompts p WHERE p.user_id=sp.user_id) < 2;

  SELECT count(*) INTO v_kisa_bio FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND char_length(COALESCE(sp.bio,'')) < 40;

  -- Şablon tekrarı nöbetçisi: aynı bio iki profilde görünmemeli.
  SELECT count(*) INTO v_ayni_bio FROM (
    SELECT sp.bio FROM public.social_profiles sp
    WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    GROUP BY sp.bio HAVING count(*) > 1
  ) t;

  -- Uydurma ilgi anahtarı yazılmadığını doğrula (UI sözlüğünde olmayan anahtar
  -- ekranda ham string olarak görünür — sessiz kalite kaybı).
  SELECT count(*) INTO v_gecersiz FROM public.profile_prompts p
  WHERE public._is_test_profile(p.user_id)
    AND p.prompt_key NOT IN ('guilty_pleasure','three_am','on_repeat','first_song',
                             'cried_live','first_album','desert_island');

  SELECT min(date_part('year', age(birth_date))::int),
         max(date_part('year', age(birth_date))::int)
  INTO v_yas_min, v_yas_max
  FROM public.social_profiles
  WHERE public._is_test_profile(user_id) AND gender='female';

  SELECT count(*) INTO v_ankara FROM public.social_profiles
  WHERE public._is_test_profile(user_id) AND gender='female' AND city='Ankara';

  IF v_az_ilgi > 0 THEN RAISE EXCEPTION 'FAZ2: % profilde 6''dan az ilgi', v_az_ilgi; END IF;
  IF v_az_prompt > 0 THEN RAISE EXCEPTION 'FAZ2: % profilde 2''den az prompt', v_az_prompt; END IF;
  IF v_kisa_bio > 0 THEN RAISE EXCEPTION 'FAZ2: % profilde bio 40 karakterden kisa', v_kisa_bio; END IF;
  IF v_ayni_bio > 0 THEN RAISE EXCEPTION 'FAZ2: % bio birden fazla profilde tekrar ediyor', v_ayni_bio; END IF;
  IF v_gecersiz > 0 THEN RAISE EXCEPTION 'FAZ2: % gecersiz prompt_key', v_gecersiz; END IF;
  -- Efendim 21 yasinda; yas filtresi test edilebilsin diye yelpaze sart.
  IF v_yas_max - v_yas_min < 5 THEN
    RAISE EXCEPTION 'FAZ2: yas yelpazesi dar (%-%)', v_yas_min, v_yas_max;
  END IF;
  IF v_ankara < 3 THEN
    RAISE EXCEPTION 'FAZ2: Ankara''li aday % — same_city_only filtresi test edilemez', v_ankara;
  END IF;

  RAISE NOTICE 'FAZ2 OK: yas %-%, Ankara %, sablon tekrari yok', v_yas_min, v_yas_max, v_ankara;
END $$;
