-- ============================================================
-- 0229_erkek_test_profilleri_tamamlama.sql
-- Plan 10 FAZ 3b (1/2) — erkek test profillerini FAZ 2+3 standardına getir.
--
-- ⚠ ÖLÇÜLEN KIRIK (#13, 2026-08-06): `build_match_batch` tüm kullanıcılar için
--   koşturuldu → 34 kullanıcı, 47 slot. **18 erkek test profili SIFIR slot.**
--   Adım adım (alp_cetin): karşılıklı tercih 13 → müzik verisi olan 13 →
--   ham eşiği geçen 0. Yani 13 aday var ama HİÇBİRİYLE ortaklık yok.
--
--   Kök neden FAZ 2/3 EKSİĞİ: DELETE'ler tüm test profillerini temizledi,
--   yeniden doldurma yalnız KADIN profillere koştu. Erkeklerde ağırlık=0,
--   ilgi=0, prompt=0 kaldı.
--
-- ⚠ DERS: tek kullanıcıda yeşil, sistemde yeşil demek değil. Denetim
--   POPÜLASYON üzerinde yapılmalı.
-- ============================================================

-- ── 1) Kimlik: bio / yaş / şehir / meslek (şablon tekrarı kaldırılıyor) ─────
-- Ölçüldü: bio uzunlukları 66/59/56 — üç şablon, 18 profil. Yaşlar 24/25/28.
WITH yeni AS (
  SELECT * FROM (VALUES
    ('emre_kaya',    DATE '2004-03-12', 'Ankara',     'ODTÜ',                    'Makine Müh. Öğrencisi',
     'Kampüste gitar taşıyan adam benim. Türkçe rap ve alt-rock arasında gidip geliyorum.'),
    ('kaan_polat',   DATE '2005-08-27', 'Ankara',     'Bilkent Üniversitesi',    'Yazılım Geliştirici',
     'Gece kod, sabah spor. Playlist''im tamamen tempo üzerine kurulu.'),
    ('alp_cetin',    DATE '2003-01-19', 'İstanbul',   'Boğaziçi Üniversitesi',   'Ses Mühendisi',
     'Stüdyoda çalışıyorum, kulaklığım kafamdan hiç inmiyor. Mix yapmayı seviyorum.'),
    ('arda_soylu',   DATE '2004-11-03', 'İstanbul',   'İTÜ',                     'Endüstriyel Tasarımcı',
     'Plak topluyorum ama dijitalden de vazgeçemiyorum. İkisi arasında bir denge kurdum.'),
    ('tolga_bayrak', DATE '2002-06-14', 'İstanbul',   'Koç Üniversitesi',        'Girişimci',
     'Toplantı arası kulaklık, hafta sonu konser. Enerjisi yüksek her şeyi severim.'),
    ('can_erdem',    DATE '2005-04-08', 'Eskişehir',  'Anadolu Üniversitesi',    'Sinema Öğrencisi',
     'Film müziği takıntım var. Sahne kurarken hep önce şarkıyı seçerim.'),
    ('cem_akgul',    DATE '2003-09-30', 'Ankara',     'Hacettepe Üniversitesi',  'Fizyoterapist',
     'Koşarken rap, dinlenirken ambient. Vücudum hangi tempoyu isterse.'),
    ('baris_gunes',  DATE '2004-02-21', 'İzmir',      'Dokuz Eylül Üniversitesi','Grafik Tasarımcı',
     'Sahilde yürürken dinlediklerim başka, masa başında başka. İkisi de ben.'),
    ('burak_yilmaz', DATE '2001-12-05', 'İzmir',      'Ege Üniversitesi',        'Veri Mühendisi',
     'Metal dinleyip tablo yapan tuhaf tip. F1 pazarları da kutsal.'),
    ('hakan_sen',    DATE '2002-07-17', 'İzmir',      'İzmir Ekonomi Üniversitesi','Pazarlama Uzmanı',
     'Konser bileti biriktiriyorum, duvarım dolu. Canlı müzik başka bir şey.'),
    ('ufuk_dogan',   DATE '2005-10-11', 'Ankara',     'Gazi Üniversitesi',       'Müzik Öğretmeni',
     'Piyano çalıyorum, öğrencilerime de öğretiyorum. Klasikten rap''e geçiş yapabilirim.'),
    ('mert_aksoy',   DATE '2003-05-23', 'Konya',      'Selçuk Üniversitesi',     'Mimar',
     'Çizim yaparken enstrümantal şart. Şehir gezileri ve fotoğraf.'),
    ('onur_celik',   DATE '2004-08-09', 'Gaziantep',  'Gaziantep Üniversitesi',  'Aşçı',
     'Mutfakta ritim önemli. Yemek yaparken listem hep hareketli olur.'),
    ('eren_kilic',   DATE '2002-01-26', 'Samsun',     'Ondokuz Mayıs Üniversitesi','Spor Eğitmeni',
     'Antrenman listesi hazırlamak benim işim. Tempo düşerse motivasyon düşer.'),
    ('koray_unal',   DATE '2005-03-15', 'Antalya',    'Akdeniz Üniversitesi',    'Turizm Öğrencisi',
     'Yaz boyu sahilde çalışıyorum, kışın konser peşindeyim. Festival bağımlısı.'),
    ('serkan_ipek',  DATE '2001-09-04', 'Diyarbakır', 'Dicle Üniversitesi',      'Öğretmen',
     'Yerel müziğe meraklıyım ama listemde her şey var. Kitap ve uzun yolculuk.'),
    ('yasin_aktas',  DATE '2003-11-28', 'Van',        'Van Yüzüncü Yıl Üniversitesi','Veteriner',
     'Sahada çok vakit geçiriyorum, kulaklık en iyi arkadaşım. Doğa ve sessiz parçalar.')
  ) AS t(username, dogum, sehir, universite, meslek, bio)
)
UPDATE public.social_profiles sp
SET birth_date=y.dogum, city=y.sehir, country='TR',
    university=y.universite, occupation=y.meslek, bio=y.bio, updated_at=now()
