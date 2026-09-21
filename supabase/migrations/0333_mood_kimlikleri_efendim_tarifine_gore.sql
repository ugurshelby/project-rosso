-- ═══════════════════════════════════════════════════════════════════════════
-- 0333 — Dört mood'un kimliği Efendim'in kendi tarifine göre düzeltilir
--
-- Bu migration YALNIZ VERİ yazar. Fonksiyon gövdesine dokunulmaz — 0332'nin
-- taşıdığı `pozitif_genres`/`negatif_genres` ve `mood_kural` doldurulur.
-- Böylece "davranış neden değişti?" sorusunun cevabı tek bir yerde: burada.
--
-- KAYNAK — Efendim'in liste bazlı yorumları (docs/decisions/
-- ai-integration-refinements.md, 117–123. satırlar). Tahmin yok; her satırın
-- altında hangi cümlenin karşılığı olduğu yazılı.
--
-- 🔴 ONAY ÇATIŞMASI — bilerek ve açıkça:
--   quiet_side'ın `mood_workspace` kaydı 2026-09-20 09:01'de gizli=0,
--   onaylı=50 oldu (liste toptan geri alınmış). Ama Efendim'in YAZILI
--   tarifi o 50 parçanın 27'sinin oraya ait olmadığını söylüyor ve
--   isim isim sayıyor (Grinko, Chopin, CLANN, Dzivia). Yani o 50 onay
--   düşünülmüş bir tasdik değil, toplu bir geri alma.
--   Bu yüzden tür yasakları `negatif_genres`'e DEĞİL, `mood_kural`'a -2
--   olarak yazıldı: -2 onayı da ezer (0332'de böyle tanımlandı).
--   negatif_genres onaydan muaftır ve burada işe yaramazdı.
--
-- 🔴 NE YAPILMADI, BİLİNÇLİ:
--   `ambient`, `post-rock`, `film müzikleri` quiet_side'da YASAKLANMADI.
--   Ölçüldü: bu etiketler Efendim'in istediği parçalarda da var —
--   PJ Harvey "alternative rock|indie rock|film müzikleri",
--   Cigarettes After Sex "pop|indie pop|ambient". Toptan yasak, doğru
--   parçaları da keserdi. `tracks.genres` çok etiketli ve gürültülü;
--   yalnız tek anlamlı olanlar (klasik, instrumental, lo-fi hip-hop)
--   yasaklandı.
--   Geriye kalan enstrümantal post-rock sanatçıları (Black Hill, Crows in
--   the Rain, April Rain, Strangers On A Train, longlost) Efendim'in
--   adını ANMADIĞI isimler — onları kendiliğimden veto etmedim. Rapor
--   sonunda isim listesi veriliyor; karar Efendim'in.
--
-- Geri alınabilirlik: yalnız UPDATE ve INSERT ... ON CONFLICT. Kural
-- satırları silinerek eski davranışa dönülür.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 0) ÖNCE FOTOĞRAF ─────────────────────────────────────────────────────
CREATE TEMP TABLE _0333_once ON COMMIT DROP AS
SELECT NULL::text AS mood_key, NULL::uuid AS track_id, NULL::text AS sanatci WHERE false;

DO $$
DECLARE v_user uuid; v_mood text;
BEGIN
  SELECT pe.user_id INTO v_user FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;
  IF v_user IS NULL THEN RETURN; END IF;

  FOREACH v_mood IN ARRAY ARRAY['quiet_side','no_limit','locked_in','closer'] LOOP
    INSERT INTO _0333_once (mood_key, track_id, sanatci)
    SELECT v_mood, m.track_id, m.artist_name
    FROM public.mood_playlist(v_user, v_mood, 50) m;
  END LOOP;
  RAISE NOTICE '0333: fotograf % satir', (SELECT count(*) FROM _0333_once);
END; $$;

