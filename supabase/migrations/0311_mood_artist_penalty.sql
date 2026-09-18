-- ═══════════════════════════════════════════════════════════════════════════
-- 0311 — Mood sanatçı bazlı kademeli ceza (artist penalty)
--
-- EFENDİM'İN İSTEĞİ (2026-09-18, Mood Playlist AI Kürasyon Sistemi §3):
--   "Çıkarılan şarkılar aynı zamanda sanatçı tercihi hakkında sinyal
--   oluşturmalı ... Ancak sanatçı tamamen blacklist edilmemeli. Bunun
--   yerine sanatçının playlist için selection score'u düşürülmeli."
--
-- EN KRİTİK MİMARİ KARAR: bu ceza AI'DAN BAĞIMSIZ olarak `mood_playlist`
-- RPC'sinin kendi SQL skor formülüne gömülüyor — AI hiç çalışmasa/kapalı
-- olsa/API key geçersiz olsa bile fallback (SQL-only) da sanatçı tekrarını
-- azaltır. "AI vazgeçilmez olmamalı" ilkesinin SQL tarafındaki garantisi.
--
-- TASARIM KARARI — neden STORED değil, TÜRETİLEN: 0272'nin
-- `v_disli_genre_artist` CTE'siyle AYNI felsefe — `hidden_track_ids` tek
-- kaynak. Ayrı bir "penalty tablosu" olsaydı, kullanıcı bir şarkıyı geri
-- getirdiğinde (`set_mood_hidden_tracks`) o tabloyu da senkron tutmak
-- gerekirdi — iki kaynağın birbirinden sapması riski. Her `mood_playlist`
-- çağrısında `hidden_track_ids`'ten `GROUP BY artist` ile YENİDEN hesaplanır.
--
-- KADEMELİ ÇARPAN — "1→küçük, 2→orta, 3→büyük, blacklist değil":
--   0 çıkarma -> ×1.00 (ceza yok)
--   1 çıkarma -> ×0.85
--   2 çıkarma -> ×0.60
--   3+ çıkarma -> ×0.35 (taban — hâlâ sıfır DEĞİL, sanatçı tamamen elenmez)
--
-- Geri alınabilirlik: yeni fonksiyon + `mood_playlist` CREATE OR REPLACE
-- (dönüş tipi aynı). Hiçbir tablo/veri silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.mood_artist_penalty_carpan(p_cikarma_sayisi int)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_cikarma_sayisi IS NULL OR p_cikarma_sayisi <= 0 THEN 1.0
    WHEN p_cikarma_sayisi = 1 THEN 0.85
    WHEN p_cikarma_sayisi = 2 THEN 0.60
    ELSE 0.35
  END;
$$;

