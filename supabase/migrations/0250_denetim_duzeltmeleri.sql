-- ============================================================
-- 0250_denetim_duzeltmeleri.sql
-- 2026-08-07 gece denetimi — bugünkü 4 commit'in gözden geçirilmesinde
-- bulunan İKİ gerçek hata.
--
-- ══ HATA 1 — 0248'de YANLIŞ SANATÇI ataması (veri hatası) ════════════════
--
-- ÖLÇÜLDÜ: test profillerinin 1.132 şerit satırının **97'sinde** `artist`
--   alanı `merge_key`in sanatçı parçasıyla UYUŞMUYOR.
--
--   | başlık                | atanan (yanlış)  | gerçek (merge_key) |
--   |-----------------------|------------------|--------------------|
--   | Paradise              | Chase Atlantic   | **sade**           |
--   | Alev Alev             | Vento            | **elyas & taha**   |
--   | Yanılmışım            | Reynmen          | **yung ouzo**      |
--
--   KÖK NEDEN (benim hatam): 0248'de `tracks`'e YALNIZ BAŞLIKLA bağlandım —
--     `WHERE lower(tr.title) = split_part(w.merge_key,'|',1) LIMIT 1`
--   `tracks` tablosunda `merge_key` sütunu yok, sanatçı ise `artists` DİZİSİ.
--   Aynı başlıklı farklı şarkılarda `LIMIT 1` rastgele birini seçti.
--   `baslik_uyusmayan = 0` olduğu için hata sessiz kaldı — başlık doğruydu,
--   sanatçı yanlıştı. Kullanıcının profilinde YANLIŞ SANATÇI görünüyordu.
--
--   ⚠ DERS: iki parçalı bir anahtarla eşleştirirken **iki parçayı da** doğrula.
--   Tek parça tutuyorsa "eşleşti" sanmak, sessiz veri bozulmasının klasik yolu.
--
--   DÜZELTME: `artist` alanını merge_key'den türet (tek doğruluk kaynağı).
--   `track_id`yi de aynı ölçütle yeniden bağla; iki parça birden tutmuyorsa
--   NULL bırak (yanlış kapak göstermektense kapaksız göster).
--
-- ══ HATA 2 — skor fonksiyonları `anon`'a açık kalmış (sertleştirme) ══════
--
-- ÖLÇÜLDÜ: `strip_overlap` · `rare_overlap_raw` · `_affinity_pct` üçü de
--   `anon` EXECUTE yetkisine sahip. Bu oturumda (0225b/0232/0233) yeniden
--   yazıldılar ve REVOKE satırı eklenmedi — `CREATE OR REPLACE` eski
--   REVOKE'u korur ama bu fonksiyonlar o kurulumdan önce de açıktı.
--
--   ⚠ VERİ SIZINTISI YOK — ölçtüm: üçü de `SECURITY DEFINER` DEĞİL, yani
--   RLS uygulanır ve anon zaten satır göremez. Ama bunlar eşleşme motorunun
--   kalbi; `revoke_anon_default_execute` (0108) deseniyle tutarlı olmalı.
--   Savunma derinliği: ileride biri DEFINER yaparsa açık hazır beklemesin.
-- ============================================================

-- ── HATA 1 düzeltmesi ──────────────────────────────────────────────────────
-- Sanatçıyı merge_key'den türet. Görünen adı düzgün yazmak için `tracks`'te
-- HEM başlık HEM sanatçı tutan satırı ara; yoksa merge_key'in ham hâlini kullan.
WITH duzeltme AS (
  SELECT s.id,
         COALESCE(
           (SELECT tr.artists[1] FROM public.tracks tr
             WHERE lower(tr.title) = split_part(s.merge_key, '|', 1)
               AND lower(tr.artists[1]) = split_part(s.merge_key, '|', 2)
             LIMIT 1),
           split_part(s.merge_key, '|', 2)
         ) AS dogru_artist,
         (SELECT tr.id FROM public.tracks tr
           WHERE lower(tr.title) = split_part(s.merge_key, '|', 1)
             AND lower(tr.artists[1]) = split_part(s.merge_key, '|', 2)
           LIMIT 1) AS dogru_track_id
  FROM public.user_top_strips s
  JOIN public.social_profiles sp ON sp.user_id = s.user_id
  WHERE public._is_test_profile(sp.user_id)
    AND lower(s.artist) IS DISTINCT FROM split_part(s.merge_key, '|', 2)
)
UPDATE public.user_top_strips s
SET artist   = d.dogru_artist,
    -- ⚠ Eşleşme bulunamadıysa NULL: yanlış kapak göstermektense kapaksız.
    track_id = d.dogru_track_id
FROM duzeltme d
WHERE s.id = d.id;

