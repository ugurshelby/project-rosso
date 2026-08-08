-- ============================================================
-- 0137_mood_playlist.sql
-- FAZ MOOD (Efendim 2026-07-26): his/an bazlı öneri playlist'leri.
--
-- 5 SABİT mood (evrensel iskele), İÇERİK kişisel (kullanıcının kendi verisi).
-- Her mood = saat aralığı + tür kümesi + süre/sözsüzlük karakteri. RPC,
-- kullanıcının O PROFİLE uyan dinlediği şarkılarını skorlar:
--   skor = ln(1+mood_saatinde_çalma) × tür_uyumu × uzunluk_bonusu × sözsüz_koruma × tamamlanma
-- "mood saatinde çalma" = şarkının mood'un SAAT aralığında dinlenme sayısı
-- → o anın ruhunu gerçekten yaşadığı şarkılar öne gelir.
--
-- Kalibrasyon (canlı, 8 mood turu): sanatçı başına max 2 şarkı (çeşitlilik);
-- Odak'tan "film müzikleri" çıkarıldı + Türkçe-sözlü cezası (Kenan Doğulu 'Doktor'
-- yanlış "film müzikleri" etiketiyle sızıyordu — playlist reco'daki John Powell'ın aynısı).
--
-- mood_key: 'gece3' | 'gecesurus' | 'gunduz' | 'sabah' | 'odak'
-- ============================================================

CREATE OR REPLACE FUNCTION public.mood_playlist(
  p_user_id  uuid,
  p_mood_key text,
  p_limit    integer DEFAULT 30
)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  album       text,
  image_url   text,
  play_count  bigint,
  score       numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_genres text[]; v_min_sure int := 0; v_sozsuz boolean := false;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key = 'gece3' THEN
    v_saat_min := 0; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','jazz','klasik','folk','experimental'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gecesurus' THEN
    v_saat_min := 20; v_saat_max := 4; v_wrap := true;
    v_genres := array['synthwave','elektronik','dance','pop rap','r&b','indie rock'];
  ELSIF p_mood_key = 'gunduz' THEN
    v_saat_min := 10; v_saat_max := 17;
    v_genres := array['metalcore','metal','hard rock','punk','pop punk','trap','drill','industrial metal'];
  ELSIF p_mood_key = 'sabah' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'odak' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo'];
    v_sozsuz := true;
  ELSE
    RETURN;
  END IF;

  RETURN QUERY
  WITH mood_plays AS (
    SELECT pe.track_id,
      COUNT(*) FILTER (WHERE
        CASE WHEN v_wrap
          THEN extract(hour from pe.played_at at time zone 'Europe/Istanbul') >= v_saat_min
            OR extract(hour from pe.played_at at time zone 'Europe/Istanbul') <= v_saat_max
          ELSE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN v_saat_min AND v_saat_max
        END
      )::bigint AS mood_calma,
      avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
    FROM play_events pe JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  puanli AS (
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (CASE WHEN t.genres && v_genres THEN 2.0 ELSE 0.4 END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_sozsuz AND t.title ~ '[şğıİöüçŞĞÖÜÇ]' THEN 0.3 ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp JOIN tracks t ON t.id = mp.track_id
    WHERE mp.mood_calma > 0 AND (t.genres && v_genres)
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.mood_calma, p.score
  FROM puanli p
  WHERE p.artist_rn <= 2
  ORDER BY p.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;
