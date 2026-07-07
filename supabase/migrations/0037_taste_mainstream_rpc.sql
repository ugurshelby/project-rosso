-- ============================================================
-- 0037_taste_mainstream_rpc.sql
-- FAZ P6.6 — Mainstream-ness + L3 fallback (Postgres RPC).
-- Tasarım: docs/vision/rosso-social-media.md §1.7, §1.13 fallback tablosu.
--
-- mainstream-ness = kullanıcının şarkılarının ortalama global popülerliği [0,1].
--   İDEAL kaynak: L3 Wrapped.party.avgTrackPopularityScore (Efendim: 0.57).
--   FALLBACK: Spotify API track popularity ortalaması.
--
-- DURUM (2026-07-05): Ne L3 yüklendi ne de tracks.duration_ms/popularity var
--   (Spotify import yalnız spotify_id aldı). Yani ŞU AN gerçek mainstream
--   hesaplanamaz. Bu RPC:
--   - user_export_signals'de L3 Wrapped sinyali VARSA → oradan al (source=l3_wrapped)
--   - YOKSA → mainstream_ness NULL bırak, source NULL (UI "hesaplanıyor/bilinmiyor"
--     gösterir; boş kutu değil — L3 yüklenince dolar).
--   Tür-bazlı zayıf proxy bilinçli olarak KULLANILMADI (yanıltıcı olurdu).
--
-- İleride: L3 parser user_export_signals'e 'wrapped' signal_source ile
--   {"avgTrackPopularity": 0.57, ...} yazınca bu RPC otomatik gerçek değeri alır.
-- IDOR guard: recap deseni.
-- ============================================================

CREATE OR REPLACE FUNCTION public.compute_user_mainstream(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wrapped   jsonb;
  v_mainstream numeric;
  v_source     text;
  v_has_l3     boolean := false;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- L3 Wrapped sinyali var mı? (user_export_signals, signal_source='wrapped')
  SELECT signal_data INTO v_wrapped
  FROM user_export_signals
  WHERE user_id = p_user_id AND signal_source = 'wrapped'
  ORDER BY imported_at DESC NULLS LAST
  LIMIT 1;

  IF v_wrapped IS NOT NULL
     AND v_wrapped ? 'avgTrackPopularity'
     AND jsonb_typeof(v_wrapped->'avgTrackPopularity') = 'number' THEN
    v_mainstream := (v_wrapped->>'avgTrackPopularity')::numeric;
    v_source := 'l3_wrapped';
    v_has_l3 := true;
  ELSE
    -- Gerçek kaynak yok → NULL (UI "bilinmiyor", L3 gelince dolar). Proxy YOK.
    v_mainstream := NULL;
    v_source := NULL;
  END IF;

  UPDATE user_taste_profile
  SET mainstream_ness = v_mainstream,
      mainstream_source = v_source,
      has_l3 = (has_l3 OR v_has_l3),
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.compute_user_mainstream(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_mainstream(uuid) TO authenticated, service_role;
