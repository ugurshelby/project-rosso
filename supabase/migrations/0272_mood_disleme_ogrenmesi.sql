-- ═══════════════════════════════════════════════════════════════════════════
-- 0272 — Mood dışlama öğrenmesi: çıkarılan şarkının TÜR+SANATÇI'sı bir
-- daha AYNI mood'da önerilmesin
--
-- EFENDİM'İN İSTEĞİ (2026-08-12):
--   "o playlistten çıkardığım şarkılar algoritmaya girerek bunları bu
--    playliste önerme üstünden çıkardığım ve ona benzer şarkıların bir
--    daha önerilmemesini sağlasın yani sistem öğrensin" — "şarkının
--    sadece türü değil sanatçı da önemli" — "ikisi BİRDEN (VE)" —
--    kapsam: SADECE o mood'da (başka mood'da aynı sanatçı/tür yine çıkabilir).
--
-- ÖLÇÜLEN SORUN: `mood_workspace.hidden_track_ids` var ama yalnız UI
-- gizleme + Spotify export filtresi için kullanılıyordu (mood-workspace.tsx,
-- create-playlist route). `mood_playlist` RPC'sinin (0137→0271) skorlama
-- mantığı bu bilgiden habersizdi — cron her turda aynı şarkıyı (skoru hâlâ
-- yüksekse) tekrar önerebiliyordu. Sistem öğrenmiyordu.
--
-- TASARIM KARARI — neden AYRI bir tablo/kolon yerine `hidden_track_ids`'ten
-- türetiliyor: track_id zaten kalıcı olarak tutuluyor; (genre, artist)
-- çiftini her turda `tracks` tablosundan JOIN ile türetmek, ayrı bir
-- dışlama listesini elle senkron tutmaktan daha güvenli — track'in
-- tür/sanatçı verisi ileride düzelirse (ör. genre-enrichment) dışlama
-- otomatik güncel kalır, stale bir kopya birikmez.
--
-- KAPSAM: SADECE aynı mood_key. `mood_playlist(p_user_id, p_mood_key, ...)`
-- zaten mood bazlı çağrılıyor — dışlama CTE'si de aynı çağrının içinde
-- `p_user_id`+`p_mood_key`'e göre `mood_workspace`'ten okunur, başka
-- mood'un dışlama listesi hiç görülmez.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION (DROP+CREATE, dönüş
-- tipi aynı kaldığı için DROP gerekmiyor). Hiçbir tablo/veri silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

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
  v_recency boolean := false; v_sad boolean := false;
  v_takinti boolean := false; v_kesif boolean := false; v_arsiv boolean := false;
  -- 0272: bu kullanıcının bu mood'da ÇIKARDIĞI şarkıların (tür, sanatçı)
  -- çiftleri — VE eşleşmesi: hem tür hem sanatçı aynıysa elenir.
  v_disli_genre_artist text[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Dışlama anahtarları: 'tur||sanatci' biçiminde tekilleştirilmiş liste.
  -- Bir şarkının BİRDEN FAZLA türü olabilir (t.genres dizi) — hepsi ayrı
  -- anahtar olarak eklenir, aşağıda EXISTS ile herhangi biri eşleşirse elenir.
  SELECT coalesce(array_agg(DISTINCT g || '||' || t.artists[1]), '{}')
    INTO v_disli_genre_artist
  FROM public.mood_workspace w
  JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
  CROSS JOIN LATERAL unnest(t.genres) AS g
  WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
    AND array_length(t.artists, 1) > 0;

  IF p_mood_key = 'gece3' THEN
    v_saat_min := 1; v_saat_max := 5;
    v_genres := array['ambient','post-rock','downtempo','instrumental','jazz','klasik','folk','experimental'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gecesurus' THEN
    v_saat_min := 21; v_saat_max := 24; v_wrap := false;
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
  ELSIF p_mood_key = 'su_siralar' THEN
    v_saat_min := 0; v_saat_max := 23;
  ELSIF p_mood_key = 'dagittik_galiba' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_sad := true;
  ELSIF p_mood_key = 'takinti' THEN
    v_takinti := true;
  ELSIF p_mood_key = 'kesif' THEN
    v_kesif := true;
  ELSIF p_mood_key = 'arsiv' THEN
    v_arsiv := true;
  ELSE
    RETURN;
  END IF;

  v_recency := p_mood_key = 'su_siralar';

  -- ── `su_siralar` — RECENCY skoru, tür/saat süzgeci yok ───────────────
  IF v_recency THEN
    RETURN QUERY
    WITH son_30_gun AS (
      SELECT pe.track_id,
        count(*)::bigint AS calma,
        max(pe.played_at) AS son_calinma,
        avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND pe.played_at >= now() - interval '30 days'
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, s.calma,
        round((
          ln(1 + s.calma)
          * exp(-extract(epoch from (now() - s.son_calinma)) / (10 * 86400.0))
          * coalesce(s.tamamlanma, 0.7)
        )::numeric, 2) AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY s.calma DESC) AS artist_rn
      FROM son_30_gun s JOIN tracks t ON t.id = s.track_id
      WHERE s.calma > 0
        AND NOT EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g
          WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `takinti` — ham tekrar sayısı, TÜM ZAMAN, tür/saat filtresi yok ──
  IF v_takinti THEN
    RETURN QUERY
    WITH tekrar AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, tk.calma,
        tk.calma::numeric AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY tk.calma DESC) AS artist_rn
      FROM tekrar tk JOIN tracks t ON t.id = tk.track_id
      WHERE tk.calma >= 5
        AND NOT EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g
          WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `kesif` — son 60 günde İLK KEZ dinlenen sanatçıların şarkıları ───
  IF v_kesif THEN
    RETURN QUERY
    WITH ilk_dinleme AS (
      SELECT t.artists[1] AS sanatci, min(pe.played_at) AS ilk
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    calmalar AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      JOIN ilk_dinleme idl ON idl.sanatci = t.artists[1]
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, c.calma,
        (c.calma::numeric * (1 + extract(epoch from (idl.ilk - (now() - interval '60 days'))) / (60*86400.0))) AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY c.calma DESC) AS artist_rn
      FROM calmalar c
      JOIN tracks t ON t.id = c.track_id
      JOIN ilk_dinleme idl ON idl.sanatci = t.artists[1]
      WHERE NOT EXISTS (
        SELECT 1 FROM unnest(t.genres) AS g
        WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, round(p.score, 2), p.spotify_id
    FROM puanli p
    WHERE p.artist_rn = 1  -- keşifte çeşitlilik önemli: her yeni sanatçıdan 1 şarkı
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `arsiv` — eskiden yoğun, son 180 gündür neredeyse hiç dinlenmeyen ─
  IF v_arsiv THEN
    RETURN QUERY
    WITH tum_zaman AS (
      SELECT pe.track_id,
        count(*)::bigint AS toplam_calma,
        max(pe.played_at) AS son_calinma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 15
         AND max(pe.played_at) < now() - interval '180 days'
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, tz.toplam_calma,
        tz.toplam_calma::numeric AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY tz.toplam_calma DESC) AS artist_rn
      FROM tum_zaman tz JOIN tracks t ON t.id = tz.track_id
      WHERE NOT EXISTS (
        SELECT 1 FROM unnest(t.genres) AS g
        WHERE (g || '||' || t.artists[1]) = ANY(v_disli_genre_artist))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.toplam_calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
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
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
             ELSE 0.4
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_sozsuz AND t.title ~ '[şğıİöüçŞĞÖÜÇ]' THEN 0.3 ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp JOIN tracks t ON t.id = mp.track_id
    WHERE mp.mood_calma > 0
      AND (
        (v_sad AND EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (NOT v_sad AND t.genres && v_genres)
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
  '0272 — dışlama öğrenmesi eklendi: mood_workspace.hidden_track_ids''teki '
  'şarkıların (tür, sanatçı) çiftleri AYNI mood''da bir daha önerilmez (VE '
  'eşleşmesi, kapsam sadece o mood). 0271''deki 10 mood + spotify_id korunuyor.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — dışlama gerçekten skorlamayı etkiliyor mu?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_track_id uuid;
  v_once_var boolean;
  v_sonra_var boolean;
  v_orijinal_gizli uuid[];
BEGIN
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0272 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  -- gece3 sonucundan bir şarkı seç, dışla, tekrar sorgula — kaybolmalı.
  SELECT m.track_id INTO v_track_id
  FROM public.mood_playlist(v_test_user, 'gece3', 50) m
  LIMIT 1;

  IF v_track_id IS NULL THEN
    RAISE NOTICE '0272 nobetci ATLANDI: gece3 bu kullanicida bos donuyor, test edilemedi';
    RETURN;
  END IF;

  v_once_var := EXISTS (
    SELECT 1 FROM public.mood_playlist(v_test_user, 'gece3', 50) WHERE track_id = v_track_id);

  IF NOT v_once_var THEN
    RAISE EXCEPTION '0272 KIRIK: test sarkisi disleme ONCESI bile listede yok';
  END IF;

  -- ⚠ Kullanıcının MEVCUT dışlama listesini önce yedekle — test sonunda
  -- '{}' yazsaydık, kullanıcının önceden gizlediği başka şarkılar SİLİNİRDİ.
  -- Doğrudan tablodan oku: `get_mood_workspace` SECURITY INVOKER +
  -- auth.uid() kullanıyor, migration bağlamında auth.uid() NULL döner.
  SELECT coalesce(w.hidden_track_ids, '{}'::uuid[]) INTO v_orijinal_gizli
  FROM public.mood_workspace w
  WHERE w.user_id = v_test_user AND w.mood_key = 'gece3';

  -- set_mood_hidden_tracks de SECURITY INVOKER + auth.uid() — migration
  -- bağlamında doğrudan tabloya yazıyoruz (aynı upsert deseni, 0255).
  INSERT INTO public.mood_workspace (user_id, mood_key, hidden_track_ids, updated_at)
  VALUES (v_test_user, 'gece3',
    array(SELECT DISTINCT unnest(coalesce(v_orijinal_gizli, '{}'::uuid[]) || ARRAY[v_track_id])), now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET hidden_track_ids = excluded.hidden_track_ids, updated_at = now();

  v_sonra_var := EXISTS (
    SELECT 1 FROM public.mood_playlist(v_test_user, 'gece3', 50) WHERE track_id = v_track_id);

  -- Test verisini geri al — kullanıcının gerçek çalışma alanı bozulmasın.
  UPDATE public.mood_workspace
    SET hidden_track_ids = coalesce(v_orijinal_gizli, '{}'::uuid[]), updated_at = now()
  WHERE user_id = v_test_user AND mood_key = 'gece3';

  IF v_sonra_var THEN
    RAISE EXCEPTION '0272 KIRIK: sarki disi dislendi ama mood_playlist hala donduruyor (turu+sanatcisi elenmedi)';
  END IF;

  RAISE NOTICE '0272 nobetci gecti: disleme once/sonra dogrulandi, test kullanicisi='
    '% test_track=%', v_test_user, v_track_id;
END;
$$;
