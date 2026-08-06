-- ============================================================
-- 0222_test_profilleri_cinsiyet_tercih.sql
-- Plan 10 FAZ 1 — test profillerinin cinsiyet + tercih düzeltmesi.
--
-- Efendim kararı (2026-08-06): "non-binary olmasın, sadece kadın ve erkek.
-- Her kadının tercihi erkek, her erkeğin tercihi de kadın olmalı."
--
-- ⚠ ÖLÇÜLEN KIRIK (canlı, 2026-08-06): Uğur'un aday havuzu 33 → 1'e düşüyordu:
--     33 profil → 27 (6'sı non-binary + is_discoverable=false)
--            → 12 (15'i erkek, Uğur'un tercihi female)
--            →  6 (6 kadının gender_pref'i ['female'] — erkeği İSTEMİYORLAR)
--            →  1 (pas + mevcut istekler)
--   Kalan tek adayla da now=0, ever=0 çıkıyordu → 0 slot.
--   Yani Efendim `/discover`'ı açtığında ekran BOŞTU.
--
-- ⚠ ŞEMA KISITINA DOKUNULMUYOR: `social_profiles_gender_canonical` hâlâ
--   'non-binary' ve 'unspecified' değerlerine izin verir. Efendim'in kararı
--   TEST VERİSİ hakkındaydı; kısıtı daraltmak geri alınamaz bir ürün kararı
--   olur ve ileride gerçek bir kullanıcının kaydını kırabilir.
--
-- ⚠ ORGANİK KULLANICILAR KORUNUR: ugur / Ferzan / yanki bu migration'da
--   HİÇ değişmez — kendi tercihlerini kendileri kurdu.
-- ============================================================

-- ── Test profillerini tanımla ────────────────────────────────────────────────
-- Organik kullanıcı = gerçek Spotify verisi olan (play_events > 1000).
-- Test profilleri ~200-240 sentetik play_events taşıyor; eşik ikisini net ayırır.
-- `username` listesi YAZMIYORUZ: yeni test profili eklenirse de doğru davransın.
CREATE OR REPLACE FUNCTION public._is_test_profile(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT COALESCE(
    (SELECT count(*) FROM public.play_events pe WHERE pe.user_id = p_user_id) < 1000,
    true
  );
$$;

COMMENT ON FUNCTION public._is_test_profile(uuid) IS
  'Plan 10: test profili mi? Organik kullanıcının 77K-125K play_events''i var, '
  'test profillerinin ~230''u. Eşik 1000 — arada güvenli boşluk var.';

-- ── 1) non-binary → male / female (isimlere göre) ───────────────────────────
-- Aylin kadın; Eren/Koray/Onur/Serkan/Yasin erkek isimleri.
UPDATE public.social_profiles
SET gender = 'female'
WHERE gender = 'non-binary'
  AND username = 'aylin_demir'
  AND public._is_test_profile(user_id);

UPDATE public.social_profiles
SET gender = 'male'
WHERE gender = 'non-binary'
  AND username IN ('eren_kilic', 'koray_unal', 'onur_celik', 'serkan_ipek', 'yasin_aktas')
  AND public._is_test_profile(user_id);

-- ── 2) Karşılıklı tercih: erkek→kadın, kadın→erkek ──────────────────────────
-- Efendim'in kararı. Boş dizi (`'{}'`) "herkes" demek ve motorda serbest geçiş
-- sağlıyordu; artık her profilin NET bir tercihi var.
UPDATE public.social_profiles
SET gender_pref = ARRAY['female']::text[]
WHERE gender = 'male'
  AND public._is_test_profile(user_id)
  AND gender_pref IS DISTINCT FROM ARRAY['female']::text[];

UPDATE public.social_profiles
SET gender_pref = ARRAY['male']::text[]
WHERE gender = 'female'
  AND public._is_test_profile(user_id)
  AND gender_pref IS DISTINCT FROM ARRAY['male']::text[];

-- ── 3) Hepsi keşfedilebilir ─────────────────────────────────────────────────
-- 6 profil `is_discoverable=false` idi — Efendim onları hiç göremiyordu.
UPDATE public.social_profiles
SET is_discoverable = true
WHERE NOT is_discoverable
  AND deleted_at IS NULL
  AND public._is_test_profile(user_id);

-- ── 4) Test profillerinin filtreleri silinir ────────────────────────────────
-- Efendim kararı: "Test kullanıcıları filtreleme yapmamalı ki ben görebileyim,
-- ama benim filtreleme yaptığımda görebildiğim seçenekler değişebilmeli."
-- Yani filtre TEK YÖNLÜ test edilir: Efendim'in filtresi çalışır, karşı taraf
-- kendi havuzunu daraltıp Efendim'i elemez.
DELETE FROM public.user_match_filters
WHERE public._is_test_profile(user_id);

-- ── Doğrulama nöbetçisi ─────────────────────────────────────────────────────
-- §1.5: "başarılı döndü" kanıt değildir. Beklenen son durumu BURADA sınıyoruz;
-- tutmuyorsa migration patlar ve yanlış veri canlıya yerleşmez.
DO $$
DECLARE
  v_nonbinary INT;
  v_gizli     INT;
  v_yanlis    INT;
  v_organik   INT;
BEGIN
  SELECT count(*) INTO v_nonbinary
  FROM public.social_profiles
  WHERE gender NOT IN ('male', 'female') AND public._is_test_profile(user_id);

  SELECT count(*) INTO v_gizli
  FROM public.social_profiles
  WHERE NOT is_discoverable AND deleted_at IS NULL AND public._is_test_profile(user_id);

  SELECT count(*) INTO v_yanlis
  FROM public.social_profiles
  WHERE public._is_test_profile(user_id)
    AND ((gender = 'male'   AND gender_pref IS DISTINCT FROM ARRAY['female']::text[])
      OR (gender = 'female' AND gender_pref IS DISTINCT FROM ARRAY['male']::text[]));

  -- Organik kullanıcılar dokunulmamış olmalı (ugur: male + ['female']).
  SELECT count(*) INTO v_organik
  FROM public.social_profiles
  WHERE username IN ('ugur', 'Ferzan', 'yanki')
    AND gender = 'male' AND gender_pref = ARRAY['female']::text[];

  IF v_nonbinary > 0 THEN
    RAISE EXCEPTION 'FAZ1: % test profili hâlâ male/female disinda', v_nonbinary;
  END IF;
  IF v_gizli > 0 THEN
    RAISE EXCEPTION 'FAZ1: % test profili hâlâ kesfedilebilir degil', v_gizli;
  END IF;
  IF v_yanlis > 0 THEN
    RAISE EXCEPTION 'FAZ1: % test profilinin tercihi karsilikli degil', v_yanlis;
  END IF;
  IF v_organik <> 3 THEN
    RAISE EXCEPTION 'FAZ1: organik kullanici sayisi 3 degil (%) — veri bozulmus olabilir', v_organik;
  END IF;

  RAISE NOTICE 'FAZ1 OK: non-binary=0, gizli=0, tercih tutarli, organik 3/3 korundu';
END $$;

REVOKE EXECUTE ON FUNCTION public._is_test_profile(uuid) FROM anon;
