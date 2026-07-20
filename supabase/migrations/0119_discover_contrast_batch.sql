-- ============================================================
-- 0119 — Zıt-Kutup Öneri Motoru (FAZ 2, plan 03)
--
-- Karar #7 (V1 = Yorum D): `genre_contrast := 1 - genre_cosine` ANA SKOR;
-- `behavior_similarity` çarpan DEĞİL, **eşik**. Yani: "türü bana zıt ama
-- dinleme davranışı bana benzeyen" insanı öner — farklı müzik, tanıdık ritim.
--
-- ⚠ build_match_batch'e DOKUNULMAZ. Bu ayrı bir sistem (öneri motoru,
--   /discover akışı); günlük eşleşme slotlarının parçası değil.
--
-- ── EŞİKLER CANLI ÖLÇÜMLE KALİBRE EDİLDİ (2026-07-20) ──
-- Plan açıkça "MIN_BEHAVIOR_THRESHOLD tahminle sabitlenmesin" diyordu.
-- 496 gerçek çift ölçüldü:
--
--   behavior_similarity: min 0.656 · p25 0.854 · MEDYAN 0.956 · max 0.995
--   genre_contrast:      min 0.010 · MEDYAN 0.813 · p90 1.000
--
-- ⚠ Kritik bulgu: davranış benzerliği medyanı 0.956 — neredeyse HERKES
--   birbirine benziyor. "0.5 makul bir eşiktir" gibi bir tahmin hiç kimseyi
--   elemezdi ve eşik sessizce ETKİSİZ olurdu (CLAUDE.md §1.5'in
--   `least(NULL,…)` vakasıyla aynı sınıf: sessizce işlevsiz koruma).
--
-- Eşik = 0.85 (p25 civarı) seçildi. Ölçülen etkisi:
--   ≥0.75 → 476/496 çift (çok gevşek, elemiyor)
--   ≥0.85 → 390/496 çift  ✅ alt çeyreği eler, havuzu korur
--   ≥0.95 → 270/496 çift (çok sıkı, küçük toplulukta havuzu kurutur)
--
-- Zıtlık için ALT SINIR KOYULMADI: skor zaten zıtlığa göre sıralıyor,
-- ayrıca eşik koymak küçük toplulukta (32 profil) havuzu gereksiz daraltır.
--
-- ── SOSYAL ÇEVRE ÖNCELİĞİ ──
-- Karar #7: sosyal çevre BİRİNCİL, zıt-kutup sosyal çevre yetersizse
-- devreye giren fallback. Canlı ölçüm: 32 profil / **4 takip ilişkisi**.
-- Sosyal graf bugün fiilen boş → pratikte hemen her kullanıcı için
-- zıt-kutup devreye girecek. Bu beklenen davranış, hata değil.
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
  -- Canlı dağılımla kalibre edildi (yukarı bkz.) — tahmin DEĞİL.
  c_min_behavior CONSTANT REAL := 0.85;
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
      -- Çift taraflı cinsiyet tercihi (§2.4) — build_match_batch ile aynı sözleşme
      AND (v_pref = '{}' OR sp.gender = ANY(v_pref))
      AND (sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref))
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_passes mp
                      WHERE mp.user_id = p_user_id AND mp.passed_id = sp.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.match_requests mr
                      WHERE (mr.sender_id = p_user_id AND mr.receiver_id = sp.user_id)
                         OR (mr.sender_id = sp.user_id AND mr.receiver_id = p_user_id))
      -- Günlük eşleşme slotlarıyla ÇAKIŞMASIN: aynı kişi iki yerde çıkmasın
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
      -- Sosyal çevre: takip ettiklerimin takip ettiği mi? (2. derece)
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
  WHERE s.behav >= c_min_behavior   -- eşik: davranış benzemiyorsa zıtlık anlamsız
  -- Sosyal çevre BİRİNCİL (Karar #7), zıtlık ikincil sıralama
  ORDER BY s.social DESC, s.contrast DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.build_discover_contrast_batch(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.build_discover_contrast_batch(uuid, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.build_discover_contrast_batch IS
  'Zıt-kutup öneri motoru (0119, plan 03 FAZ 2): türü zıt ama dinleme davranışı benzeyen adaylar. behavior_similarity eşiği 0.85 — 496 çiftlik canlı dağılımla kalibre edildi (medyan 0.956). Sosyal çevre (2. derece takip) birincil sıralama. build_match_batch''ten BAĞIMSIZ.';