FROM yeni y
WHERE sp.username::text = y.username AND public._is_test_profile(sp.user_id);

-- ── 2) İlgi alanları — kadın profillerle KESİŞECEK şekilde ─────────────────
-- ⚠ Önemli: erkek profillerin ilgileri kadın profillerin ilgi havuzuyla
--   örtüşmeli, yoksa "ortak ilgi" hiçbir çift için oluşmaz.
INSERT INTO public.profile_interests (user_id, interest_key)
SELECT sp.user_id, k.interest_key
FROM public.social_profiles sp
JOIN (VALUES
  ('emre_kaya',    ARRAY['guitar','concerts','production','coffee','gym','songwriting','festivals']),
  ('kaan_polat',   ARRAY['coding','gym','tech','coffee','gaming','running','esports']),
  ('alp_cetin',    ARRAY['production','djing','vinyl','concerts','record_shops','tech','coffee']),
  ('arda_soylu',   ARRAY['vinyl','record_shops','design','thrifting','cinema','coffee','photography']),
  ('tolga_bayrak', ARRAY['startups','concerts','festivals','nightlife','travel','coffee','tech']),
  ('can_erdem',    ARRAY['film_scores','cinema','concerts','photography','books','coffee','writing']),
  ('cem_akgul',    ARRAY['running','gym','podcasts','meditation','coffee','hiking','yoga']),
  ('baris_gunes',  ARRAY['design','photography','beach','city_walks','coffee','cinema','travel']),
  ('burak_yilmaz', ARRAY['coding','formula1','gaming','craft_beer','tech','board_games','chess']),
  ('hakan_sen',    ARRAY['concerts','festivals','live_venues','travel','nightlife','photography','music_photography']),
  ('ufuk_dogan',   ARRAY['piano','classical','singing','songwriting','books','theatre','guitar']),
  ('mert_aksoy',   ARRAY['design','photography','city_walks','travel','museums','coffee','painting']),
  ('onur_celik',   ARRAY['cooking','food','street_food','wine','travel','podcasts','brunch']),
  ('eren_kilic',   ARRAY['gym','running','martial_arts','swimming','podcasts','cycling','tennis']),
  ('koray_unal',   ARRAY['festivals','beach','travel','surfing','nightlife','camping','concerts']),
  ('serkan_ipek',  ARRAY['books','poetry','languages','volunteering','tea','cinema','writing']),
  ('yasin_aktas',  ARRAY['pets','hiking','camping','astronomy','mountains','photography','meditation'])
) AS src(username, keys) ON src.username = sp.username::text
CROSS JOIN LATERAL unnest(src.keys) AS k(interest_key)
WHERE public._is_test_profile(sp.user_id)
ON CONFLICT DO NOTHING;

