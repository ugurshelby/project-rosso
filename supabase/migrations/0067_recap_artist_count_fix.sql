-- ============================================================
-- 0067 — build_recap: artist_count GERÇEK sayıyı versin (+ recap kartları için sinyaller)
--
-- BULGU (canlı veriyle kanıtlandı, 2026-07-11):
--   payload.artist_count her recap'te 5 çıkıyordu. Sebep: 0053/0054'teki
--     SELECT COUNT(*) INTO v_artist_count FROM jsonb_array_elements(v_top_artists);
--   satırı, "top artists" listesinin UZUNLUĞUNU sayıyordu — o liste zaten LIMIT 5.
--   Yani sayılan şey sanatçı sayısı değil, listenin boyuydu.
--
--   Efendim'in 2025 yıllık recap'i: payload 5 diyordu, GERÇEK sayı 809.
--   Kullanıcı "29.367 dakika, 5 sanatçı" diye bir kutlama görüyordu — sayı yanlış
--   olduğu için kutlama da anlamsızdı.
--
-- DÜZELTME:
--   v_artist_count artık track_count ile aynı biçimde, dönemin play_events'inden
--   COUNT(DISTINCT tr.artists[1]) ile hesaplanıyor.
--
-- EK ALANLAR (recap kartlarının veriyi göstermek için ihtiyaç duyduğu, hâlihazırda
-- hesaplanan ama payload'a yazılmayan sinyaller — yeni sorgu maliyeti YOK):
--   dominant_genre_share : baskın türün toplam tür ağırlığına oranı (0–1).
--                          Kart "her N şarkıdan biri" ifadesini bundan türetir;
--                          şimdiye kadar bunu client'ta yeniden hesaplıyordu.
--   peak_hour            : hourly[] dizisinin zirvesi (0–23). Gün ritmi kartı için.
--
-- Geriye dönük uyum: payload'a alan EKLENİYOR, hiçbir alan kaldırılmıyor/değişmiyor.
-- Eski recap'ler yeni alanları taşımaz → okuma katmanı optional tipliyor.
--
-- Not: mevcut recap satırları bu düzeltmeden ETKİLENMEZ (payload donmuş).
-- Yeniden üretim aşağıda, dosyanın sonunda, ayrı bir adımda yapılır.
-- ============================================================

CREATE OR REPLACE FUNCTION public.build_recap(
  p_user_id      uuid,
  p_period_type  text,
  p_period_start date,
  p_period_end   date,
  p_period_label text,
  p_status       text DEFAULT 'live'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recap_id      uuid;
  v_start_ts      timestamptz := p_period_start::timestamptz;
  v_end_ts        timestamptz := (p_period_end + 1)::timestamptz;
  v_total_minutes int;
  v_track_count   int;
  v_artist_count  int;
  v_top_tracks    jsonb;
  v_top_artists   jsonb;
  v_genres        jsonb;
  v_hourly        jsonb;
  v_payload       jsonb;
  -- persona
  v_dominant_genre   text;
  v_entropy          numeric;
  v_is_night_owl     boolean;
  v_peak_hour        int;
  v_exploration      numeric;
  v_mainstream       numeric;
  v_temporal         text;
  v_genre_label      text;
  v_period_word      text;
  v_fusion_title     text;
  v_identity         text[] := ARRAY[]::text[];
  v_frame            text;
  v_days             int;
  v_persona          jsonb;
  -- 0067: kart sinyalleri
  v_genre_total      numeric;
  v_genre_share      numeric;
  v_hourly_peak      int;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF p_period_type NOT IN ('month', 'year') THEN
    RAISE EXCEPTION 'invalid period_type: %', p_period_type;
  END IF;
  IF p_status NOT IN ('live', 'frozen') THEN
    RAISE EXCEPTION 'invalid status: %', p_status;
  END IF;

  SELECT
    COALESCE(round(sum(pe.ms_played) / 60000.0)::int, 0),
    COUNT(DISTINCT pe.track_id)
  INTO v_total_minutes, v_track_count
  FROM public.play_events pe
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= v_start_ts
    AND pe.played_at <  v_end_ts;

  -- 0067 DÜZELTME: gerçek benzersiz sanatçı sayısı.
  -- (Eskiden top-5 listesinin uzunluğu sayılıyordu → her zaman ≤5.)
  SELECT COUNT(DISTINCT tr.artists[1])
  INTO v_artist_count
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= v_start_ts
    AND pe.played_at <  v_end_ts
    AND array_length(tr.artists, 1) > 0;

  v_artist_count := COALESCE(v_artist_count, 0);

  SELECT COALESCE(jsonb_agg(t ORDER BY t.rank), '[]'::jsonb) INTO v_top_tracks
  FROM (
    SELECT
      row_number() OVER (ORDER BY sum(pe.ms_played) DESC) AS rank,
      pe.track_id,
      tr.title,
      (CASE WHEN array_length(tr.artists, 1) > 0 THEN tr.artists[1] ELSE NULL END) AS artist
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= v_start_ts
      AND pe.played_at <  v_end_ts
    GROUP BY pe.track_id, tr.title, tr.artists
    ORDER BY sum(pe.ms_played) DESC
    LIMIT 5
  ) t;

  SELECT COALESCE(jsonb_agg(a ORDER BY a.rank), '[]'::jsonb) INTO v_top_artists
  FROM (
    SELECT
      row_number() OVER (ORDER BY sum(pe.ms_played) DESC) AS rank,
      tr.artists[1] AS name
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= v_start_ts
      AND pe.played_at <  v_end_ts
      AND array_length(tr.artists, 1) > 0
    GROUP BY tr.artists[1]
    ORDER BY sum(pe.ms_played) DESC
    LIMIT 5
  ) a;

  SELECT COALESCE(jsonb_agg(g ORDER BY g.weight DESC), '[]'::jsonb) INTO v_genres
  FROM (
    SELECT
      lower(genre) AS genre,
      round(sum(pe.ms_played) / 60000.0)::int AS weight
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    CROSS JOIN LATERAL unnest(tr.genres) AS genre
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= v_start_ts
      AND pe.played_at <  v_end_ts
      AND tr.genres IS NOT NULL
      AND genre IS NOT NULL
      AND btrim(genre) <> ''
    GROUP BY lower(genre)
    ORDER BY sum(pe.ms_played) DESC
    LIMIT 8
  ) g;

  SELECT COALESCE(jsonb_agg(COALESCE(h.mins, 0) ORDER BY hours.hr), '[]'::jsonb) INTO v_hourly
  FROM generate_series(0, 23) AS hours(hr)
  LEFT JOIN (
    SELECT
      extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS hr,
      round(sum(pe.ms_played) / 60000.0)::int AS mins
    FROM public.play_events pe
    WHERE pe.user_id = p_user_id
      AND pe.played_at >= v_start_ts
      AND pe.played_at <  v_end_ts
    GROUP BY 1
  ) h ON h.hr = hours.hr;

  -- ── PERSONA (deterministik, §4) ───────────────────────────────────────────
  v_dominant_genre := lower(coalesce(v_genres->0->>'genre', ''));

  SELECT entropy, is_night_owl, peak_hour, exploration_rate, mainstream_ness
  INTO v_entropy, v_is_night_owl, v_peak_hour, v_exploration, v_mainstream
  FROM public.user_taste_profile
  WHERE user_id = p_user_id;

  v_temporal := CASE
    WHEN v_is_night_owl IS TRUE THEN 'Uykusuz'
    WHEN v_peak_hour IS NOT NULL AND v_peak_hour < 7 THEN 'Şafak'
    ELSE ''
  END;

  -- Tür etiketi: yüksek entropi → Eklektik; aksi halde tür→Türkçe etiket (§10.5)
  -- NOT: entropy Shannon (0.35–~3.5 canlı aralık), 0-1 değil. Eşikler dağılıma kalibreli.
  IF v_entropy IS NOT NULL AND v_entropy >= 2.0 THEN
    v_genre_label := 'Eklektik';
  ELSE
    v_genre_label := CASE
      WHEN v_dominant_genre IN ('hip-hop','rap','underground hip-hop','pop rap','jazz rap') THEN 'Hip-Hop'
      WHEN v_dominant_genre IN ('trap','drill') THEN 'Trap'
      WHEN v_dominant_genre = 'pop' OR v_dominant_genre LIKE '%pop%' THEN 'Pop'
      WHEN v_dominant_genre IN ('rock','hard rock','garage rock','post-rock') THEN 'Rock'
      WHEN v_dominant_genre IN ('alternatif','alternative','alternative rock') THEN 'Alternatif'
      WHEN v_dominant_genre IN ('indie rock','indie pop','indie') THEN 'Indie'
      WHEN v_dominant_genre IN ('elektronik','electronic','downtempo','ambient') THEN 'Elektronik'
      WHEN v_dominant_genre IN ('metal','metalcore') THEN 'Metal'
      WHEN v_dominant_genre IN ('klasik','classical','instrumental','film müzikleri') THEN 'Klasik'
      WHEN v_dominant_genre IN ('jazz','soul','r&b') THEN 'Soul'
      WHEN v_dominant_genre = 'folk' THEN 'Folk'
      WHEN v_dominant_genre = 'reggae' THEN 'Reggae'
      WHEN v_dominant_genre = '' THEN ''
      ELSE initcap(v_dominant_genre)
    END;
  END IF;

  v_period_word := CASE p_period_type WHEN 'month' THEN 'Ayı' ELSE 'Yılı' END;

  IF v_genre_label IS NULL OR v_genre_label = '' THEN
    v_fusion_title := 'Sessiz ' || v_period_word;
  ELSE
    v_fusion_title := btrim(
      concat_ws(' ', NULLIF(v_temporal, ''), v_genre_label, v_period_word)
    );
  END IF;

  IF v_exploration IS NOT NULL AND v_exploration >= 0.45
     AND v_entropy IS NOT NULL AND v_entropy >= 1.5 THEN
    v_identity := array_append(v_identity, 'Erken Keşifçi');
  END IF;
  IF v_mainstream IS NOT NULL AND v_mainstream <= 0.40 THEN
    v_identity := array_append(v_identity, 'Yeraltı Avcısı');
  END IF;
  IF v_entropy IS NOT NULL AND v_entropy <= 0.6 THEN
    v_identity := array_append(v_identity, 'Odaklı Dinleyici');
  END IF;
  IF v_is_night_owl IS TRUE THEN
    v_identity := array_append(v_identity, 'Gece Kuşu');
  END IF;
  IF v_exploration IS NOT NULL AND v_exploration <= 0.15 THEN
    v_identity := array_append(v_identity, 'Sadık Dinleyici');
  END IF;
  v_identity := v_identity[1:3];

  v_days := round(v_total_minutes / 1440.0)::int;
  v_frame := CASE
    WHEN v_total_minutes = 0 THEN 'Bu dönem sessiz geçti.'
    WHEN v_days >= 1 THEN format('%s dakika — yaklaşık %s tam gün müzik.', v_total_minutes, v_days)
    ELSE format('%s dakika müzik.', v_total_minutes)
  END;

  v_persona := jsonb_build_object(
    'fusion_title',   v_fusion_title,
    'identity_words', to_jsonb(v_identity),
    'frame_sentence', v_frame
  );

  -- ── 0067: kart sinyalleri (yeni sorgu yok, mevcut jsonb'lerden türetilir) ──
  SELECT COALESCE(sum((e->>'weight')::numeric), 0)
  INTO v_genre_total
  FROM jsonb_array_elements(v_genres) AS e;

  v_genre_share := CASE
    WHEN v_genre_total > 0
      THEN round((COALESCE((v_genres->0->>'weight')::numeric, 0) / v_genre_total), 4)
    ELSE NULL
  END;

  -- hourly dizisinin zirve indeksi (0–23). Tümü 0 ise NULL (ritim çizilmez).
  SELECT idx - 1
  INTO v_hourly_peak
  FROM jsonb_array_elements(v_hourly) WITH ORDINALITY AS h(val, idx)
  WHERE (val)::int > 0
  ORDER BY (val)::int DESC, idx
  LIMIT 1;

  v_payload := jsonb_build_object(
    'total_minutes',        v_total_minutes,
    'track_count',          v_track_count,
    'artist_count',         v_artist_count,
    'top_tracks',           v_top_tracks,
    'top_artists',          v_top_artists,
    'genre_distribution',   v_genres,
    'hourly',               v_hourly,
    'persona',              v_persona,
    'dominant_genre_share', v_genre_share,
    'peak_hour',            v_hourly_peak
  );

  INSERT INTO public.recaps (
    user_id, period_type, period_label, period_start, period_end,
    status, payload, schema_version, generated_at
  )
  VALUES (
    p_user_id, p_period_type, p_period_label, p_period_start, p_period_end,
    p_status, v_payload, 1, now()
  )
  ON CONFLICT (user_id, period_type, period_label)
  DO UPDATE SET
    payload      = EXCLUDED.payload,
    status       = EXCLUDED.status,
    period_start = EXCLUDED.period_start,
    period_end   = EXCLUDED.period_end,
    generated_at = now()
  RETURNING id INTO v_recap_id;

  RETURN v_recap_id;
END;
$$;

-- ── Mevcut recap'leri yeniden üret ────────────────────────────────────────────
-- payload donmuş olduğu için düzeltme kendiliğinden geriye işlemez. Var olan her
-- recap'i kendi dönem sınırlarıyla yeniden kurarız (build_recap upsert yapar).
-- 'frozen' statüsü korunur — sadece payload tazelenir.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT user_id, period_type, period_start, period_end, period_label, status
    FROM public.recaps
    ORDER BY period_start
  LOOP
    PERFORM public.build_recap(
      r.user_id, r.period_type, r.period_start, r.period_end, r.period_label, r.status
    );
  END LOOP;
END;
$$;
