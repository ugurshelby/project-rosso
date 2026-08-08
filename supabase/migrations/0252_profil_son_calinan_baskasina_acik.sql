-- 0252 — Profil sablonunun kalan RLS boslugu: "son calinan sarki"
--
-- 0251 dinleme dakikasini acti. Ayni sinifta IKI kart daha vardi; ikisini de
-- ayni sorguyla taradim (getProfileData -> hangi kaynak, hangi yetki):
--
--   getLastPlayedTrack   -> play_events  DOGRUDAN sorgu, RLS auth.uid()  ❌ kirik
--   getFeaturedPlaylist  -> playlists    DOGRUDAN sorgu, RLS auth.uid()  ❌ kirik
--   getHourlyBuckets     -> user_hourly_play_counts   SECURITY DEFINER   ✅ calisiyor
--   getStreaks           -> user_streaks              SECURITY DEFINER   ✅ calisiyor
--   getListeningStats    -> user_listening_stats      SECURITY DEFINER   ✅ calisiyor
--
-- YALNIZ `play_events` icin RPC aciyoruz. `playlists` KASITLI olarak ACILMIYOR:
-- "one cikan calma listesi" kullanicinin kendi sectigi bir vitrindir ve secim
-- auth `user_metadata`'da tutuluyor; baskasi adina o secimi okumak ayri bir
-- urun karari olur (Efendim: "kullanici one cikarmak istemeyebilir... o zaman
-- placeholder kullanilir"). Olculdu: test profillerinin 5'inde 0 playlist
-- zaten var, yani orasi placeholder kalmali.
--
-- ⚠ SIZINTI SINIRI: RPC ham gecmisi DONDURMEZ — yalniz EN SON 1 satir.
-- play_events'in kendisi kapali kalir; "en son ne dinledi" zaten profil
-- kartinin ilan ettigi bilgidir.
CREATE OR REPLACE FUNCTION public.get_public_last_played(p_user_id uuid)
RETURNS TABLE(
  track_id    uuid,
  title       text,
  artist      text,
  played_at   timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;

  IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;

  IF p_user_id <> v_me AND NOT EXISTS (
       SELECT 1 FROM public.social_profiles sp
       WHERE sp.user_id = p_user_id AND sp.is_discoverable
     ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT pe.track_id, tr.title, tr.artists[1], pe.played_at
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND pe.track_id IS NOT NULL
  ORDER BY pe.played_at DESC
  LIMIT 1;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_last_played(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_public_last_played(uuid) TO authenticated, service_role;

DO $$
DECLARE v_acl TEXT; v_satir INT;
BEGIN
  SELECT array_to_string(proacl, ',') INTO v_acl
  FROM pg_proc WHERE proname='get_public_last_played' AND pronamespace='public'::regnamespace;

  IF v_acl LIKE '%,=X/%' OR v_acl LIKE '=X/%' THEN
    RAISE EXCEPTION '0252: fonksiyon hala PUBLIC''e acik: %', v_acl;
  END IF;
  IF v_acl NOT LIKE '%authenticated=X%' THEN
    RAISE EXCEPTION '0252: authenticated yetkisi yok: %', v_acl;
  END IF;

  -- Nobetci BAGIMSIZ: RPC'yi degil, altindaki veriyi say. Test profillerinde
  -- play_events dolu olmali ki kart acilinca gercekten bir sey gostersin.
  SELECT count(*) INTO v_satir
  FROM public.social_profiles sp
  WHERE EXISTS (SELECT 1 FROM public.play_events pe
                WHERE pe.user_id = sp.user_id AND pe.track_id IS NOT NULL);
  RAISE NOTICE '0252 OK — acl: % · son-calinan verisi olan profil: %', v_acl, v_satir;
END $$;
