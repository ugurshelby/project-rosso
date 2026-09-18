-- ═══════════════════════════════════════════════════════════════════════════
-- 0309 — Mood kataloğu tam yeniden kurgu: 10 eski mood-key → 12 yeni
-- (7 Rosso's Picks + 5 Daily Picks)
--
-- EFENDİM'İN İSTEĞİ (2026-09-18): Mood sayfası "Rosso's Picks / Your Years /
-- Daily Picks" 3 section'lı bir katalog sayfasına dönüşüyor. Tam spec ve
-- backend kararları docs dışında bu migration'ın yorumlarında saklı.
--
-- KESİNLEŞEN KARAR: eski 10 mood-key'in TAMAMI kaldırılır (yalnızca 4'ü değil
-- — su_siralar/takinti/kesif/arsiv AÇIKÇA kaldırılıyor, kalan 6'sı da yeni
-- spec'teki 12 tanımın hiçbiriyle birebir örtüşmediği için yeniden yazılıyor).
-- Kaldırılan key'lere ait `mood_workspace`/`mood_pkg` satırları DOĞRUDAN
-- SİLİNİR (yedekleme yok — 5 kullanıcılık öğrenme projesi kapsamı, Efendim
-- onayı alındı).
--
-- Yeni 12 key:
--   Rosso's Picks: quiet_side, full_throttle, locked_in, no_limit, closer,
--                  miles_away, gece_217
--   Daily Picks:   your_day, first_light, daylight, dusk, nocturne
--
-- 0272'nin dışlama-öğrenmesi mantığı (v_disli_genre_artist, (tür,sanatçı) VE
-- eşleşmesi) TÜM yeni dallarda korunuyor — değişmiyor, yalnız mood dalları
-- değişiyor.
--
-- Geri alınabilirlik: `mood_playlist` CREATE OR REPLACE (dönüş tipi aynı).
-- `mood_workspace`/`mood_pkg` satır silme GERİ ALINAMAZ.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Eski 10 key'e ait kullanıcı verisini temizle (geri dönüşsüz) ────────
DELETE FROM public.mood_workspace
  WHERE mood_key IN ('gece3','gecesurus','su_siralar','gunduz','sabah','odak','takinti','dagittik_galiba','kesif','arsiv');

DELETE FROM public.mood_pkg
  WHERE mood_key IN ('gece3','gecesurus','su_siralar','gunduz','sabah','odak','takinti','dagittik_galiba','kesif','arsiv');

-- ── 2) mood_workspace CHECK constraint'i 12 yeni key'e güncelle ────────────
ALTER TABLE public.mood_workspace DROP CONSTRAINT IF EXISTS mood_workspace_key_gecerli;
ALTER TABLE public.mood_workspace ADD CONSTRAINT mood_workspace_key_gecerli
  CHECK (mood_key IN (
    'quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217',
    'your_day','first_light','daylight','dusk','nocturne'
  ));

COMMENT ON CONSTRAINT mood_workspace_key_gecerli ON public.mood_workspace IS
  '0309 — 12 yeni mood-key (7 Rosso''s Picks + 5 Daily Picks). Eski 10 key tamamen kaldırıldı.';

