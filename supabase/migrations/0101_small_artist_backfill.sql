-- FAZ GENRE-KALAN — az-track sanatçı backfill'i (2026-07-16).
--
-- Backfill runner'ı (worker/app/pipeline/small_artist_backfill.py) başarısız
-- denemeleri 'small_artist_no_match' ile işaretler ki aynı sorgular her turda
-- Deezer'a tekrar atılmasın (sonsuz-retry koruması, CLAUDE.md §1.6 dersi).
-- Sanatçı ≥5 track'e ulaşınca HER İKİ işaret de temizlenmeli ki ana akış
-- tam kaynaklarla (Last.fm güven hakemi artık çalışır) yeniden denesin.

create or replace function reactivate_small_artist_pending()
returns integer
language plpgsql
as $$
DECLARE
  cleared integer;
BEGIN
  WITH artist_counts AS (
    SELECT artists[1] AS artist, COUNT(*) AS total_tracks
    FROM tracks
    WHERE artists IS NOT NULL AND array_length(artists, 1) > 0
    GROUP BY artists[1]
  ),
  eligible AS (
    SELECT artist FROM artist_counts WHERE total_tracks >= 5
  )
  UPDATE tracks
  SET genre_pending_reason = NULL
  WHERE genre_pending_reason IN ('artist_too_small', 'small_artist_no_match')
    AND artists[1] IN (SELECT artist FROM eligible);

  GET DIAGNOSTICS cleared = ROW_COUNT;
  RETURN cleared;
END;
$$;

-- Backfill seçimi + admin görünürlüğü için kısmi indeks (pending azınlık).
create index if not exists tracks_genre_pending_reason_idx
  on tracks (genre_pending_reason)
  where genre_pending_reason is not null;
