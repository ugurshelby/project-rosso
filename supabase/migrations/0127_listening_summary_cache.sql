-- ============================================================
-- 0127_listening_summary_cache.sql
-- P0 performans: "Tüm Zamanlar" özet sorgusu materyalize edilir.
--
-- Kök neden (2026-07-24 canlı ölçüm, dashboard-performans-olcumu-2026-07-20.md):
--   recap_listening_summary('user', NULL, now())  =  cold 7.066 ms / 247K buffer.
--   Sebep: total_artists için 124K play_event'i tracks'e JOIN + COUNT(DISTINCT)
--   üzerinde 87K satır sıralama. Yıllık/aylık zaten hızlı (buffer 76× az) —
--   yangının TEK kaynağı alltime.
--
-- Çözüm (§1.7 v1 = en basit çalışan hal): yalnız ALLTIME özetini kullanıcı
--   başına 1 satır olarak sakla, cron ile tazele. Okuma ~1 ms olur.
--   week/month/year'a DOKUNULMAZ — canlı hesaplanmaya devam eder.
-- ============================================================

-- ── 1. Cache tablosu (kullanıcı başına 1 satır) ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_listening_summary_cache (
  user_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  total_ms       bigint      NOT NULL DEFAULT 0,
  total_tracks   bigint      NOT NULL DEFAULT 0,
  total_artists  bigint      NOT NULL DEFAULT 0,
  refreshed_at   timestamptz NOT NULL DEFAULT now()
);

-- RLS: yalnız service_role yazar; okuma RPC (SECURITY DEFINER) üzerinden.
ALTER TABLE public.user_listening_summary_cache ENABLE ROW LEVEL SECURITY;
-- (policy yok → anon/authenticated doğrudan erişemez; tüm erişim RPC'den)

-- ── 2. Tazeleme RPC'si (ağır sorgu BURADA, sadece cron/refresh anında) ──────
CREATE OR REPLACE FUNCTION public.refresh_listening_summary_cache(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Yalnız service_role ya da kullanıcının kendisi tetikleyebilir.
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.user_listening_summary_cache
    (user_id, total_ms, total_tracks, total_artists, refreshed_at)
  SELECT
    p_user_id,
    COALESCE(SUM(pe.ms_played), 0)::bigint,
    COUNT(DISTINCT pe.track_id)::bigint,
    COUNT(DISTINCT t.artists[1])::bigint,
    now()
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
  ON CONFLICT (user_id) DO UPDATE SET
    total_ms      = EXCLUDED.total_ms,
    total_tracks  = EXCLUDED.total_tracks,
    total_artists = EXCLUDED.total_artists,
    refreshed_at  = EXCLUDED.refreshed_at;
END;
$$;

-- ── 3. Okuma RPC'sini güncelle: alltime → cache, aksi → canlı ───────────────
CREATE OR REPLACE FUNCTION public.recap_listening_summary(
  p_user_id  uuid,
  p_from     timestamptz DEFAULT NULL,
  p_to       timestamptz DEFAULT NULL
)
RETURNS TABLE (
  total_ms      bigint,
  total_tracks  bigint,
  total_artists bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cached  public.user_listening_summary_cache%ROWTYPE;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- ALLTIME yolu (p_from NULL ve p_to bugün/ileri): cache'ten oku.
  -- p_to geçmiş bir tarihse cache kullanılmaz (tarihsel kesit istenmiş) → canlı.
  IF p_from IS NULL AND (p_to IS NULL OR p_to >= now() - interval '1 day') THEN
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;

    IF FOUND THEN
      total_ms      := v_cached.total_ms;
      total_tracks  := v_cached.total_tracks;
      total_artists := v_cached.total_artists;
      RETURN NEXT;
      RETURN;
    END IF;
    -- Cache henüz yoksa (yeni kullanıcı / ilk tazeleme öncesi): tek seferlik
    -- canlı hesap + cache'e yaz, sonraki açılışlar hızlı olsun.
    PERFORM public.refresh_listening_summary_cache(p_user_id);
    SELECT * INTO v_cached
    FROM public.user_listening_summary_cache
    WHERE user_id = p_user_id;
    total_ms      := COALESCE(v_cached.total_ms, 0);
    total_tracks  := COALESCE(v_cached.total_tracks, 0);
    total_artists := COALESCE(v_cached.total_artists, 0);
    RETURN NEXT;
    RETURN;
  END IF;

  -- Aralıklı yol (week/month/year veya tarihsel kesit): canlı — zaten hızlı.
  RETURN QUERY
  SELECT
    COALESCE(SUM(pe.ms_played), 0)::bigint,
    COUNT(DISTINCT pe.track_id)::bigint,
    COUNT(DISTINCT t.artists[1])::bigint
  FROM play_events pe
  JOIN tracks t ON t.id = pe.track_id
  WHERE pe.user_id        = p_user_id
    AND pe.incognito_mode = false
    AND pe.skipped IS DISTINCT FROM true
    AND pe.ms_played      >= 5000
    AND (p_to   IS NULL OR pe.played_at <= p_to)
    AND (p_from IS NULL OR pe.played_at >= p_from);
END;
$$;

-- İzinler (§1.66: yeni fonksiyonlar default authenticated+service_role alır;
-- anon'a AÇMIYORUZ — recap_listening_summary zaten auth guard'lı).
GRANT EXECUTE ON FUNCTION public.refresh_listening_summary_cache(uuid)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.recap_listening_summary(uuid, timestamptz, timestamptz)
  TO authenticated, service_role;

-- ── 4. Geriye dönük dolgu: mevcut tüm kullanıcılar için cache'i doldur ───────
-- (recap_user_ids() = DISTINCT user_id, §1.65 REST kırpma bug'ından korunmalı)
DO $$
DECLARE
  v_uid uuid;
BEGIN
  FOR v_uid IN SELECT DISTINCT user_id FROM public.play_events LOOP
    PERFORM public.refresh_listening_summary_cache(v_uid);
  END LOOP;
END $$;