-- ── 3) mood_playlist RPC — 12 yeni dal ──────────────────────────────────────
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

  -- Dışlama anahtarları (0272 ile birebir aynı desen) — SADECE bu mood_key kapsamında.
  SELECT coalesce(array_agg(DISTINCT g || '||' || t.artists[1]), '{}')
    INTO v_disli_genre_artist
  FROM public.mood_workspace w
  JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
  CROSS JOIN LATERAL unnest(t.genres) AS g
  WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
    AND array_length(t.artists, 1) > 0;

  IF p_mood_key = 'quiet_side' THEN
    -- Melankolik/sakin/içe dönük — saatten bağımsız, sad ağırlıklı (dagittik_galiba'nın devamı)
    v_saat_min := 0; v_saat_max := 23;
    v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    -- Yüksek enerji/agresiflik, saatten bağımsız (workout DEĞİL)
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal'];
  ELSIF p_mood_key = 'locked_in' THEN
    -- Ders/çalışma/kodlama — odak'ın devamı
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop'];
    v_sozsuz := true;
  ELSIF p_mood_key = 'no_limit' THEN
    -- Workout/fiziksel efor — yüksek enerji + yüksek tekrar eşiği
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap'];
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    -- Romantik/intimate — genre_mood_weight('love') ağırlıklı
    v_saat_min := 0; v_saat_max := 23;
    v_love := true;
  ELSIF p_mood_key = 'miles_away' THEN
    -- Yolculuk/hareket halinde — cinematic/atmospheric, uzun parça bonusu
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['cinematic','atmospheric','post-rock','synthwave','indie rock','alternative rock','downtempo','ambient'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gece_217' THEN
    -- En spesifik geç saat — dar pencere, introspektif
    v_saat_min := 1; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','singer-songwriter','folk'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'first_light' THEN
    -- Sabah — eski `sabah` ile aynı pencere/tür sepeti
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'daylight' THEN
    -- Öğle/öğleden sonra — agresif tür ağırlığı full_throttle'a devredildi
    v_saat_min := 11; v_saat_max := 17;
    v_genres := array['pop','indie pop','dance','funk','disco','r&b','indie rock'];
  ELSIF p_mood_key = 'dusk' THEN
    -- Akşam/gün batımı geçişi — eski `gecesurus` ile aynı pencere
    v_saat_min := 17; v_saat_max := 21;
    v_genres := array['synthwave','indie rock','r&b','melodic','downtempo','soul'];
  ELSIF p_mood_key = 'nocturne' THEN
    -- Genel gece — geniş pencere (21:00-05:00, wrap-around), gece_217'den daha geniş tür sepeti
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
    WITH recent_30gun AS (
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
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, b.toplam_skor,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY b.toplam_skor DESC) AS artist_rn
      FROM birlesik b JOIN tracks t ON t.id = b.track_id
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

  -- ── Genel dal (saat/tür bazlı 11 mood) — 0272 desenine sadık ────────────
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
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp JOIN tracks t ON t.id = mp.track_id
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
  '0309 — 12 yeni mood-key (7 Rosso''s Picks + 5 Daily Picks). Eski 10 key '
  'tamamen kaldırıldı. Dışlama öğrenmesi (0272) korunuyor.';

-- ── 4) build_mood_pkg — geçerli key listesi 12'ye güncelle ─────────────────
CREATE OR REPLACE FUNCTION public.build_mood_pkg(
  p_user_id  uuid,
  p_mood_key text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tracks jsonb;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key NOT IN (
    'quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217',
    'your_day','first_light','daylight','dusk','nocturne'
  ) THEN
    RAISE EXCEPTION 'gecersiz mood_key: %', p_mood_key;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'track_id', m.track_id, 'title', m.title, 'artist_name', m.artist_name,
      'album', m.album, 'image_url', m.image_url, 'play_count', m.play_count,
      'spotify_id', m.spotify_id) ORDER BY m.ord), '[]'::jsonb)
    INTO v_tracks
  FROM (
    SELECT *, row_number() OVER () AS ord
    FROM public.mood_playlist(p_user_id, p_mood_key, 50)
  ) m;

  IF jsonb_array_length(v_tracks) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  VALUES (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET payload = excluded.payload, tz = excluded.tz, generated_at = excluded.generated_at;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.build_mood_pkg(uuid, text) TO service_role;

COMMENT ON FUNCTION public.build_mood_pkg(uuid, text) IS
  '0309 — 12 yeni mood-key''e güncellendi (0169/0171 ile aynı with-ordinality deseni, '
  'artık row_number() OVER () ile aynı garantiyi mood_playlist''in kendi ORDER BY''ından alıyor).';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — 12 mood da boş dönmüyor mu (veri varsa)?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_key text;
  v_keys text[] := ARRAY['quiet_side','full_throttle','locked_in','no_limit','closer',
    'miles_away','gece_217','your_day','first_light','daylight','dusk','nocturne'];
  v_count int;
  v_any_nonempty boolean := false;
BEGIN
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0309 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  FOREACH v_key IN ARRAY v_keys LOOP
    SELECT count(*) INTO v_count FROM public.mood_playlist(v_test_user, v_key, 50);
    IF v_count > 0 THEN
      v_any_nonempty := true;
    END IF;
    RAISE NOTICE '0309 nobetci: mood_key=% -> % sarki', v_key, v_count;
  END LOOP;

  IF NOT v_any_nonempty THEN
    RAISE EXCEPTION '0309 KIRIK: test kullanicisinda 12 mood-key''in TAMAMI bos donuyor';
  END IF;

  RAISE NOTICE '0309 nobetci gecti: en az bir mood dolu donuyor, test_user=%', v_test_user;
END;
$$;
