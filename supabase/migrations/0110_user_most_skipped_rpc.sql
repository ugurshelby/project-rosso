-- ============================================================
-- 0110 — getMostSkippedTracks 1000-satır kırpması düzeltmesi (§1.65 sınıfı)
--
-- Ölçüm (2026-07-18 gece oturumu): kullanıcı başına 37.039 skip olayı var;
-- eski web kodu limitsiz select ile PostgREST'in 1000-satır tavanına takılıp
-- "en çok atlanan" top-5'i rastgele bir 1000'lik alt-kümeden hesaplıyordu —
-- sessizce yanlış sonuç. Toplama DB'ye taşındı.
--
-- Not: 0109 sonrası yeni fonksiyonlar anon/PUBLIC'e otomatik AÇILMAZ; hedef
-- roller için açık GRANT yeterli ve şarttır (REVOKE boilerplate gerekmiyor).
-- track_id NULL olan skip olayları (başlıksız — raw_* kolonları kaldırılmıştı)
-- bilinçli olarak dışlanır; eski kodda da isimsiz "(null)" kovası üretiyorlardı.
-- ============================================================
CREATE OR REPLACE FUNCTION public.user_most_skipped(
  p_user_id uuid,
  p_from timestamptz DEFAULT NULL,
  p_to timestamptz DEFAULT now(),
  p_limit int DEFAULT 5
)
RETURNS TABLE (track_id uuid, title text, artist_name text, skip_count bigint, total_ms bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT pe.track_id, tr.title, tr.artists[1] AS artist_name,
         count(*) AS skip_count,
         COALESCE(sum(pe.ms_played), 0)::bigint AS total_ms
  FROM play_events pe
  JOIN tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.incognito_mode = false
    AND pe.skipped = true
    AND pe.played_at <= p_to
    AND (p_from IS NULL OR pe.played_at >= p_from)
  GROUP BY pe.track_id, tr.title, tr.artists[1]
  ORDER BY skip_count DESC
  LIMIT LEAST(p_limit, 50);
$$;

GRANT EXECUTE ON FUNCTION public.user_most_skipped(uuid, timestamptz, timestamptz, int) TO authenticated, service_role;
