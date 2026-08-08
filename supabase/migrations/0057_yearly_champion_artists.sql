-- ============================================================
-- 0057 — Yıllık Şampiyon Sanatçılar (Sadık Sanatçılar düzeltmesi)
--
-- Efendim defalarca belirtti: "Sadık Sanatçılar" bölümü YANLIŞ veri gösteriyordu.
-- İstenen: her yılın EN ÇOK DİNLENEN sanatçısı (yılın kazananı), en eski yıldan
-- bugüne kronolojik. 8.5 yıllık geçmiş → ~9 satır (dinleme olan her yıl için 1).
--
-- Eski mantık (identity.ts getLoyalArtists): "distinct_years × log(play_count)" ile
-- yıllara yayılmış sanatçıyı buluyordu — istenen bu DEĞİL. Bu RPC onu değiştirir.
--
-- ms_played bazlı (en çok DİNLENEN = süre), Europe/Istanbul yıl sınırı, incognito hariç.
-- Her yıl için row_number()=1 → tek kazanan. IDOR guard.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_yearly_champion_artists(p_user_id uuid)
RETURNS TABLE (
  year        int,
  artist_name text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  WITH per_year AS (
    SELECT
      extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS yr,
      tr.artists[1] AS artist,
      sum(pe.ms_played) AS total_ms,
      count(*) AS play_count,
      row_number() OVER (
        PARTITION BY extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int
        ORDER BY sum(pe.ms_played) DESC
      ) AS rn
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
      AND pe.incognito_mode = false
      AND array_length(tr.artists, 1) > 0
    GROUP BY 1, tr.artists[1]
  )
  SELECT yr AS year, artist AS artist_name, play_count, total_ms
  FROM per_year
  WHERE rn = 1
  ORDER BY yr ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_yearly_champion_artists(uuid) TO authenticated, service_role;