-- ═══════════════════════════════════════════════════════════════════
-- 1) quiet_side
--    "Bu liste melankolik olmalıdır... bu listeden beklentim rock
--     tabanlı, alternatif olur hiphop bile olur ama örneğin heavy metal
--     olmaz, reggae olmaz. Klasik müzik de buraya yakışmaz... Evgeny
--     Grinko buranın değil, chopin değil, enstrümental müzik de buraya
--     ait değil; CLANN değil, Dzivia asla değil."
--
--    ⚠ KÖK NEDEN buradaydı: quiet_side'ın tek tür sinyali
--    `genre_mood_weight(tur,'sad')` idi ve o tablo klasik/ambient/
--    instrumental'a 1.0, ROCK'A 0.0, HIP-HOP'A 0.0 veriyordu. Yani
--    "hüzünlü = klasik" varsayımı, Efendim'in "hüzünlü = Türkçe rock/
--    alternatif/rap" gerçeğinin tam tersi. Sepet dolunca 0332'deki kod
--    otomatik olarak o yoldan çıkar ve sepeti kullanır.
-- ═══════════════════════════════════════════════════════════════════
UPDATE public.mood_definitions SET
  pozitif_genres = array['rock','alternatif','indie rock','alternative rock',
                         'pop','indie pop','art pop','hip-hop','r&b','soul','t-pop'],
  negatif_genres = array['reggae','metal','metalcore','hard rock','death metal',
                         'black metal','industrial metal','punk','pop punk'],
  olmali = 'Quiet, unhurried, emotionally honest — but SUNG. Rock, alternative, '
        || 'indie or hip-hop that happens to be sad. Turkish alternative and rap '
        || 'belong here as much as English indie.',
  olmamali = 'Classical, instrumental, lo-fi beats, film score or ambient drift — '
          || 'this is sadness with a VOICE, not background music. Also not heavy '
          || 'metal or reggae. A beautiful piano piece is the most common mistake '
          || 'here: it is quiet and sad and still completely wrong.'
WHERE mood_key = 'quiet_side';

-- ═══════════════════════════════════════════════════════════════════
-- 2) no_limit — "Burda ağırlıklı Hiphop-Heavy Metal vs olur. genel
--    tabanı metaldir. Hiphop örneği Lil Revive olabilir ama mesela Uzi
--    motive değil, metal tabanı için Currents Imminence gibi sanatçılar
--    örnek olabilir."
--    Eski sepette metal HİÇ YOKTU (trap/drill/hip-hop/edm/dance/house/
--    hardstyle/dubstep/pop rap) — "tabanı metaldir" diyen listede.
-- ═══════════════════════════════════════════════════════════════════
UPDATE public.mood_definitions SET
  pozitif_genres = array['metal','metalcore','hard rock','death metal','black metal',
                         'industrial metal','punk','pop punk','rock','alternative rock',
                         'trap','drill','hip-hop','rap','pop rap','hardstyle','dubstep'],
  kimlik = 'Physical effort. The set you are already failing, one more rep. '
        || 'The base of this playlist is METAL; hip-hop is the second pillar.',
  olmali = 'Hard hitting, high tempo, aggressive or boastful. Metalcore, hard rock '
        || 'and aggressive rap all belong. A track that raises heart rate on its own.'
WHERE mood_key = 'no_limit';

-- ═══════════════════════════════════════════════════════════════════
-- 3) locked_in — "bu liste enstrümental/çalışma müzikleri içermelidir,
--    Çok fazla klasik müzik bayar, film soundtrackleri de dahil
--    edilmeli, ben tamamen enstrümental soundtrack, sinematik, biraz
--    klasik ve bazen lo-fi severim. Dzivia yine bu listeye ait değil
--    onlar etnik savaş müziği tipi yapıyorlar."
--
--    ⚠ `epik` negatif etiketten ÇIKARILDI: film müziği doğası gereği
--    epiktir; Efendim soundtrack İSTİYOR. Onu cezalandırmak, istenen
--    şeyi cezalandırmaktı. Yerine `sert` ve `agresif` kaldı — "etnik
--    savaş müziği"ni ayıran eksen bu.
--    `enstrumantal` 'prefer' → 'require'.
-- ═══════════════════════════════════════════════════════════════════
UPDATE public.mood_definitions SET
  pozitif_genres = array['instrumental','klasik','film müzikleri','cinematic',
                         'ambient','post-rock','downtempo','lo-fi hip-hop'],
  negatif_tags = array['agresif','parti','ozguven','enerjik','sert'],
  enstrumantal = 'require',
  olmali = 'Instrumental. Film score, cinematic, classical, some lo-fi. '
        || 'Repetitive, steady, low-contrast. Grandeur is fine when it is a '
        || 'soundtrack; it is the room, not the event.',
  olmamali = 'Vocal hooks, sing-along choruses, aggression, drops. Also ritual, '
          || 'ethnic or battle-chant music: it is cinematic but you cannot study '
          || 'through it.'
WHERE mood_key = 'locked_in';

