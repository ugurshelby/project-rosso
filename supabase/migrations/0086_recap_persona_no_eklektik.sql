-- ============================================================
-- 0086_recap_persona_no_eklektik.sql
-- "Eklektik Ayı/Yılı" kök neden düzeltmesi (Efendim şikayeti, 2026-07-14).
-- Otorite: docs/plans/active/recap-journey-buyuk-revizyon-plani.md §2, §0 Karar #10
--
-- Sorun: entropy (Shannon çeşitlilik) yüksek bir kullanıcıda AY AY / YIL YIL
-- hep aynı "Eklektik" etiketi çıkıyordu — entropy davranışsal bir özellik,
-- kısa vadede pek değişmez. Ayrıca "Eklektik" jenerik/AI-dashboard dili.
--
-- Çözüm: yüksek entropili dönemde tek statik kelime yerine, DOMINANT +
-- İKİNCİL türün ikisini de kullanan bir başlık kurulur (örn. "Pop-Rock Ayı").
-- Bu hem daha kullanıcı-dostu hem de ay/yıl değiştikçe DOĞAL olarak
-- çeşitlenir (dominant/ikincil tür çifti nadiren birebir aynı kalır).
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
  v_secondary_genre  text;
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

  SELECT COUNT(*) INTO v_artist_count FROM jsonb_array_elements(v_top_artists);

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
  -- Dönemin dominant + ikincil türü (tür dağılımının ilk ikisi)
  v_dominant_genre  := lower(coalesce(v_genres->0->>'genre', ''));
  v_secondary_genre := lower(coalesce(v_genres->1->>'genre', ''));

  -- Taste profili sinyalleri (yoksa nötr varsayılan)
  SELECT entropy, is_night_owl, peak_hour, exploration_rate, mainstream_ness
  INTO v_entropy, v_is_night_owl, v_peak_hour, v_exploration, v_mainstream
  FROM public.user_taste_profile
  WHERE user_id = p_user_id;

  -- Temporal öneki
  v_temporal := CASE
    WHEN v_is_night_owl IS TRUE THEN 'Uykusuz'
    WHEN v_peak_hour IS NOT NULL AND v_peak_hour < 7 THEN 'Şafak'
    ELSE ''
  END;

  -- Tür→Türkçe etiket eşlemesi (yardımcı, iki kez kullanılacak — dominant+ikincil)
  -- NOT: PL/pgSQL'de local fonksiyon yok, CASE bloğu iki kez yazılır.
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

  -- Yüksek entropi (>=2.0): "Eklektik" YERİNE dominant+ikincil tür çifti.
  -- Bu ay/yıl değiştikçe DOĞAL çeşitlenir (statik tek kelime tekrarı biter).
  IF v_entropy IS NOT NULL AND v_entropy >= 2.0 AND v_secondary_genre <> '' THEN
    v_genre_label := v_genre_label || '-' || (CASE
      WHEN v_secondary_genre IN ('hip-hop','rap','underground hip-hop','pop rap','jazz rap') THEN 'Hip-Hop'
      WHEN v_secondary_genre IN ('trap','drill') THEN 'Trap'
      WHEN v_secondary_genre = 'pop' OR v_secondary_genre LIKE '%pop%' THEN 'Pop'
      WHEN v_secondary_genre IN ('rock','hard rock','garage rock','post-rock') THEN 'Rock'
      WHEN v_secondary_genre IN ('alternatif','alternative','alternative rock') THEN 'Alternatif'
      WHEN v_secondary_genre IN ('indie rock','indie pop','indie') THEN 'Indie'
      WHEN v_secondary_genre IN ('elektronik','electronic','downtempo','ambient') THEN 'Elektronik'
      WHEN v_secondary_genre IN ('metal','metalcore') THEN 'Metal'
      WHEN v_secondary_genre IN ('klasik','classical','instrumental','film müzikleri') THEN 'Klasik'
      WHEN v_secondary_genre IN ('jazz','soul','r&b') THEN 'Soul'
      WHEN v_secondary_genre = 'folk' THEN 'Folk'
      WHEN v_secondary_genre = 'reggae' THEN 'Reggae'
      ELSE initcap(v_secondary_genre)
    END);
  END IF;

  v_period_word := CASE p_period_type WHEN 'month' THEN 'Ayı' ELSE 'Yılı' END;

  -- Tür etiketi yoksa (veri yok) 'Sessiz' sıfatıyla anlamlı başlık kur;
  -- aksi halde temporal boşsa yalnız tür + dönem.
  IF v_genre_label IS NULL OR v_genre_label = '' THEN
    v_fusion_title := 'Sessiz ' || v_period_word;
  ELSE
    v_fusion_title := btrim(
      concat_ws(' ', NULLIF(v_temporal, ''), v_genre_label, v_period_word)
    );
  END IF;

  -- Identity kelimeleri (§4 matrisi, max 3, İlke 1 uyumlu)
  -- Eşikler canlı dağılıma kalibreli: exploration 0.09–0.58, mainstream 0.33–0.67,
  -- entropy Shannon 0.35–~3.5.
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
    -- Karar #17 (plan §0): "Sadık Dinleyici" jenerik bulundu, "Derin Arşivci" ile değiştirildi.
    v_identity := array_append(v_identity, 'Derin Arşivci');
  END IF;
  v_identity := v_identity[1:3];

  -- Çerçeve cümlesi (§2.2 [ÇERÇEVE]): dakika → insani gün çevirisi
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

  v_payload := jsonb_build_object(
    'total_minutes',      v_total_minutes,
    'track_count',        v_track_count,
    'artist_count',       v_artist_count,
    'top_tracks',         v_top_tracks,
    'top_artists',        v_top_artists,
    'genre_distribution', v_genres,
    'hourly',             v_hourly,
    'persona',            v_persona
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

COMMENT ON FUNCTION public.build_recap IS
  'Recap üretimi (0054) + persona motoru güncellemesi (0086, 2026-07-14): yüksek entropili dönemlerde statik "Eklektik" yerine dominant+ikincil tür çifti (örn. "Pop-Rock Ayı") — ay/yıl değiştikçe doğal çeşitlenir, tekrar hissi azalır.';
