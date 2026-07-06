-- ============================================================
-- 0033_taste_track_weights_rpc.sql
-- FAZ P6.2 — Şarkı ağırlığı çekirdek motoru (Postgres RPC).
-- Tasarım: docs/vision/rosso-social-media.md §1.2-1.3, kuru testle kalibre (2026-07-05).
--
-- compute_user_track_weights(p_user_id):
--   1. play_events → completion% proxy (duration_ms boş olduğundan):
--        reason_end='trackdone' → 1.0
--        ms_played>=30000       → 0.5 + (ms-30000)/240000, cap 1.0
--        ms_played>=5000        → 0.5 * ms/30000
--        else                   → 0.0
--   2. MÜKERRER BİRLEŞTİRME (merge_key = normalize başlık + birincil sanatçı):
--        1110 mükerrer grup bulgusu — aynı şarkı farklı spotify_id'lere bölünmüş,
--        ISRC boş. merge_key ile tek satırda toplanır → decay/evergreen doğru.
--   3. decay = 0.5^(ay/3); decayed_weight = Σ(completion × decay)
--   4. raw_weight = Σ(completion)  (evergreen 2× için taban)
--   5. EVERGREEN: ilk keşif+3ay SONRASI dönemde ≥40 dinleme VE span ≥2 yıl
--      → is_evergreen=true, final_weight = raw_weight × 2
--      değilse final_weight = decayed_weight
--   6. Sonuç user_track_weights'e upsert (kullanıcının eski satırları silinir).
--
-- IDOR guard: recap RPC deseni (0008) — forbidden yoksa service_role.
-- SECURITY DEFINER; yalnız service_role + kendi user'ı çağırabilir.
-- ============================================================

CREATE OR REPLACE FUNCTION public.compute_user_track_weights(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  written integer;
BEGIN
  -- IDOR guard (recap RPC deseniyle birebir)
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- Kullanıcının mevcut ağırlıklarını temizle (tam yeniden hesap)
  DELETE FROM user_track_weights WHERE user_id = p_user_id;

  WITH pe AS (
    SELECT
      p.track_id,
      p.played_at,
      -- merge_key: normalize başlık + birincil sanatçı (mükerrer birleştirme)
      lower(regexp_replace(coalesce(t.title,''), '\s+', ' ', 'g'))
        || '|' || lower(coalesce(t.artists[1],'')) AS merge_key,
      t.title,
      t.artists[1] AS artist,
      t.id AS rep_track_id,
      -- completion% proxy
      CASE
        WHEN p.reason_end = 'trackdone' THEN 1.0
        WHEN p.ms_played >= 30000 THEN LEAST(1.0, 0.5 + (p.ms_played - 30000) / 240000.0)
        WHEN p.ms_played >= 5000  THEN 0.5 * p.ms_played / 30000.0
        ELSE 0.0
      END AS completion,
      EXTRACT(EPOCH FROM (now() - p.played_at)) / 2629746.0 AS months_ago
    FROM play_events p
    JOIN tracks t ON t.id = p.track_id
    WHERE p.user_id = p_user_id
      AND p.incognito_mode = false
  ),
  -- merge_key başına toplama
  per_merge AS (
    SELECT
      merge_key,
      -- temsili: en son çalınan track (kapak/başlık gösterimi)
      (array_agg(rep_track_id ORDER BY played_at DESC))[1] AS rep_track_id,
      (array_agg(title ORDER BY played_at DESC))[1] AS title,
      (array_agg(artist ORDER BY played_at DESC))[1] AS artist,
      count(*) AS play_count,
      sum(completion) AS raw_weight,
      sum(completion * power(0.5, months_ago / 3.0)) AS decayed_weight,
      min(played_at) AS first_played_at,
      max(played_at) AS last_played_at
    FROM pe
    GROUP BY merge_key
    HAVING count(*) >= 10   -- §1.3 kapı: tekrar<10 vektöre girmez
  ),
  -- evergreen: ilk keşif + 3 ay SONRASI dönem
  evergreen AS (
    SELECT pe.merge_key
    FROM pe
    JOIN per_merge pm ON pm.merge_key = pe.merge_key
    WHERE pe.played_at > pm.first_played_at + interval '3 months'
    GROUP BY pe.merge_key
    HAVING count(*) >= 40
       AND (max(pe.played_at) - min(pe.played_at)) >= interval '2 years'
  )
  INSERT INTO user_track_weights (
    user_id, merge_key, representative_track_id, title, artist,
    play_count, raw_weight, decayed_weight, is_evergreen, final_weight,
    first_played_at, last_played_at
  )
  SELECT
    p_user_id, pm.merge_key, pm.rep_track_id, pm.title, pm.artist,
    pm.play_count,
    round(pm.raw_weight, 4),
    round(pm.decayed_weight, 4),
    (e.merge_key IS NOT NULL) AS is_evergreen,
    round(CASE WHEN e.merge_key IS NOT NULL THEN pm.raw_weight * 2 ELSE pm.decayed_weight END, 4) AS final_weight,
    pm.first_played_at, pm.last_played_at
  FROM per_merge pm
  LEFT JOIN evergreen e ON e.merge_key = pm.merge_key;

  GET DIAGNOSTICS written = ROW_COUNT;
  RETURN written;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.compute_user_track_weights(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.compute_user_track_weights(uuid) TO authenticated, service_role;