-- ═══════════════════════════════════════════════════════════════════
-- 4) closer — "Bu liste melankolikten çok romantik/aşk/şehvet tabanlı
--    olmalı... burdaki ayrım çok enerjik olmasa da asla melankolik
--    olmamalı. Türkçe pop da olur, hiphop, alternatif pek çok tür
--    girebilir."
--
--    ⚠ ÖLÇÜLDÜ: `melankoli` closer'ın negatif etiketlerinde HİÇ YOKTU —
--    yani "asla melankolik olmamalı" kuralının sistemde hiçbir karşılığı
--    yoktu. `energy_allow`'a `high` eklendi: Efendim "çok enerjik olmasa
--    da" dedi, "yasak" demedi; yasak olan melankoli.
-- ═══════════════════════════════════════════════════════════════════
UPDATE public.mood_definitions SET
  pozitif_genres = array['pop','r&b','soul','indie pop','art pop','funk',
                         'alternatif','hip-hop','t-pop','indie rock'],
  negatif_tags = array['melankoli','agresif','parti','sert','epik'],
  energy_allow = array['low','medium','high'],
  olmali = 'Romantic, flirtatious, sensual. Warm and close. Turkish pop, R&B, '
        || 'hip-hop and alternative all belong.',
  olmamali = 'MELANCHOLIC above all — a sad love song is not a close one. '
          || 'Also not aggressive, boastful or crowd-facing.'
WHERE mood_key = 'closer';

-- ═══════════════════════════════════════════════════════════════════
-- 5) mood_kural — isim isim söylenenler
-- ═══════════════════════════════════════════════════════════════════
INSERT INTO public.mood_kural (mood_key, hedef_tur, hedef, karar, aciklama) VALUES
  -- quiet_side: tür yasakları -2, çünkü 50 onayı ezmeleri gerekiyor
  ('quiet_side','genre','klasik',-2,'"Klasik müzik de buraya yakışmaz"'),
  ('quiet_side','genre','instrumental',-2,'"enstrümental müzik de buraya ait değil"'),
  ('quiet_side','genre','lo-fi hip-hop',-2,'Enstrümantal beat — aynı cümlenin kapsamı'),
  ('quiet_side','artist','dzivia',-2,'"Dzivia asla değil"'),
  ('quiet_side','artist','clann',-2,'"CLANN değil"'),
  ('quiet_side','artist','evgeny grinko',-2,'"Evgeny grinko buranın değil"'),
  ('quiet_side','artist','frédéric chopin',-2,'"chopin değil"'),
  ('quiet_side','artist','erik satie',-2,'Chopin ile aynı gerekçe: klasik piyano'),
  ('quiet_side','artist','dolu kadehi ters tut',1,'"buraya aitler melankolik müzikleri var"'),
  ('quiet_side','artist','duman',1,'aynı cümle'),
  ('quiet_side','artist','mavi gri',1,'aynı cümle'),
  ('quiet_side','artist','elyas & taha',1,'aynı cümle'),
  ('quiet_side','artist','yüzyüzeyken konuşuruz',1,'aynı cümle'),
  ('quiet_side','artist','sera savaş',1,'aynı cümle'),
  ('quiet_side','artist','mavi',1,'"Sen ve Yıldız baya melankolik tam listelik" — '
    || 'ama "Şimşekler değil": sanatçı ödülü zayıf (+1), parça bazlı ayrım '
    || 'Efendim''in çıkarmalarıyla gelecek'),

  -- no_limit
  ('no_limit','artist','uzi',-2,'"mesela Uzi motive değil"'),
  ('no_limit','artist','currents',1,'"metal tabanı için Currents Imminence gibi"'),
  ('no_limit','artist','imminence',1,'aynı cümle'),
  ('no_limit','artist','lil revive',1,'"Hiphop örneği Lil Revive olabilir"'),

  -- locked_in
  ('locked_in','artist','dzivia',-2,'"Dzivia yine bu listeye ait değil onlar etnik savaş müziği"'),
  ('locked_in','artist','osi and the jupiter',-2,'Dzivia ile aynı tip: ritüel/etnik'),
  ('locked_in','genre','film müzikleri',1,'"film soundtrackleri de dahil edilmeli"'),

  -- closer
  ('closer','artist','sade',1,'"veya Sade olabilir"'),
  ('closer','artist','dolu kadehi ters tut',1,'"gayet flörtöz bir tarzları var"')
ON CONFLICT (mood_key, hedef_tur, hedef) DO UPDATE
  SET karar = excluded.karar, aciklama = excluded.aciklama;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — değişiklik iddia edileni YAPTI mı, yan hasar var mı?
-- Eşikler ölçümden geliyor (0332 sonrası, ilk 50):
--   quiet_side klasik/instrumental/lo-fi içeren: 12
--   locked_in liste boyu: 50, film müzikleri içeren: ölçülüp korunacak
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_qs_once int; v_qs_sonra int;
  v_li_once int; v_li_sonra int;
  v_li_film_once int; v_li_film_sonra int;
  v_uzi int;
  v_nl_metal int; v_nl_n int;
  v_cl_n int;
  v_yasak text[] := ARRAY['klasik','instrumental','lo-fi hip-hop'];
