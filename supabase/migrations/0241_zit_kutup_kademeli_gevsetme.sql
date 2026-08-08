-- ============================================================
-- 0241_zit_kutup_kademeli_gevsetme.sql
-- Plan 10 FAZ 12 (D2) — zıt kutupta kademeli gevşetme.
--
-- ⚠ ÖLÇÜLDÜ (0240 sonrası): bant + tür filtresi kapsamı düşürdü —
--   34 kullanıcıdan 9'u, toplam 10 slot.
--   Eleme zinciri (Uğur örneği): 13 aday → 8 (eşleşme slotunda değil)
--   → 8 (davranış) → 4 (BANT) → 3 (tür).
--
--   Bant doğru bir ürün kararı ama KÜÇÜK TABANDA havuzu boşaltıyor. Rapor
--   bunu D2'de zaten söylemiş: "havuz < N ise kademeli gevşet ve KULLANICIYA
--   gevşetildiğini söyle."
--
-- ✅ ÇÖZÜM: üç kademe. Önce ideal bant, yetmezse genişle, yine yetmezse
--   yalnız davranış kapısı kalsın. relax_level DÖNÜLÜR ki UI "aramayı
--   genişlettik" diyebilsin.
--
-- ⚠ İlke: boş ekran gevşetilmiş ekrandan KÖTÜDÜR — ama gevşetme SESSİZ olmamalı.
--
-- ⚠ BU DOSYA TEMP TABLE KULLANIYOR VE ÇALIŞMAZ:
--   "CREATE TABLE is not allowed in a non-volatile function" — STABLE fonksiyon
--   temp tablo yaratamaz. 0242 bunu CTE'ye çevirdi. Tarih kaybolmasın diye
--   duruyor; gerçek çalışan hâl 0242'dedir.
-- ============================================================

DROP FUNCTION IF EXISTS public.get_discover_contrast(uuid, integer);
DROP FUNCTION IF EXISTS public.persist_discover_contrast(uuid, date, integer);
DROP FUNCTION IF EXISTS public.build_discover_contrast_batch(uuid, integer);

CREATE FUNCTION public.build_discover_contrast_batch(p_user_id uuid, p_limit integer DEFAULT 10)
RETURNS TABLE(candidate_id uuid, genre_contrast real, behavior_sim real,
              from_social boolean, relax_level smallint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  v_gender TEXT;
  v_pref   TEXT[];
  v_bulunan INT;
  c_min_behavior CONSTANT REAL := 0.70;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT gender, gender_pref INTO v_gender, v_pref
  FROM public.social_profiles WHERE user_id = p_user_id;
  IF v_gender IS NULL THEN RETURN; END IF;

  -- ⚠ ÇALIŞMAZ: STABLE fonksiyonda CREATE TABLE yasak (bkz. 0242).
  CREATE TEMP TABLE IF NOT EXISTS _zk_aday (
    cand uuid, contrast real, behav real, tur int, social boolean
  ) ON COMMIT DROP;
  DELETE FROM _zk_aday;

  INSERT INTO _zk_aday
  SELECT c.cand,
    (1 - public.genre_cosine(ga.vector, gb.vector))::real,
    public.behavior_similarity(p_user_id, c.cand),
    (SELECT count(*) FROM jsonb_each_text(gb.vector))::int,
    EXISTS (SELECT 1 FROM public.follows f1
            JOIN public.follows f2 ON f2.follower_id = f1.followee_id
            WHERE f1.follower_id = p_user_id AND f2.followee_id = c.cand)
  FROM (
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
  ) c
  JOIN public.user_genre_vectors ga ON ga.user_id = p_user_id
  JOIN public.user_genre_vectors gb ON gb.user_id = c.cand;

  -- KADEME 0 — ideal: bant [0,45-0,80] + min 5 tür + davranış kapısı
  SELECT count(*) INTO v_bulunan FROM _zk_aday
  WHERE behav >= c_min_behavior AND contrast BETWEEN 0.45 AND 0.80 AND tur >= 5;

  IF v_bulunan >= 3 THEN
    RETURN QUERY
    SELECT z.cand, z.contrast, z.behav, z.social, 0::smallint FROM _zk_aday z
    WHERE z.behav >= c_min_behavior AND z.contrast BETWEEN 0.45 AND 0.80 AND z.tur >= 5
    ORDER BY z.social DESC, z.behav DESC, z.contrast DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- KADEME 1 — bant genişler [0,30-0,90], tür eşiği 3
  SELECT count(*) INTO v_bulunan FROM _zk_aday
  WHERE behav >= c_min_behavior AND contrast BETWEEN 0.30 AND 0.90 AND tur >= 3;

  IF v_bulunan >= 3 THEN
    RETURN QUERY
    SELECT z.cand, z.contrast, z.behav, z.social, 1::smallint FROM _zk_aday z
    WHERE z.behav >= c_min_behavior AND z.contrast BETWEEN 0.30 AND 0.90 AND z.tur >= 3
    ORDER BY z.social DESC, z.behav DESC, z.contrast DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- KADEME 2 — yalnız davranış kapısı
  RETURN QUERY
  SELECT z.cand, z.contrast, z.behav, z.social, 2::smallint FROM _zk_aday z
  WHERE z.behav >= c_min_behavior
  ORDER BY z.social DESC, z.behav DESC, z.contrast DESC
  LIMIT GREATEST(p_limit, 1);
END;
$function$;

ALTER TABLE public.discover_contrast_slots
  ADD COLUMN IF NOT EXISTS relax_level SMALLINT NOT NULL DEFAULT 0;

CREATE FUNCTION public.persist_discover_contrast(
  p_user_id UUID, p_date DATE DEFAULT CURRENT_DATE, p_limit INTEGER DEFAULT 10)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_inserted INTEGER := 0;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  DELETE FROM public.discover_contrast_slots
  WHERE user_id = p_user_id AND batch_date = p_date;

  INSERT INTO public.discover_contrast_slots
    (user_id, candidate_id, batch_date, genre_contrast, behavior_sim, from_social, position, relax_level)
  SELECT p_user_id, b.candidate_id, p_date, b.genre_contrast, b.behavior_sim, b.from_social,
         (row_number() OVER ())::smallint, b.relax_level
  FROM public.build_discover_contrast_batch(p_user_id, p_limit) b
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

CREATE FUNCTION public.get_discover_contrast(
  p_user_id UUID DEFAULT auth.uid(), p_limit INTEGER DEFAULT 10)
RETURNS TABLE(candidate_id UUID, genre_contrast REAL, behavior_sim REAL,
              from_social BOOLEAN, relax_level SMALLINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_var INTEGER;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT count(*) INTO v_var FROM public.discover_contrast_slots s
  WHERE s.user_id = p_user_id AND s.batch_date = CURRENT_DATE;

  IF v_var > 0 THEN
    RETURN QUERY
    SELECT s.candidate_id, s.genre_contrast, s.behavior_sim, s.from_social, s.relax_level
    FROM public.discover_contrast_slots s
    WHERE s.user_id = p_user_id AND s.batch_date = CURRENT_DATE
      AND NOT public.are_blocked(p_user_id, s.candidate_id)
    ORDER BY s.position
    LIMIT GREATEST(p_limit, 1);
  ELSE
    RETURN QUERY
    SELECT b.candidate_id, b.genre_contrast, b.behavior_sim, b.from_social, b.relax_level
    FROM public.build_discover_contrast_batch(p_user_id, p_limit) b;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.persist_discover_contrast(uuid, date, integer) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_discover_contrast(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.build_discover_contrast_batch(uuid, integer) FROM anon;