-- ── HATA 2 düzeltmesi ──────────────────────────────────────────────────────
-- ⚠ `FROM anon` YETMEZ — ölçtüm, nöbetçi yakaladı. ACL'e bakınca sebep net:
--     {=X/postgres, postgres=X/postgres, authenticated=X/postgres, ...}
--   Baştaki adsız girdi (`=X`) **PUBLIC** demektir. Yetki anon'a doğrudan
--   verilmemiş, PUBLIC üzerinden miras geliyor. Doğru hedef PUBLIC.
--   (Projede `revoke_public_default_execute_global` aynı mantıkta.)
-- Sonra `authenticated`'a açıkça geri verilir — motorun çağırması gerekiyor.
REVOKE EXECUTE ON FUNCTION public.strip_overlap(uuid, uuid, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.rare_overlap_raw(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public._affinity_pct(real, real, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.strip_overlap(uuid, uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rare_overlap_raw(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._affinity_pct(real, real, integer) TO authenticated, service_role;

-- ══ HATA 3 — "günün eşleşmeleri" UTC gününe bağlıydı ═════════════════════
--
-- ÖLÇÜLDÜ (2026-08-07 03:48 İstanbul): DB `CURRENT_DATE` = **2026-08-06**,
--   `(now() AT TIME ZONE 'Europe/Istanbul')::date` = **2026-08-07**.
--   Sunucu UTC; Türkiye UTC+3. Yani her gece 00:00-03:00 arasında kullanıcı
--   "günün eşleşmeleri"nde DÜNKÜ listeyi görüyor, D4 soğuması da o pencerede
--   yanlış hesaplanıyor (dün gösterileni "bugün" sanıyor).
--
-- ⚠ Bu bugünkü commit'lerin getirdiği bir hata DEĞİL — `build_match_batch`
--   başından beri `CURRENT_DATE` varsayılanı kullanıyordu. Denetimde gün
--   dönümüne denk geldiği için görünür oldu.
--
-- ⚠ PROJE KURALI ZATEN VAR: 15 fonksiyon `Europe/Istanbul` kullanıyor
--   (`recap_hourly_pattern`, `build_user_taste_pkg`, `user_listening_stats`…).
--   Eşleşme motoru bu kuraldan kaçmış. Varsayılanı hizalıyorum.
--
-- Yalnız VARSAYILAN değişiyor: açık `p_date` geçen çağrılar (cron, testler)
-- aynen çalışır. Davranış değişikliği yok, gün sınırı doğru yere kayıyor.
CREATE OR REPLACE FUNCTION public.rosso_bugun()
RETURNS date LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
  SELECT (now() AT TIME ZONE 'Europe/Istanbul')::date;
$$;

COMMENT ON FUNCTION public.rosso_bugun() IS
  'Rosso icin "bugun" = Istanbul gunu. Sunucu UTC oldugu icin CURRENT_DATE '
  'gece 00:00-03:00 arasinda DUNU gosterir. Proje geneli Europe/Istanbul '
  'kullaniyor (15 fonksiyon); eslesme motoru da ayni olcuye baglandi.';

REVOKE EXECUTE ON FUNCTION public.rosso_bugun() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rosso_bugun() TO authenticated, service_role;

-- ⚠ BEŞ YERİN HEPSİ birden hizalanmalı. Yarısını çevirmek daha kötü olurdu:
--   `build_match_batch` İstanbul gününe yazarken `get_match_slots` UTC gününü
--   okusaydı, gece penceresinde slot ÜRETİLİR ama GÖRÜNMEZDİ.
--   Etkilenenler (ölçüldü): build_match_batch (varsayılan) · get_match_slots ·
--   get_suggestions · build_discover_contrast_batch · get_discover_contrast.
--
-- ⚠ SARMALAYICI YAZMADIM. İlk denemem `build_match_batch`i yeniden adlandırıp
--   üstüne yeni varsayılanlı bir sarmalayıcı koymaktı; SECURITY DEFINER
--   zinciri uzuyor, `GET DIAGNOSTICS ROW_COUNT` semantiği belirsizleşiyor ve
--   geri alması zorlaşıyordu. Bunun yerine her fonksiyonun GÖVDESİNDEKİ
--   `CURRENT_DATE` metnini `public.rosso_bugun()` ile değiştiriyorum —
--   imza, yetki ve mantık aynı kalır, yalnız gün ölçüsü doğrulanır.
-- ⚠⚠ TUZAK — İLK DENEMEM YARIM İŞ YAPTI, ÖLÇÜMLE YAKALANDI:
--   Süzgeci `p.prosrc LIKE '%CURRENT_DATE%'` yazmıştım. `prosrc` yalnız
--   GÖVDEYİ içerir; `build_match_batch`in `CURRENT_DATE`i ise **İMZADAKİ
--   VARSAYILAN** (`p_date date DEFAULT CURRENT_DATE`). Döngü onu hiç görmedi,
--   nöbetçi de aynı yanlış ölçüyü kullandığı için "temiz" dedi.
--
--   Sonuç EN KÖTÜ HÂLDİ: 4 okuma fonksiyonu İstanbul gününe geçti,
--   `build_match_batch` UTC gününe yazmaya devam etti → slot ÜRETİLİYOR ama
--   GÖRÜNMÜYOR. "Yarısını çevirmek daha kötü olur" dediğim şeyi kendim yaptım.
--   `build_match_batch(...)` "1 üretildi" döndü ama 7 Ağustos satırı yoktu;
--   tutarsızlık böyle görünür oldu.
--
--   DERS: fonksiyon metnini tararken `prosrc` (gövde) ile
--   `pg_get_functiondef` (imza + gövde) AYNI ŞEY DEĞİLDİR. Varsayılan
--   değerler, dönüş tipi ve SET yan tümceleri yalnız ikincisinde görünür.
DO $migrate$
DECLARE
  r RECORD;
  v_yeni TEXT;
  v_sayac INT := 0;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, pg_get_functiondef(p.oid) AS def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('build_match_batch','get_match_slots','get_suggestions',
                        'build_discover_contrast_batch','get_discover_contrast')
      -- ⚠ TAM TANIMA bak (imza dahil), gövdeye değil.
      AND pg_get_functiondef(p.oid) LIKE '%CURRENT_DATE%'
  LOOP
    -- Yalnız tam kelime `CURRENT_DATE` -> rosso_bugun(). `CURRENT_DATE - 7`
    -- gibi aritmetik ifadeler de doğru çalışır (fonksiyon date döner).
    v_yeni := regexp_replace(r.def, '\mCURRENT_DATE\M', 'public.rosso_bugun()', 'g');
    IF v_yeni <> r.def THEN
      EXECUTE v_yeni;
      v_sayac := v_sayac + 1;
    END IF;
  END LOOP;
  RAISE NOTICE 'Istanbul gunune baglanan fonksiyon: %', v_sayac;
END;
$migrate$;

-- ── DOĞRULAMA NÖBETÇİSİ ────────────────────────────────────────────────────
DO $$
DECLARE
  v_uyusmayan INT;
  v_anon INT;
  v_auth INT;
  v_organik_serit INT;
  v_utc_kalan INT;
BEGIN
  SELECT count(*) INTO v_uyusmayan
  FROM public.user_top_strips s
  JOIN public.social_profiles sp ON sp.user_id = s.user_id
  WHERE public._is_test_profile(sp.user_id)
    AND lower(s.artist) IS DISTINCT FROM split_part(s.merge_key, '|', 2);

  SELECT count(*) INTO v_anon
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN ('strip_overlap','rare_overlap_raw','_affinity_pct')
    AND has_function_privilege('anon', p.oid, 'EXECUTE');

  -- 🔴 KIRMIZI ÇİZGİ: organik kullanıcıların şeritleri bozulmamalı.
  SELECT count(*) INTO v_organik_serit
  FROM public.user_top_strips s
  JOIN public.social_profiles sp ON sp.user_id = s.user_id
  WHERE sp.username IN ('ugur','Ferzan','yanki');

  IF v_uyusmayan > 0 THEN
    RAISE EXCEPTION 'HATA 1 duzelmedi: % serit hala uyusmuyor', v_uyusmayan;
  END IF;
  IF v_anon > 0 THEN
    RAISE EXCEPTION 'HATA 2 duzelmedi: % fonksiyon hala anona acik', v_anon;
  END IF;
  IF v_organik_serit < 100 THEN
    RAISE EXCEPTION 'KIRMIZI: organik seritler kayboldu (% satir)', v_organik_serit;
  END IF;

  -- HATA 3: beş fonksiyonda da CURRENT_DATE kalmamalı.
  -- ⚠ `pg_get_functiondef` (imza DAHİL) — `prosrc` kullansaydım imzadaki
  --   varsayılanı kaçırırdım; ilk denemede tam bu yüzden yarım iş oldu.
  SELECT count(*) INTO v_utc_kalan
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN ('build_match_batch','get_match_slots','get_suggestions',
                      'build_discover_contrast_batch','get_discover_contrast')
    AND pg_get_functiondef(p.oid) LIKE '%CURRENT_DATE%';
  IF v_utc_kalan > 0 THEN
    RAISE EXCEPTION 'HATA 3 duzelmedi: % fonksiyonda hala CURRENT_DATE var', v_utc_kalan;
  END IF;

  -- rosso_bugun() gercekten Istanbul gunu mu?
  IF public.rosso_bugun() <> (now() AT TIME ZONE 'Europe/Istanbul')::date THEN
    RAISE EXCEPTION 'HATA 3: rosso_bugun() Istanbul gunu vermiyor';
  END IF;

  RAISE NOTICE 'Denetim duzeltmeleri OK (organik serit: % · rosso_bugun: %)',
    v_organik_serit, public.rosso_bugun();
END $$;