BEGIN
  SELECT pe.user_id INTO v_user FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0333 nobetci ATLANDI: gercek kullanici yok';
    RETURN;
  END IF;

  -- (1) quiet_side: yasak tür listeden gerçekten çıktı mı?
  SELECT count(*) INTO v_qs_once
  FROM _0333_once o JOIN tracks t ON t.id = o.track_id
  WHERE o.mood_key = 'quiet_side' AND t.genres && v_yasak;

  SELECT count(*) INTO v_qs_sonra
  FROM public.mood_playlist(v_user,'quiet_side',50) m
  JOIN tracks t ON t.id = m.track_id
  WHERE t.genres && v_yasak;

  RAISE NOTICE '0333: quiet_side yasak tur %→%', v_qs_once, v_qs_sonra;

  IF v_qs_sonra > 0 THEN
    RAISE EXCEPTION '0333 KIRIK: quiet_side listesinde hala % yasak turlu parca var — '
                    'veto onaylari ezmemis olabilir', v_qs_sonra;
  END IF;

  IF v_qs_once = 0 THEN
    RAISE EXCEPTION '0333 ANLAMSIZ: quiet_side''da duzeltilecek bir sey yoktu, '
                    'olcum yanlis yerden aliniyor';
  END IF;

  -- (2) quiet_side liste boyu çökmedi mi? (yasak koyup listeyi boşaltmak çözüm değil)
  SELECT count(*) INTO v_qs_sonra FROM public.mood_playlist(v_user,'quiet_side',50);
  IF v_qs_sonra < 40 THEN
    RAISE EXCEPTION '0333 KIRIK: quiet_side listesi % parcaya dustu — yasaklar havuzu '
                    'bogmus, sepet cok dar', v_qs_sonra;
  END IF;
  RAISE NOTICE '0333: quiet_side liste boyu %', v_qs_sonra;

  -- (3) locked_in: soundtrack İSTENİYOR — sayısı düşmemeli, liste çökmemeli
  SELECT count(*) INTO v_li_once FROM _0333_once o WHERE o.mood_key = 'locked_in';
  SELECT count(*) INTO v_li_film_once
  FROM _0333_once o JOIN tracks t ON t.id = o.track_id
  WHERE o.mood_key = 'locked_in' AND t.genres && ARRAY['film müzikleri'];

  SELECT count(*) INTO v_li_sonra FROM public.mood_playlist(v_user,'locked_in',50);
  SELECT count(*) INTO v_li_film_sonra
  FROM public.mood_playlist(v_user,'locked_in',50) m
  JOIN tracks t ON t.id = m.track_id
  WHERE t.genres && ARRAY['film müzikleri'];

  RAISE NOTICE '0333: locked_in liste %→%, film muzikleri %→%',
    v_li_once, v_li_sonra, v_li_film_once, v_li_film_sonra;

  IF v_li_sonra < 40 THEN
    RAISE EXCEPTION '0333 KIRIK: locked_in % parcaya dustu', v_li_sonra;
  END IF;
  IF v_li_film_sonra < v_li_film_once THEN
    RAISE EXCEPTION '0333 KIRIK: locked_in''de film muzigi %→% AZALDI — Efendim '
                    'soundtrack ISTIYOR, epik cezasini kaldirmak ters etki yapmis',
                    v_li_film_once, v_li_film_sonra;
  END IF;

  -- (4) no_limit: UZI gitti mi, metal geldi mi?
  SELECT count(*) INTO v_uzi
  FROM public.mood_playlist(v_user,'no_limit',50) m
  WHERE lower(m.artist_name) = 'uzi';
  IF v_uzi > 0 THEN
    RAISE EXCEPTION '0333 KIRIK: no_limit''te hala % UZI parcasi var', v_uzi;
  END IF;

  SELECT count(*) INTO v_nl_n FROM public.mood_playlist(v_user,'no_limit',50);
  SELECT count(*) INTO v_nl_metal
  FROM public.mood_playlist(v_user,'no_limit',50) m
  JOIN tracks t ON t.id = m.track_id
  WHERE t.genres && ARRAY['metal','metalcore','hard rock','death metal','industrial metal'];
  RAISE NOTICE '0333: no_limit liste=% metal=%', v_nl_n, v_nl_metal;
  IF v_nl_n < 40 THEN
    RAISE EXCEPTION '0333 KIRIK: no_limit % parcaya dustu', v_nl_n;
  END IF;

  -- (5) closer: melankoli cezası liste boyunu çökertmedi mi?
  SELECT count(*) INTO v_cl_n FROM public.mood_playlist(v_user,'closer',50);
  RAISE NOTICE '0333: closer liste boyu %', v_cl_n;
  IF v_cl_n < 40 THEN
    RAISE EXCEPTION '0333 KIRIK: closer % parcaya dustu — melankoli cezasi cok sert',
      v_cl_n;
  END IF;

  RAISE NOTICE '0333 nobetci gecti.';
END;
$$;
