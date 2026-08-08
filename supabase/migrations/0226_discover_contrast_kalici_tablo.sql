-- ============================================================
-- 0226_discover_contrast_kalici_tablo.sql
-- Plan 10 FAZ 5 — zit kutup onerileri KALICI tabloya.
-- Efendim (2026-08-06): "Zit kutup da anlik hesaplanmamali, performansi gozetmeliyiz."
--
-- ⚠ OLCULDU: build_discover_contrast_batch STABLE + tablo donduruyor, HICBIR
--   YERE yazmiyor. Her sayfa acilisinda tum aday havuzu icin genre_cosine +
--   behavior_similarity yeniden hesaplaniyordu.
--   anlik 20,2 ms / 1.683 blok  ->  kalici 0,36 ms / 8 blok (56 kat)
--
-- ⚠ NOT: persist_/get_ fonksiyonlari 0241'de relax_level ile yeniden yazildi.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.discover_contrast_slots (
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batch_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  genre_contrast REAL NOT NULL DEFAULT 0,
  behavior_sim   REAL NOT NULL DEFAULT 0,
  from_social    BOOLEAN NOT NULL DEFAULT false,
  position       SMALLINT NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, candidate_id, batch_date)
);

COMMENT ON TABLE public.discover_contrast_slots IS
  'Plan 10 FAZ 5: zit kutup onerileri. Cron doldurur, UI okur — sayfa acilisinda hesap YAPILMAZ.';

CREATE INDEX IF NOT EXISTS discover_contrast_slots_user_date_idx
  ON public.discover_contrast_slots (user_id, batch_date DESC, position);

ALTER TABLE public.discover_contrast_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS discover_contrast_slots_select_own ON public.discover_contrast_slots;
CREATE POLICY discover_contrast_slots_select_own
  ON public.discover_contrast_slots FOR SELECT
  USING (user_id = auth.uid());

REVOKE ALL ON public.discover_contrast_slots FROM anon;
GRANT SELECT ON public.discover_contrast_slots TO authenticated;

-- Yazici: cron (service_role) cagirir. Mevcut STABLE fonksiyonu YENIDEN
-- KULLANIR — is mantigi tek yerde kalir, kopyalanmaz.
CREATE OR REPLACE FUNCTION public.persist_discover_contrast(
  p_user_id UUID,
  p_date    DATE DEFAULT CURRENT_DATE,
  p_limit   INTEGER DEFAULT 10
)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inserted INTEGER := 0;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  DELETE FROM public.discover_contrast_slots
  WHERE user_id = p_user_id AND batch_date = p_date;

  INSERT INTO public.discover_contrast_slots
    (user_id, candidate_id, batch_date, genre_contrast, behavior_sim, from_social, position)
  SELECT p_user_id, b.candidate_id, p_date, b.genre_contrast, b.behavior_sim, b.from_social,
         (row_number() OVER ())::smallint
  FROM public.build_discover_contrast_batch(p_user_id, p_limit) b
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

-- Okuyucu: kalici tablodan okur. Tablo BOSSA anlik yola duser (fallback) —
-- cron henuz kosmadiysa ekran bos kalmasin.
CREATE OR REPLACE FUNCTION public.get_discover_contrast(
  p_user_id UUID DEFAULT auth.uid(),
  p_limit   INTEGER DEFAULT 10
)
RETURNS TABLE(candidate_id UUID, genre_contrast REAL, behavior_sim REAL, from_social BOOLEAN)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_var INTEGER;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT count(*) INTO v_var
  FROM public.discover_contrast_slots s
  WHERE s.user_id = p_user_id AND s.batch_date = CURRENT_DATE;

  IF v_var > 0 THEN
    RETURN QUERY
    SELECT s.candidate_id, s.genre_contrast, s.behavior_sim, s.from_social
    FROM public.discover_contrast_slots s
    WHERE s.user_id = p_user_id AND s.batch_date = CURRENT_DATE
      AND NOT public.are_blocked(p_user_id, s.candidate_id)
    ORDER BY s.position
    LIMIT GREATEST(p_limit, 1);
  ELSE
    RETURN QUERY
    SELECT b.candidate_id, b.genre_contrast, b.behavior_sim, b.from_social
    FROM public.build_discover_contrast_batch(p_user_id, p_limit) b;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.persist_discover_contrast(uuid, date, integer) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_discover_contrast(uuid, integer) FROM anon;
