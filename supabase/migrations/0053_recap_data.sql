-- ============================================================
-- 0053 — Recap Veri Altyapısı (FAZ RECAP-R1)
--
-- Karar (2026-07-09): Recap modülü 6 alt-faza bölündü. R1 = veri altyapısı.
-- Envanter: user_export_signals + account_data_parser ZATEN canlıda (0005).
-- liked_songs_events (1.698) + play_events (124K) dolu. Asıl eksik: recaps tablosu.
-- Hesaplama Postgres RPC'de (taste_runner deseni), worker cron tetikler.
--
-- Bu migration:
--   1. recaps tablosu (spec §9) + RLS
--   2. build_recap RPC — play_events+tracks'ten payload v1 üretir → upsert
--   3. get_latest_monthly_recap / get_latest_yearly_recap / list_recaps (okuma)
--   4. get_user_export_signals (mevcut user_export_signals okuma)
--
-- KURULMAYAN (YAGNI): user_identity_signals (=mevcut user_export_signals),
--   user_library_gap (liked_songs_events + play_events'ten RPC ile türetilebilir).
-- Persona/anlatı/füzyon başlık R2'ye bırakıldı; R1 payload'ı ham+temel agregasyon.
-- ============================================================

-- ── recaps tablosu (rosso-recap-module §9) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.recaps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_type     VARCHAR(10) NOT NULL CHECK (period_type IN ('month', 'year')),
  period_label    VARCHAR(50) NOT NULL,        -- 'Mayıs 2026', '2025'
  period_start    DATE NOT NULL,
  period_end      DATE NOT NULL,
  status          VARCHAR(10) NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'frozen')),
  payload         JSONB NOT NULL,
  schema_version  INT NOT NULL DEFAULT 1,
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_type, period_label)
);

CREATE INDEX IF NOT EXISTS idx_recaps_user_type_generated
  ON public.recaps (user_id, period_type, generated_at DESC);

ALTER TABLE public.recaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi recaps gorebilir" ON public.recaps;
CREATE POLICY "Kullanici kendi recaps gorebilir"
  ON public.recaps FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role recaps yazabilir" ON public.recaps;
CREATE POLICY "Service role recaps yazabilir"
  ON public.recaps FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ── build_recap — dönem payload'ı üret ve upsert et ─────────────────────────
-- play_events (dönem filtreli) → tracks JOIN → toplam dk, top5 şarkı/sanatçı,
-- tür dağılımı (ms_played ağırlıklı unnest), saatlik dağılım (Europe/Istanbul).
-- SECURITY DEFINER + IDOR guard. Worker service_role ile çağırır.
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
  v_end_ts        timestamptz := (p_period_end + 1)::timestamptz;  -- exclusive üst sınır
  v_total_minutes int;
  v_track_count   int;
  v_artist_count  int;
  v_top_tracks    jsonb;
  v_top_artists   jsonb;
  v_genres        jsonb;
  v_hourly        jsonb;
  v_payload       jsonb;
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

  -- Toplam dinleme (dk) + benzersiz şarkı/sanatçı sayısı
  SELECT
    COALESCE(round(sum(pe.ms_played) / 60000.0)::int, 0),
    COUNT(DISTINCT pe.track_id)
  INTO v_total_minutes, v_track_count
  FROM public.play_events pe
  WHERE pe.user_id = p_user_id
    AND pe.played_at >= v_start_ts
    AND pe.played_at <  v_end_ts;

  -- Top 5 şarkı (dinleme süresine göre)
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

  -- Top 5 sanatçı (dinleme süresine göre; artists[1] baz)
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

  -- Tür dağılımı (tracks.genres unnest, ms_played ağırlıklı — ilk 8)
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

  -- Saatlik dağılım (0-23, Europe/Istanbul) — 24 elemanlı dizi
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

  v_payload := jsonb_build_object(
    'total_minutes',      v_total_minutes,
    'track_count',        v_track_count,
    'artist_count',       v_artist_count,
    'top_tracks',         v_top_tracks,
    'top_artists',        v_top_artists,
    'genre_distribution', v_genres,
    'hourly',             v_hourly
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

-- ── Okuma RPC'leri ──────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_latest_monthly_recap(p_user_id uuid)
RETURNS SETOF public.recaps
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT * FROM public.recaps
  WHERE user_id = p_user_id
    AND period_type = 'month'
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
  ORDER BY period_end DESC, generated_at DESC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_latest_yearly_recap(p_user_id uuid)
RETURNS SETOF public.recaps
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT * FROM public.recaps
  WHERE user_id = p_user_id
    AND period_type = 'year'
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
  ORDER BY period_end DESC, generated_at DESC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.list_recaps(p_user_id uuid, p_period_type text)
RETURNS TABLE (
  id           uuid,
  period_type  text,
  period_label text,
  period_start date,
  period_end   date,
  status       text,
  generated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT r.id, r.period_type::text, r.period_label, r.period_start, r.period_end,
         r.status::text, r.generated_at
  FROM public.recaps r
  WHERE r.user_id = p_user_id
    AND r.period_type = p_period_type
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
  ORDER BY r.period_end DESC, r.generated_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_user_export_signals(p_user_id uuid)
RETURNS TABLE (
  signal_source text,
  signal_data   jsonb,
  imported_at   timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT s.signal_source, s.signal_data, s.imported_at
  FROM public.user_export_signals s
  WHERE s.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
  ORDER BY s.imported_at DESC NULLS LAST;
$$;

-- ── Yetkiler ────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.build_recap(uuid, text, date, date, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_latest_monthly_recap(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_latest_yearly_recap(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_recaps(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_export_signals(uuid) TO authenticated, service_role;
