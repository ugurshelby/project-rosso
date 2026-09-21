-- ═══════════════════════════════════════════════════════════════════════════
-- 0329 — Saat penceresi YOĞUNLUĞU: komşu mood'ları birbirinden ayır
--
-- 🔴 ÖLÇÜM (2026-09-20, 0325+0326 uygulandıktan sonra, ilk 50'lik listeler):
--     dusk  ∩ nocturne    = 28/50  (%56)
--     closer ∩ dusk       = 21/50
--     gece_217 ∩ quiet_side = 21/50
--   Efendim'in "borderline testi" (§23) tam bu: *"Bu şarkı Dusk'a mı ait,
--   Nocturne'e mi?"* Deterministik katman bu soruyu CEVAPLAYAMIYOR — iki
--   mood'un yarısından fazlası aynı parçalar.
--
-- SEBEP: skor `ln(1 + pencere_içi_çalma)` kullanıyor — MUTLAK sayı.
--   • A parçası: 100 çalma, 20'si 17:00-21:00 arası  → pencere_içi = 20
--   • B parçası:  25 çalma, 20'si 17:00-21:00 arası  → pencere_içi = 20
--   İkisi AYNI skoru alıyor. Ama B o saatin parçası, A yalnız popüler.
--   A aynı mantıkla nocturne'de de, daylight'ta da yukarı çıkıyor; sonuç
--   komşu mood'ların birbirine yapışması.
--
-- ÇÖZÜM: pencere ORANI (pencere_içi / toplam) skora çarpan olarak girer.
--   çarpan = 0.45 + 0.55 × oran
--   • oran 1.00 (yalnız o saatte dinleniyor) → ×1.00
--   • oran 0.20 (her saat dinleniyor)        → ×0.56
--   Taban 0.45 bilinçli: oran tek başına belirleyici olsaydı 2 kez dinlenmiş
--   bir parça 200 kez dinlenmiş olanı geçerdi. Popülerlik hâlâ sayıyor,
--   ama artık "bu saatin parçası olmak" da sayıyor.
--
-- ⚠ 0-23 PENCERELİ MOOD'LARDA ETKİSİ YOK (quiet_side, full_throttle,
-- locked_in, no_limit, closer, miles_away): oran her zaman 1.0 → çarpan 1.0.
-- Bu bilinçli — o mood'lar saatle değil karakterle tanımlı.
--
-- Geri alınabilirlik: `CREATE OR REPLACE`, dönüş tipi aynı. Etkisi ölçülemezse
-- 0326'nın gövdesi geri yazılır.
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
  v_genres text[]; v_min_sure int := 0;
  v_sad boolean := false; v_love boolean := false; v_no_limit boolean := false;
  v_your_day boolean := false;
  v_gizli uuid[];
  v_onay uuid[];
  v_tanim public.mood_definitions%ROWTYPE;
  v_enerji_kisit boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_tanim FROM public.mood_definitions WHERE mood_key = p_mood_key;
  v_enerji_kisit := v_tanim.mood_key IS NOT NULL AND array_length(v_tanim.energy_allow, 1) > 0;

  SELECT coalesce(hidden_track_ids, '{}'::uuid[]), coalesce(approved_track_ids, '{}'::uuid[])
    INTO v_gizli, v_onay
  FROM public.mood_workspace WHERE user_id = p_user_id AND mood_key = p_mood_key;
  v_gizli := coalesce(v_gizli, '{}'::uuid[]);
  v_onay  := coalesce(v_onay, '{}'::uuid[]);

  IF p_mood_key = 'quiet_side' THEN
    v_saat_min := 0; v_saat_max := 23; v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal'];
  ELSIF p_mood_key = 'locked_in' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop'];
  ELSIF p_mood_key = 'no_limit' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap'];
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    v_saat_min := 0; v_saat_max := 23; v_love := true;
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

  -- ── `your_day` — saat/enerji/etiket kısıtı YOK (tanımı gereği) ──────────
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
      SELECT pe.track_id, count(*)::bigint AS calma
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
      GROUP BY pe.track_id HAVING count(*) >= 8
    ),
    eskiden_sevilen AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 5 AND max(pe.played_at) < now() - interval '90 days'
    ),
    kontrollu_kesif AS (
      SELECT t.artists[1] AS sanatci
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    havuz AS (
      SELECT r.track_id, 3.0 AS agirlik, r.calma FROM recent_30gun r
      UNION ALL SELECT c.track_id, 2.0, c.calma FROM core_taste c
      UNION ALL SELECT e.track_id, 1.2, e.calma FROM eskiden_sevilen e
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
      FROM havuz h GROUP BY h.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id,
        b.toplam_skor
          * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
          * (CASE WHEN t.id = ANY(v_onay) THEN 1.45 ELSE 1.0 END) AS toplam_skor,
        (t.id = ANY(v_onay)) AS onayli,
        row_number() OVER (PARTITION BY t.artists[1]
          ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, b.toplam_skor DESC) AS artist_rn
      FROM birlesik b
      JOIN tracks t ON t.id = b.track_id
      LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
      WHERE NOT (t.id = ANY(v_gizli))
    ),
    siralanmis AS (
      SELECT p.*,
        CASE WHEN p.onayli
             THEN row_number() OVER (PARTITION BY p.onayli ORDER BY p.toplam_skor DESC)
             END AS onay_rn
      FROM puanli p
      WHERE p.artist_rn <= 3 OR p.onayli
    )
    SELECT s.id, s.title, s.sanatci, s.album, s.image_url, 0::bigint,
           round(s.toplam_skor::numeric, 2), s.spotify_id
    FROM siralanmis s
    ORDER BY
      (CASE WHEN s.onay_rn IS NOT NULL
              AND s.onay_rn <= ceil(GREATEST(p_limit, 1) * 0.7) THEN 0 ELSE 1 END),
      s.toplam_skor DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── Genel dal (saat/tür + enrichment + pencere yoğunluğu) ───────────────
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
      -- 🔴 0329: pencere ORANININ paydası. Mutlak sayı popülerliği ölçer,
      -- oran "bu saatin parçası olmayı" ölçer; komşu mood'ları ayıran sinyal bu.
      count(*)::bigint AS toplam_calma,
      avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
    FROM play_events pe JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  zengin AS (
    SELECT mp.track_id,
      coalesce(pe.energy_character, ae.energy_character) AS enerji,
      public.mood_kanonik_etiketler(
        coalesce(pe.moods, ae.moods, '{}') || coalesce(pe.vibe, ae.vibe, '{}')) AS kanonik,
      coalesce(pe.language, ae.language) AS dil,
      coalesce(pe.confidence_score, ae.confidence_score) AS guven,
      (pe.item_id IS NOT NULL OR ae.item_id IS NOT NULL) AS var
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN public.catalog_ai_enrichment pe
      ON pe.item_type = 'track' AND pe.item_id = public.catalog_item_id('track', t.spotify_id)
    LEFT JOIN public.catalog_ai_enrichment ae
      ON ae.item_type = 'artist' AND array_length(t.artists, 1) > 0
     AND ae.item_id = public.catalog_item_id('artist', t.artists[1])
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
             ELSE 0.8
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_no_limit THEN 1.0 + least(mp.mood_calma::numeric / 10.0, 1.0) ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
        * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
        -- 🔴 0329 PENCERE YOĞUNLUĞU. 0-23 pencereli mood'larda oran = 1 → etkisiz.
        * (0.45 + 0.55 * (mp.mood_calma::numeric / greatest(mp.toplam_calma, 1)))
        * (CASE
             WHEN z.enerji IS NULL THEN 1.0
             WHEN z.enerji = ANY(v_tanim.energy_ideal) THEN 1.35
             ELSE 1.0
           END)
        * (1.0 + 0.18 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.pozitif_tags)), 1), 0), 3))
        * greatest(0.25, 1.0 - 0.28 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.negatif_tags)), 1), 0), 3))
        * (CASE WHEN coalesce(z.var, false) THEN 1.0 ELSE 0.6 END)
        * (CASE WHEN z.guven IS NOT NULL AND z.guven < 0.5 THEN 0.85 ELSE 1.0 END)
        * (CASE
             WHEN v_tanim.enstrumantal = 'none' THEN 1.0
             WHEN z.dil IS NULL THEN 1.0
             WHEN lower(z.dil) LIKE 'instrumental%' THEN 1.5
             ELSE 0.55
           END)
        * (CASE WHEN t.id = ANY(v_onay) THEN 1.45 ELSE 1.0 END)
      )::numeric, 2) AS score,
      (t.id = ANY(v_onay)) AS onayli,
      row_number() OVER (PARTITION BY t.artists[1]
        ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN zengin z ON z.track_id = mp.track_id
    LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
    WHERE mp.mood_calma > 0
      AND NOT (t.id = ANY(v_gizli))
      AND (NOT v_enerji_kisit OR z.enerji IS NULL OR z.enerji = ANY(v_tanim.energy_allow)
           OR t.id = ANY(v_onay))
      AND (
        (v_sad AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (v_love AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'love') > 0))
        OR (NOT v_sad AND NOT v_love AND t.genres && v_genres)
        OR (z.kanonik && v_tanim.pozitif_tags)
        OR t.id = ANY(v_onay)
      )
  ),
  siralanmis AS (
    SELECT p.*,
      CASE WHEN p.onayli
           THEN row_number() OVER (PARTITION BY p.onayli ORDER BY p.score DESC)
           END AS onay_rn
    FROM puanli p
    WHERE p.artist_rn <= 3 OR p.onayli
  )
  SELECT s.id, s.title, s.sanatci, s.album, s.image_url, s.mood_calma, s.score, s.spotify_id
  FROM siralanmis s
  ORDER BY
    (CASE WHEN s.onay_rn IS NOT NULL
            AND s.onay_rn <= ceil(GREATEST(p_limit, 1) * 0.7) THEN 0 ELSE 1 END),
    s.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0329 — Saat penceresi YOĞUNLUĞU skora girdi (0.45 + 0.55 × oran). Komşu '
  'mood ayrımı için: dusk ∩ nocturne %56 ölçülmüştü. 0-23 pencereli '
  'mood''larda etkisiz (oran her zaman 1).';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — komşu mood örtüşmesi GERÇEKTEN düştü mü?