-- ── 3) Prompt cevapları ────────────────────────────────────────────────────
INSERT INTO public.profile_prompts (user_id, prompt_key, answer, position)
SELECT sp.user_id, src.prompt_key, src.answer, src.pos
FROM public.social_profiles sp
JOIN (VALUES
  ('emre_kaya','on_repeat','Ay — Elyas & Taha',1),
  ('emre_kaya','first_song','Kampüste ilk çaldığım akor',2),
  ('kaan_polat','on_repeat','Ya Yoksan — Kiofly',1),
  ('kaan_polat','three_am','Deploy beklerken lo-fi',2),
  ('alp_cetin','desert_island','Currents — Tame Impala',1),
  ('alp_cetin','guilty_pleasure','Kendi mix''lerimi dinlemek',2),
  ('arda_soylu','first_album','Kadıköy''den aldığım ilk plak',1),
  ('arda_soylu','on_repeat','Vazgeçtim Senden — Mavi Gri',2),
  ('tolga_bayrak','cried_live','Madrigal — ön sıradaydım',1),
  ('tolga_bayrak','on_repeat','Hanımefendi — Motive',2),
  ('can_erdem','first_song','Bir film jeneriğinde duyduğum parça',1),
  ('can_erdem','desert_island','Bir soundtrack albümü',2),
  ('cem_akgul','on_repeat','Antrenman listesinin ilk şarkısı',1),
  ('cem_akgul','three_am','Koşu sonrası ambient',2),
  ('baris_gunes','on_repeat','Sahil yürüyüşü listesi',1),
  ('baris_gunes','guilty_pleasure','Masa başında açtığım eski pop',2),
  ('burak_yilmaz','on_repeat','Falling In Reverse — hepsi',1),
  ('burak_yilmaz','guilty_pleasure','Tablo yaparken lo-fi',2),
  ('hakan_sen','cried_live','Palaye Royale — bilet duvarımda',1),
  ('hakan_sen','first_album','İlk konser biletim',2),
  ('ufuk_dogan','first_song','Piyanoda çaldığım ilk parça',1),
  ('ufuk_dogan','desert_island','Bir klasik derleme',2),
  ('mert_aksoy','three_am','Çizim biterken enstrümantal',1),
  ('mert_aksoy','on_repeat','Adamlar — Dedublüman arası',2),
  ('onur_celik','on_repeat','Mutfak listesi, hep hareketli',1),
  ('onur_celik','guilty_pleasure','Servis sırasında açtığım pop',2),
  ('eren_kilic','on_repeat','Ati242 — antrenman şart',1),
  ('eren_kilic','three_am','Gece koşusu',2),
  ('koray_unal','cried_live','Festival kapanışı',1),
  ('koray_unal','on_repeat','Yaz sezonu listesi',2),
  ('serkan_ipek','first_song','Sözlerini ezberlediğim ilk şarkı',1),
  ('serkan_ipek','desert_island','Ahmet Kaya — bir derleme',2),
  ('yasin_aktas','three_am','Sahada geçen uzun geceler',1),
  ('yasin_aktas','desert_island','April Rain — sessizlik gibi',2)
) AS src(username, prompt_key, answer, pos) ON src.username = sp.username::text
WHERE public._is_test_profile(sp.user_id)
ON CONFLICT DO NOTHING;

DO $$
DECLARE v_eksik INT; v_ayni INT;
BEGIN
  SELECT count(*) INTO v_eksik FROM public.social_profiles sp
  WHERE sp.gender='male' AND public._is_test_profile(sp.user_id)
    AND sp.username::text <> 'test'
    AND ((SELECT count(*) FROM public.profile_interests i WHERE i.user_id=sp.user_id) < 6
      OR char_length(COALESCE(sp.bio,'')) < 40);

  SELECT count(*) INTO v_ayni FROM (
    SELECT sp.bio FROM public.social_profiles sp
    WHERE public._is_test_profile(sp.user_id) AND sp.bio IS NOT NULL AND sp.bio <> ''
    GROUP BY sp.bio HAVING count(*) > 1) t;

  IF v_eksik > 0 THEN RAISE EXCEPTION 'FAZ3b: % erkek profil hala eksik', v_eksik; END IF;
  IF v_ayni > 0 THEN RAISE EXCEPTION 'FAZ3b: % bio tekrar ediyor', v_ayni; END IF;
  RAISE NOTICE 'FAZ3b-1 OK: kimlik+ilgi+prompt tamam';
END $$;