COMMENT ON FUNCTION public.mood_artist_penalty_carpan(int) IS
  '0311 — Sanatçı bazlı kademeli ceza çarpanı. Blacklist DEĞİL: taban 0.35, '
  'asla 0''a inmez. mood_playlist RPC''sinin skor formülüne çarpan olarak girer.';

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
  score       numeric,
  spotify_id  text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_genres text[]; v_min_sure int := 0; v_sozsuz boolean := false;
  v_sad boolean := false; v_love boolean := false; v_no_limit boolean := false;
  v_your_day boolean := false;
  v_disli_genre_artist text[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT coalesce(array_agg(DISTINCT g || '||' || t.artists[1]), '{}')
    INTO v_disli_genre_artist
  FROM public.mood_workspace w
  JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
  CROSS JOIN LATERAL unnest(t.genres) AS g
  WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
    AND array_length(t.artists, 1) > 0;

  IF p_mood_key = 'quiet_side' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal'];
  ELSIF p_mood_key = 'locked_in' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop'];
    v_sozsuz := true;
  ELSIF p_mood_key = 'no_limit' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap'];
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_love := true;
  ELSIF p_mood_key = 'miles_away' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['cinematic','atmospheric','post-rock','synthwave','indie rock','alternative rock','downtempo','ambient'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gece_217' THEN
    v_saat_min := 1; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','singer-songwriter','folk'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'first_light' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'daylight' THEN
    v_saat_min := 11; v_saat_max := 17;
    v_genres := array['pop','indie pop','dance','funk','disco','r&b','indie rock'];
  ELSIF p_mood_key = 'dusk' THEN
    v_saat_min := 17; v_saat_max := 21;
    v_genres := array['synthwave','indie rock','r&b','melodic','downtempo','soul'];
  ELSIF p_mood_key = 'nocturne' THEN
    v_saat_min := 21; v_saat_max := 5; v_wrap := true;
    v_genres := array['ambient','synthwave','indie rock','r&b','dream pop','downtempo','electronic','alternative'];
  ELSIF p_mood_key = 'your_day' THEN
    v_your_day := true;
  ELSE
    RETURN;
  END IF;

  -- ── `your_day` — recent + core taste + eskiden sevilen + kontrollü keşif ──
  IF v_your_day THEN
    RETURN QUERY
    WITH v_ads AS (
      SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
      FROM public.mood_workspace w
      JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
      WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
    ),
    recent_30gun AS (
      SELECT pe.track_id, count(*)::bigint AS calma, max(pe.played_at) AS son_calinma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND pe.played_at >= now() - interval '30 days'
      GROUP BY pe.track_id
    ),
    core_taste AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 8
    ),
    eskiden_sevilen AS (
      SELECT pe.track_id, count(*)::bigint AS calma, max(pe.played_at) AS son_calinma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 5 AND max(pe.played_at) < now() - interval '90 days'
    ),
    kontrollu_kesif AS (
      SELECT t.artists[1] AS sanatci, min(pe.played_at) AS ilk
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    havuz AS (
      SELECT r.track_id, 3.0 AS agirlik, r.calma AS calma FROM recent_30gun r
      UNION ALL
      SELECT c.track_id, 2.0, c.calma FROM core_taste c
      UNION ALL
      SELECT e.track_id, 1.2, e.calma FROM eskiden_sevilen e
      UNION ALL
      SELECT pe.track_id, 0.8, count(*)::bigint
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      JOIN kontrollu_kesif kk ON kk.sanatci = t.artists[1]
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    birlesik AS (
      SELECT h.track_id, sum(h.agirlik * ln(1 + h.calma)) AS toplam_skor
      FROM havuz h
      GROUP BY h.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id,
        b.toplam_skor * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi) AS toplam_skor,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY b.toplam_skor DESC) AS artist_rn
      FROM birlesik b
      JOIN tracks t ON t.id = b.track_id
      LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
      WHERE NOT EXISTS (
        SELECT 1 FROM unnest(t.genres) AS g
        WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, 0::bigint, round(p.toplam_skor::numeric, 2), p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 3
    ORDER BY p.toplam_skor DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── Genel dal (saat/tür bazlı 11 mood) ──────────────────────────────────
  RETURN QUERY
  WITH v_ads AS (
    SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
    FROM public.mood_workspace w
    JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
    WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
      AND array_length(t.artists, 1) > 0
    GROUP BY t.artists[1]
  ),
  mood_plays AS (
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
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN v_love THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'love')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
             ELSE 0.4
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_sozsuz AND t.title ~ '[şğıİöüçŞĞÖÜÇ]' THEN 0.3 ELSE 1.0 END)
        * (CASE WHEN v_no_limit THEN 1.0 + least(mp.mood_calma::numeric / 10.0, 1.0) ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
        * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
    WHERE mp.mood_calma > 0
      AND (
        (v_sad AND EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (v_love AND EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'love') > 0))
        OR (NOT v_sad AND NOT v_love AND t.genres && v_genres)
      )
      AND NOT EXISTS (
        SELECT 1 FROM unnest(t.genres) AS g
        WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.mood_calma, p.score, p.spotify_id
  FROM puanli p
  WHERE p.artist_rn <= 2
  ORDER BY p.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0311 — Sanatçı bazlı kademeli ceza (mood_artist_penalty_carpan) skor '
  'formülüne eklendi. Hard exclude (0272, tür+sanatçı VE) ile ÇELİŞMEZ, '
  'üst üste biner: hard exclude''dan geçen şarkıların skorunu penalty düşürür.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — sanatçı cezası gerçekten skoru düşürüyor mu (ama sıfırlamıyor)?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_track_id uuid;
  v_sanatci text;
  v_diger_track uuid;
  v_skor_once numeric;
  v_skor_sonra numeric;
  v_orijinal_gizli uuid[];
  v_mood text := 'full_throttle';
BEGIN
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0311 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  -- full_throttle sonucunda AYNI sanatçıdan 2 farklı şarkı var mı diye ara.
  SELECT sanatci, track_id INTO v_sanatci, v_track_id FROM (
    SELECT m.artist_name AS sanatci, m.track_id,
      count(*) OVER (PARTITION BY m.artist_name) AS adet
    FROM public.mood_playlist(v_test_user, v_mood, 100) m
  ) x WHERE adet >= 2 LIMIT 1;

  IF v_sanatci IS NULL THEN
    RAISE NOTICE '0311 nobetci ATLANDI: test kullanicisinda ayni sanatcidan 2+ sarki iceren mood yok';
    RETURN;
  END IF;

  SELECT m.score INTO v_skor_once FROM public.mood_playlist(v_test_user, v_mood, 100) m WHERE m.track_id = v_track_id;

  SELECT coalesce(w.hidden_track_ids, '{}'::uuid[]) INTO v_orijinal_gizli
  FROM public.mood_workspace w WHERE w.user_id = v_test_user AND w.mood_key = v_mood;

  -- Aynı sanatçının BAŞKA bir şarkısını (v_track_id'nin kendisini DEĞİL) gizle.
  SELECT t.id INTO v_diger_track
  FROM public.tracks t
  WHERE t.artists[1] = v_sanatci AND t.id <> v_track_id
  LIMIT 1;

  IF v_diger_track IS NULL THEN
    RAISE NOTICE '0311 nobetci ATLANDI: sanatcinin baska sarkisi bulunamadi';
    RETURN;
  END IF;

  INSERT INTO public.mood_workspace (user_id, mood_key, hidden_track_ids, updated_at)
  VALUES (v_test_user, v_mood,
    array(SELECT DISTINCT unnest(coalesce(v_orijinal_gizli, '{}'::uuid[]) || ARRAY[v_diger_track])), now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET hidden_track_ids = excluded.hidden_track_ids, updated_at = now();

  SELECT m.score INTO v_skor_sonra FROM public.mood_playlist(v_test_user, v_mood, 100) m WHERE m.track_id = v_track_id;

  UPDATE public.mood_workspace
    SET hidden_track_ids = coalesce(v_orijinal_gizli, '{}'::uuid[]), updated_at = now()
  WHERE user_id = v_test_user AND mood_key = v_mood;

  IF v_skor_sonra IS NULL THEN
    RAISE NOTICE '0311 nobetci: sarki artik listede yok (baska bir filtre elemis olabilir), atlaniyor. once=%', v_skor_once;
    RETURN;
  END IF;

  IF v_skor_sonra >= v_skor_once THEN
    RAISE EXCEPTION '0311 KIRIK: sanatcinin diger sarkisi gizlendi ama skor DUSMEDI (once=% sonra=%)', v_skor_once, v_skor_sonra;
  END IF;

  IF v_skor_sonra <= 0 THEN
    RAISE EXCEPTION '0311 KIRIK: ceza sanatciyi TAMAMEN SIFIRLADI (blacklist oldu, istenmiyordu)';
  END IF;

  RAISE NOTICE '0311 nobetci gecti: skor dustu ama sifirlanmadi (once=% sonra=%), test_user=%', v_skor_once, v_skor_sonra, v_test_user;
END;
$$;
