-- ============================================================
-- 0007_pipeline_rpcs.sql
-- Export pipeline RPC'leri — yeni schema'ya uyarlandı
--
-- Yeni akış: worker JSON okur → tracks upsert eder (spotify_id ile) →
-- play_events'e track_id (UUID) yazar. raw TEXT alanlar yok.
--
-- insert_tracks_batch: worker'dan gelen (spotify_id, title, artists[]) listesi
-- match_play_events_to_tracks: artık gerek yok (track_id zaten dolu gelir)
-- Ama eski worker ile geçiş dönemi için korunuyor, ileride kaldırılabilir.
-- ============================================================

-- ── 1. insert_tracks_batch ───────────────────────────────────────────────────
-- Worker her batch'te bu RPC'yi çağırır: tracks upsert, ID'leri döner
CREATE OR REPLACE FUNCTION public.insert_tracks_batch(
  p_tracks JSONB  -- [{spotify_id, title, artists, album, duration_ms, release_year}]
)
RETURNS TABLE (spotify_id TEXT, track_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  INSERT INTO tracks (spotify_id, title, artists, album, duration_ms, release_year)
  SELECT
    (t->>'spotify_id')::TEXT,
    (t->>'title')::TEXT,
    ARRAY(SELECT jsonb_array_elements_text(t->'artists')),
    (t->>'album')::TEXT,
    (t->>'duration_ms')::INTEGER,
    (t->>'release_year')::INTEGER
  FROM jsonb_array_elements(p_tracks) AS t
  WHERE (t->>'spotify_id') IS NOT NULL
  ON CONFLICT (spotify_id) DO UPDATE
    SET
      title       = EXCLUDED.title,
      artists     = EXCLUDED.artists,
      album       = COALESCE(EXCLUDED.album, tracks.album),
      duration_ms = COALESCE(EXCLUDED.duration_ms, tracks.duration_ms),
      updated_at  = NOW()
  RETURNING tracks.spotify_id, tracks.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) TO service_role;
REVOKE EXECUTE ON FUNCTION public.insert_tracks_batch(JSONB) FROM PUBLIC, anon;

-- ── 2. Storage orphan cleanup ─────────────────────────────────────────────────
-- NOT: Supabase storage.objects tablosuna doğrudan SQL DELETE izin vermez.
-- ZIP silme işlemi worker tarafından Storage API (supabase.storage.remove()) ile
-- yapılır. Trigger kaldırıldı — DB tarafında silme girişimi hata fırlatır.

-- ── 3. export_jobs updated_at trigger ────────────────────────────────────────
DROP TRIGGER IF EXISTS export_jobs_updated_at ON export_jobs;
CREATE TRIGGER export_jobs_updated_at
  BEFORE UPDATE ON export_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