-- Eşik ölçümden geliyor: 0326 sonrası dusk ∩ nocturne = 28/50.
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_ortak int;
  v_dusk int;
  v_noct int;
BEGIN
  SELECT pe.user_id INTO v_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0329 nobetci ATLANDI: gercek kullanici yok';
    RETURN;
  END IF;

  SELECT count(*) INTO v_dusk FROM public.mood_playlist(v_user, 'dusk', 50);
  SELECT count(*) INTO v_noct FROM public.mood_playlist(v_user, 'nocturne', 50);

  SELECT count(*) INTO v_ortak
  FROM public.mood_playlist(v_user, 'dusk', 50) d
  WHERE d.track_id IN (SELECT n.track_id FROM public.mood_playlist(v_user, 'nocturne', 50) n);

  RAISE NOTICE '0329 nobetci: dusk=% nocturne=% ortak=% (0326 sonrasi 28 idi)',
    v_dusk, v_noct, v_ortak;

  IF v_dusk < 50 OR v_noct < 50 THEN
    RAISE EXCEPTION '0329 KIRIK: pencere yogunlugu havuzu kucultmus (dusk=% nocturne=%)', v_dusk, v_noct;
  END IF;

  IF v_ortak >= 28 THEN
    RAISE EXCEPTION '0329 ETKISIZ: ortak parca %, 28''in altina inmedi — degisiklik '
                    'kaliteyi artirmadigi icin PRODUCTION''A ALINMAMALI', v_ortak;
  END IF;
END;
$$;
