-- ============================================================
-- 0120 — Zıt-kutup eşiği YENİDEN kalibre (2026-07-20)
--
-- 0119'da eşiği 0.85 koydum ve "canlı ölçümle kalibre edildi" diye yazdım.
-- Ölçüm YANLIŞ KÜMEDEN alınmıştı: dağılımı TÜM çiftler üzerinden çıkardım
-- (496 çift, medyan 0.956), oysa gerçek aday havuzu cinsiyet tercihi
-- filtresinden SONRA oluşuyor.
--
-- Canlı sınama bunu ortaya çıkardı: Efendim'in havuzundaki 6 adayın tamamı
-- 0.718–0.763 aralığında → RPC BOŞ döndü.
--
-- ⚠ CLAUDE.md §1.5'in ince hali: ölçtüm ama YANLIŞ ŞEYİ ölçtüm. "Ölçüme
--   güven" yetmiyor; ölçtüğün kümenin, kodun gerçekte göreceği küme
--   olduğunu da doğrulaman gerekiyor. Yanlış kümeden alınan ölçüm
--   tahminden TEHLİKELİ, çünkü kendine güven veriyor.
--
-- GERÇEK havuz dağılımı (264 aday çifti, cinsiyet filtresi sonrası):
--   min 0.718 · p10 0.830 · p25 0.863 · medyan 0.963 · max 0.995
--
-- Eşik seçimi — "kaç kullanıcı BOŞ EKRAN görür" ölçütüyle (32 kullanıcı):
--   0.85 → 2 kullanıcı boşta (Efendim dahil)  ✗
--   0.80 → 1 kullanıcı boşta                   ✗
--   0.75 → 0 kullanıcı boşta                   ✅ seçildi
--   0.70 → 0 kullanıcı boşta (gereksiz gevşek)
--
-- 0.75, gözlenen minimumun (0.718) hemen üstünde: davranışı gerçekten
-- alakasız olanı eler, kimseyi boş ekranda bırakmaz.
--
-- ⚠ Bu eşik 32 KULLANICILIK topluluğa kalibredir. Topluluk büyüyünce
--   yeniden ölçülmeli — dogma değil.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_discover_contrast_batch(
  p_user_id UUID,
  p_limit   INTEGER DEFAULT 10
)
RETURNS TABLE (
  candidate_id     UUID,
  genre_contrast   REAL,
  behavior_sim     REAL,
  from_social      BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
STABLE
AS $$
DECLARE
  v_gender TEXT;
  v_pref   TEXT[];
  -- GERÇEK aday havuzu dağılımıyla kalibre (yukarı bkz.).
  c_min_behavior CONSTANT REAL := 0.75;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN; END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT sp.user_id AS cand
    FROM public.social_profiles sp
    WHERE sp.user_id <> p_user_id
      AND sp.is_discoverable
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp
                      WHERE mp.user_id = p_user_id AND mp.passed_id = sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id = p_user_id AND mr.receiver_id = sp.user_id)
                         OR (mr.sender_id = sp.user_id AND mr.receiver_id = p_user_id))
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id = p_user_id AND ms.candidate_id = sp.user_id
                        AND ms.batch_date = CURRENT_DATE)
      AND EXISTS (SELECT 1 FROM public.user_genre_vectors gv WHERE gv.user_id = sp.user_id)
  ),
  scored AS (
    SELECT
      c.cand,
      (1 - public.genre_cosine(ga.vector, gb.vector))::real AS contrast,
      public.behavior_similarity(p_user_id, c.cand)          AS behav,
      EXISTS (
        SELECT 1 FROM public.follows f1
        JOIN public.follows f2 ON f2.follower_id = f1.followee_id
        WHERE f1.follower_id = p_user_id AND f2.followee_id = c.cand
      ) AS social
    FROM candidates c
    JOIN public.user_genre_vectors ga ON ga.user_id = p_user_id
    JOIN public.user_genre_vectors gb ON gb.user_id = c.cand
  )
  SELECT s.cand, s.contrast, s.behav, s.social
  FROM scored s
  WHERE s.behav >= c_min_behavior
  ORDER BY s.social DESC, s.contrast DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

COMMENT ON FUNCTION public.build_discover_contrast_batch IS
  'Zıt-kutup öneri motoru (0119/0120, plan 03 FAZ 2): türü zıt ama dinleme davranışı benzeyen adaylar. behavior_similarity eşiği 0.75 — GERÇEK aday havuzu (cinsiyet filtresi sonrası 264 çift) üzerinden kalibre; bu eşikte 32 kullanıcının hiçbiri boş ekran görmüyor. Topluluk büyüyünce yeniden ölçülmeli. build_match_batch''ten BAĞIMSIZ.';
