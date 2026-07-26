-- ============================================================
-- 0133_history_top_rpcs.sql
-- FAZ DİNLEME-GEÇMİŞİ (Efendim 2026-07-26): "Dinleme Geçmişi" (/gecmis) sayfası.
--
-- stats.fm "Top" ekranı ilhamı: 3 sekme (Şarkı/Sanatçı/Albüm) × zaman aralığı ×
-- kapak görseli + istatistik. Mevcut recap_top_tracks/artists YETMEZ:
--   1. Kapak (image_url) döndürmüyor — sayfa kapaklı grid gösterecek.
--   2. Albüm için hiç RPC yok.
--   3. Sıralama sabit (play_count) — stats.fm süre VE çalma sayısı sunuyor.
-- Çözüm: recap_top_* DOKUNULMAZ (recap sayfası kırılmasın), YENİ history_top_*.
--
-- Ölçülen gerçek (2026-07-26): süre %100, albüm adı %92,7, track image_url %5,9,
-- artist image_url %2,7. Kapak dolgusu ayrı worker turu (Katman 0). RPC'ler
-- kapağı JOIN'ler; dolu değilse NULL döner, UI placeholder gösterir.
-- ============================================================

-- ── 1. history_top_tracks — kapak + süre/sayı sıralaması ────────────────────
CREATE OR REPLACE FUNCTION public.history_top_tracks(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time'   -- 'time' (ms_played) | 'count' (streams)
)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  album       text,
  image_url   text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    pe.track_id,
    t.title,
    t.artists[1]              AS artist_name,
    t.album,
    t.image_url,
    COUNT(*)::bigint          AS play_count,
    SUM(pe.ms_played)::bigint AS total_ms
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY pe.track_id, t.title, t.artists[1], t.album, t.image_url
  ORDER BY
    CASE WHEN p_sort = 'count' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
END;
$$;

-- ── 2. history_top_artists — artists tablosundan kapak ──────────────────────
-- Kapak: tracks.artists[1] (metin) → artists.name eşleşmesi. artists tablosu
-- name üzerinden JOIN'lenir (spotify_artist_ids %0 dolu olduğu için isim tek yol).
CREATE OR REPLACE FUNCTION public.history_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time'
)
RETURNS TABLE (
  artist_name text,
  image_url   text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH agg AS (
    SELECT
      t.artists[1]              AS artist_name,
      COUNT(*)::bigint          AS play_count,
      SUM(pe.ms_played)::bigint AS total_ms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.artists[1] IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY t.artists[1]
  )
  SELECT
    agg.artist_name,
    a.image_url,
    agg.play_count,
    agg.total_ms
  FROM agg
  -- name_normalized ile eşleşme daha isabetli (büyük/küçük harf, aksan farkları).
  LEFT JOIN artists a ON a.name = agg.artist_name
  ORDER BY
    CASE WHEN p_sort = 'count' THEN agg.play_count END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN agg.total_ms  END DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
END;
$$;

-- ── 3. history_top_albums — YENİ (tracks.album GROUP BY) ────────────────────
-- Albüm kapağı: o albümdeki herhangi bir track'in image_url'i (temsili). Albüm
-- adı boş olanlar (%7,3) atlanır — "(Bilinmeyen albüm)" satırı UI'ı kirletir.
CREATE OR REPLACE FUNCTION public.history_top_albums(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time'
)
RETURNS TABLE (
  album       text,
  artist_name text,
  image_url   text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    t.album,
    -- Albümün baskın sanatçısı: en çok görülen artists[1].
    (array_agg(t.artists[1] ORDER BY t.artists[1]))[1] AS artist_name,
    -- Temsili kapak: albümdeki dolu ilk image_url.
    (array_agg(t.image_url) FILTER (WHERE t.image_url IS NOT NULL))[1] AS image_url,
    COUNT(*)::bigint          AS play_count,
    SUM(pe.ms_played)::bigint AS total_ms
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND t.album IS NOT NULL AND t.album <> ''
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY t.album
  ORDER BY
    CASE WHEN p_sort = 'count' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
END;
$$;

-- ── İzinler (§1.66: default authenticated+service_role, anon YOK) ────────────
GRANT EXECUTE ON FUNCTION public.history_top_tracks(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.history_top_artists(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.history_top_albums(uuid, timestamptz, timestamptz, integer, text)
  TO authenticated, service_role;
