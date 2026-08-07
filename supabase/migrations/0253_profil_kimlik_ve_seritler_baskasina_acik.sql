-- 0253 — Profil sablonunun UC RLS boslugu daha: kimlik + seritler + tur vektoru
--
-- 0251/0252'yi yazarken tabloyu tek tek taradim; ayni desende UC tablo daha cikti.
-- Hepsi `user_id = auth.uid()` — veri VAR ama sahibinden baskasi okuyamiyor:
--
--   user_taste_profile   33/34 dolu   -> identityWords   (kimlik kelimeleri)
--   user_top_strips      33/34 dolu   -> topArtists/topTracks (Top-5 seritleri)
--   user_genre_vectors   33/34 dolu   -> dominantGenre + topGenres (spektrum)
--
-- Efendim'in ekran goruntusunde bos gorunen kartlarin kaynagi buydu: veri
-- eksikligi DEGIL, yetki eksikligi. 2026-08-06'da profil sablonunu birlestirip
-- kartlarin `isSelf &&` kapisini kaldirmistim — kart goruldu, veri gelmedi.
--
-- ⚠ NEDEN TABLOYA POLICY DEGIL DE RPC:
-- Bu tablolar profil kartinin ihtiyacindan FAZLASINI tutuyor. Ornegin
-- user_top_strips'te `is_hidden` ve tum seritler (now/evergreen/...) var;
-- user_genre_vectors'te tam agirlik vektoru duruyor. Genis bir SELECT policy'si
-- ileride eklenecek her sutunu da sessizce acardi. RPC yuzeyi dar tutar:
-- alan eklemek BILINCLI bir karar olur.
--
-- Gizlilik kapilari (uc RPC'de de ayni): oturum sart · engelli cift disi ·
-- is_discoverable=false olanin verisi kapali (kendisi haric) · is_hidden'lar
-- ZATEN suzuluyor (kullanici "bunu gizle" dediyse baskasi hic gormemeli).

-- ── 1) Kimlik kelimeleri ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_public_identity_words(p_user_id uuid)
RETURNS TABLE(identity_words text[])
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;
  IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;
  IF p_user_id <> v_me AND NOT EXISTS (
       SELECT 1 FROM public.social_profiles sp
       WHERE sp.user_id = p_user_id AND sp.is_discoverable) THEN RETURN; END IF;

  RETURN QUERY
  SELECT t.identity_words FROM public.user_taste_profile t WHERE t.user_id = p_user_id;
END;
$$;

-- ── 2) Top seritler ────────────────────────────────────────────────────────
-- ⚠ is_hidden=true olanlar DONMEZ. Kullanici bir sarkiyi/sanatciyi gizlediyse
--   bu, "baskasi gormesin" demektir; suzgeci RPC'nin ICINDE tutuyoruz ki
--   cagiran taraf unutunca sizinti olmasin.
CREATE OR REPLACE FUNCTION public.get_public_top_strips(p_user_id uuid)
RETURNS TABLE(rank integer, track_id uuid, title text, artist text)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;
  IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;
  IF p_user_id <> v_me AND NOT EXISTS (
       SELECT 1 FROM public.social_profiles sp
       WHERE sp.user_id = p_user_id AND sp.is_discoverable) THEN RETURN; END IF;

  RETURN QUERY
  SELECT s.rank, s.track_id, s.title, s.artist
  FROM public.user_top_strips s
  WHERE s.user_id = p_user_id
    AND s.strip = 'now'
    AND s.is_hidden = false
  ORDER BY s.rank ASC;
END;
$$;

-- ── 3) Tur vektoru ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_public_genre_vector(p_user_id uuid)
RETURNS TABLE(dominant_genre text, vector jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;
  IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;
  IF p_user_id <> v_me AND NOT EXISTS (
       SELECT 1 FROM public.social_profiles sp
       WHERE sp.user_id = p_user_id AND sp.is_discoverable) THEN RETURN; END IF;

  RETURN QUERY
  SELECT g.dominant_genre, g.vector
  FROM public.user_genre_vectors g WHERE g.user_id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_identity_words(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_public_top_strips(uuid)     FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_public_genre_vector(uuid)   FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_public_identity_words(uuid) TO authenticated, service_role;
GRANT  EXECUTE ON FUNCTION public.get_public_top_strips(uuid)     TO authenticated, service_role;
GRANT  EXECUTE ON FUNCTION public.get_public_genre_vector(uuid)   TO authenticated, service_role;

DO $$
DECLARE r RECORD; v_acik INT := 0;
BEGIN
  FOR r IN
    SELECT proname, array_to_string(proacl, ',') AS acl
    FROM pg_proc
    WHERE pronamespace='public'::regnamespace
      AND proname IN ('get_public_identity_words','get_public_top_strips','get_public_genre_vector')
  LOOP
    -- ACL'de bastaki ADSIZ girdi PUBLIC demek (0250 dersi).
    IF r.acl LIKE '%,=X/%' OR r.acl LIKE '=X/%' THEN
      v_acik := v_acik + 1;
      RAISE WARNING '0253: % hala PUBLIC''e acik: %', r.proname, r.acl;
    END IF;
    IF r.acl NOT LIKE '%authenticated=X%' THEN
      RAISE EXCEPTION '0253: %s authenticated yetkisi yok: %', r.proname, r.acl;
    END IF;
  END LOOP;

  IF v_acik > 0 THEN
    RAISE EXCEPTION '0253: % fonksiyon hala PUBLIC''e acik', v_acik;
  END IF;

  -- Uc fonksiyon da GERCEKTEN olusmus mu? (sayiyi bagimsiz dogrula)
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace='public'::regnamespace
      AND proname IN ('get_public_identity_words','get_public_top_strips','get_public_genre_vector')) <> 3 THEN
    RAISE EXCEPTION '0253: 3 fonksiyon bekleniyordu';
  END IF;
  RAISE NOTICE '0253 OK — 3 fonksiyon, PUBLIC kapali, authenticated acik';
END $$;
