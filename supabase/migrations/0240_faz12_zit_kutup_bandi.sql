-- ============================================================
-- 0240_faz12_zit_kutup_bandi.sql
-- Plan 10 FAZ 12 — zıt kutup bandı + seyreklik koruması + hijyen (O4 + D6).
--
-- ══ O4: motor kendi tasarım gerekçesiyle ÇELİŞİYORDU ═══════════════════════
--
--   Sıralama `contrast DESC`, maksimum 1,0 = HİÇ ORTAK TÜR YOK.
--   Yani motor mümkün olan EN ALAKASIZ kişiyi tepeye koyuyordu. Oysa C2'nin
--   kendi gerekçesi: "farklı şeyler dinliyoruz ama AYNI ŞEKİLDE dinliyoruz"
--   — yani ortak zeminin KORUNMASI.
--
--   ⚠ SEYREKLİK YANLILIĞI (ölçüldü 2026-08-06):
--       aday            kontrast   davranış   TÜR SAYISI
--       defne_yildiz     0,935      0,915        4      ← zirvede, en az türlü
--       nisa_erol        0,794      0,895       15
--       selin_arslan     0,418      0,970        7
--     Az veri → herkesle düşük kosinüs → yüksek kontrast. Keşfet yüzeyi
--     sistematik olarak VERİ YOKSUNU profilleri öne çıkarıyordu.
--
-- ✅ ÇÖZÜM (üç parça, hepsi ölçümle kalibre):
--   1. Kontrast BANT olur: [0,45 , 0,80]. "Farklı ama tamamen yabancı değil."
--      Ölçüldü: 561 çiftin 104'ü bant içi (276 çok uzak, 148 çok yakın).
--   2. Bant içinde `behavior_similarity DESC` sıralanır — kontrast bir FİLTRE,
--      benzerlik bir SIRALAMA ölçütü.
--   3. Minimum tür kapsaması: >= 5 tür. Ölçüldü: tür sayısı p25=7, medyan=9,
--      yalnız 3 kullanıcı 5 altında.
--
-- ⚠ BU BANT KÜÇÜK TABANDA HAVUZU BOŞALTTI (34'ten 9 kullanıcı) → 0241/0242'de
--   kademeli gevşetme eklendi.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_discover_contrast_batch(p_user_id uuid, p_limit integer DEFAULT 10)
RETURNS TABLE(candidate_id uuid, genre_contrast real, behavior_sim real, from_social boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  v_gender TEXT;
  v_pref   TEXT[];
  -- Bant: "farklı ama tamamen yabancı değil" (ölçüldü 2026-08-06)
  c_contrast_min CONSTANT REAL := 0.45;
  c_contrast_max CONSTANT REAL := 0.80;
  -- Seyreklik koruması: az türlü profil yapay yüksek kontrast üretiyor
  c_min_genres   CONSTANT INT  := 5;
  -- Davranış kapısı: FAZ 11 sonrası s_behav medyanı 0,693 (eskiden 0,945)
  c_min_behavior CONSTANT REAL := 0.70;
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
      (SELECT count(*) FROM jsonb_each_text(gb.vector))       AS tur_sayisi,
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
    AND s.contrast BETWEEN c_contrast_min AND c_contrast_max   -- BANT (eski: sıralama)
    AND s.tur_sayisi >= c_min_genres                            -- seyreklik koruması
  -- ⚠ SIRALAMA DEĞİŞTİ: kontrast bir FİLTRE, benzerlik SIRALAMA ölçütü.
  ORDER BY s.social DESC, s.behav DESC, s.contrast DESC
  LIMIT GREATEST(p_limit, 1);
END;
$function$;

COMMENT ON FUNCTION public.build_discover_contrast_batch(uuid, integer) IS
  'Plan 10 FAZ 12: kontrast BANT [0,45-0,80] + min 5 tur + behavior_sim DESC '
  'siralama. Eski hali contrast DESC siraliyordu -> en alakasiz kisiyi tepeye '
  'koyuyor, 4 turlu profili zirveye cikariyordu (olculdu 2026-08-06).';

-- ── D6: search_path hijyeni — pg_catalog öneki ────────────────────────────
ALTER FUNCTION public.build_discover_contrast_batch(uuid, integer) SET search_path = pg_catalog, public;
ALTER FUNCTION public.persist_discover_contrast(uuid, date, integer)  SET search_path = pg_catalog, public;
ALTER FUNCTION public.get_discover_contrast(uuid, integer)            SET search_path = pg_catalog, public;
ALTER FUNCTION public.build_match_batch(uuid, date)                   SET search_path = pg_catalog, public;
ALTER FUNCTION public.get_match_slots(uuid)                           SET search_path = pg_catalog, public;
ALTER FUNCTION public.get_suggestions(uuid, integer)                  SET search_path = pg_catalog, public;
ALTER FUNCTION public.pair_match_score(uuid, uuid)                    SET search_path = pg_catalog, public;
ALTER FUNCTION public.strip_overlap(uuid, uuid, boolean)              SET search_path = pg_catalog, public;
ALTER FUNCTION public.rare_overlap_raw(uuid, uuid)                    SET search_path = pg_catalog, public;
ALTER FUNCTION public.behavior_similarity(uuid, uuid)                 SET search_path = pg_catalog, public;
ALTER FUNCTION public._affinity_pct(real, real, integer)              SET search_path = pg_catalog, public;

-- ── D6: cron sessiz başarısızlığı görünsün ────────────────────────────────
-- ⚠ discover_contrast_slots boş kalırsa sistem 56× yavaş fallback'e düşer ve
--   KİMSE GÖRMEZ. Bu görünüm operasyonel izleme için (ürün kararı "pakete
--   bayatlık göstergesi eklenmeyecek" KULLANICI ARAYÜZÜ içindi).
CREATE OR REPLACE VIEW public.discover_contrast_saglik AS
SELECT
  max(batch_date)                                        AS son_batch,
  (CURRENT_DATE - max(batch_date))                       AS gun_bayat,
  count(DISTINCT user_id)                                AS kapsanan_kullanici,
  (SELECT count(*) FROM public.social_profiles WHERE deleted_at IS NULL) AS toplam_kullanici,
  count(*)                                               AS toplam_slot
FROM public.discover_contrast_slots;

COMMENT ON VIEW public.discover_contrast_saglik IS
  'Plan 10 FAZ 12/D6: zit kutup cron bayatlik gostergesi. gun_bayat > 1 ise '
  'cron sessizce olmus demektir — sistem fallback''e dusmus, kimse gormemis.';

REVOKE ALL ON public.discover_contrast_saglik FROM anon;
GRANT SELECT ON public.discover_contrast_saglik TO authenticated;
