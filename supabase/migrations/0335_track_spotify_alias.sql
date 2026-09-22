-- ============================================================
-- 0335_track_spotify_alias.sql
--
-- BUG (Efendim'in ikinci ZIP testi, 2026-09-22 — ÖLÇÜLDÜ):
--   İkinci ZIP, eski ZIP'in zaten kapsadığı yıllara 6.158 çalmayı İKİNCİ KEZ
--   yazdı ve 1.125 şarkıyı yeniden yarattı.
--
-- KÖK NEDEN: 0304 (ISRC birleştirme) aynı ses kaydının iki Spotify ID'sini
--   (A ve B) tek şarkıda topladı, B'nin çalmalarını A'ya taşıdı ve B'yi SİLDİ
--   — ama "B aslında A'dır" bilgisini hiçbir yere yazmadı. ZIP B'yi tekrar
--   getirince `insert_tracks_batch` onu tanımadı, yeni bir B yarattı; tekrar
--   anahtarı (user, played_at, track_id) track_id içerdiği için aynı çalma
--   B'ye bir kez daha yazıldı. Kanıt: 1.125 yeni şarkının HER BİRİ eski tek
--   bir şarkıyla aynı saniyede, aynı ms_played ile eşleşiyor; belirsiz
--   eşleşme 0. Örnek: "Centuries — Fall Out Boy" ZIP'te 0yhPEz…, katalogda
--   04aAxq….
--
-- ÇÖZÜM (bu migration, yalnız EKLEMELİ — satır silmez):
--   1) `track_spotify_alias(spotify_id → track_id)`: birleştirilen her
--      kaybeden Spotify ID'si kanonik şarkıya not edilir.
--   2) `merge_track_into` bu notu yazar; önceki alias'ları da kanoniğe
--      taşır (zincir kopmasın). Ayrıca 0304'ten SONRA `tracks`'e bağlanan üç
--      referansı (user_top_strips, profile_prompts, user_track_weights) da
--      taşır — eskiden bunlar FK ON DELETE SET NULL ile sessizce boşalırdı.
--   3) `insert_tracks_batch` (ZIP yolu) yeni satır açmadan önce alias'a bakar.
--   Web (resolve-track.ts) ve worker (matching/repo.py) çözümleyicileri de
--   ayrı commit'lerde aynı tabloya bakıyor.
--
-- 0336 bu tabloyu kullanarak mevcut 1.125 kopyayı birleştirir (silme içerir,
-- Efendim onayladı 2026-09-22).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.track_spotify_alias (
  spotify_id text PRIMARY KEY,
  track_id   uuid NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  kaynak     text NOT NULL DEFAULT 'merge',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_track_spotify_alias_track_id
  ON public.track_spotify_alias (track_id);

-- Katalog eşlemesi; kullanıcı verisi değil ama istemciye açılması gerekmiyor.
-- Yalnız SECURITY DEFINER fonksiyonlar ve service_role okur/yazar.
ALTER TABLE public.track_spotify_alias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.track_spotify_alias FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.track_spotify_alias TO service_role;

-- ------------------------------------------------------------
-- merge_track_into: alias yazar + sonradan eklenen referansları taşır
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.merge_track_into(p_loser_id uuid, p_canonical_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_loser_id = p_canonical_id THEN
    RETURN;
  END IF;

  -- play_events: UNIQUE(user_id, played_at, track_id) — aynı an için hem
  -- kaybeden hem kanonik satırı varsa (aynı çalma iki kez yazılmış) kaybeden
  -- silinir, aksi halde taşınır.
  DELETE FROM public.play_events pe_loser
   WHERE pe_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.play_events pe_win
       WHERE pe_win.user_id    = pe_loser.user_id
         AND pe_win.played_at  = pe_loser.played_at
         AND pe_win.track_id   = p_canonical_id
     );

  UPDATE public.play_events
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  DELETE FROM public.playlist_tracks pt_loser
   WHERE pt_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.playlist_tracks pt_win
       WHERE pt_win.playlist_id = pt_loser.playlist_id
         AND pt_win.track_id = p_canonical_id
     );

  UPDATE public.playlist_tracks
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  -- 0304'ten sonra eklenen referanslar (FK ON DELETE SET NULL). Üçünde de
  -- track kolonu üzerinde benzersizlik kısıtı yok — düz UPDATE güvenli.
  UPDATE public.user_top_strips    SET track_id = p_canonical_id                WHERE track_id = p_loser_id;
  UPDATE public.profile_prompts    SET track_id = p_canonical_id                WHERE track_id = p_loser_id;
  UPDATE public.user_track_weights SET representative_track_id = p_canonical_id WHERE representative_track_id = p_loser_id;

  UPDATE public.tracks c
     SET image_url    = COALESCE(c.image_url, l.image_url),
         album        = COALESCE(c.album, l.album),
         genres       = COALESCE(c.genres, l.genres),
         release_year = COALESCE(c.release_year, l.release_year)
    FROM public.tracks l
   WHERE c.id = p_canonical_id AND l.id = p_loser_id;

  -- "B aslında A'dır" notu. Önce kaybedene işaret eden eski alias'lar
  -- kanoniğe taşınır (C→B varsa C→A olur), sonra kaybedenin kendi ID'si.
  UPDATE public.track_spotify_alias
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  INSERT INTO public.track_spotify_alias (spotify_id, track_id, kaynak)
  SELECT l.spotify_id, p_canonical_id, 'merge'
    FROM public.tracks l
    JOIN public.tracks c ON c.id = p_canonical_id
   WHERE l.id = p_loser_id
     AND l.spotify_id IS NOT NULL
     AND l.spotify_id IS DISTINCT FROM c.spotify_id
  ON CONFLICT (spotify_id) DO UPDATE SET track_id = EXCLUDED.track_id;

  DELETE FROM public.tracks WHERE id = p_loser_id;
END;
$$;

REVOKE ALL ON FUNCTION public.merge_track_into(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.merge_track_into(uuid, uuid) TO service_role;

-- ------------------------------------------------------------
-- insert_tracks_batch: alias'lı ID'ye yeni satır açma
-- ------------------------------------------------------------
-- Sözleşme aynı: her girdi spotify_id için (spotify_id, track_id) döner.
-- Alias'lı ID için dönen track_id KANONİK şarkınınkidir; worker hiçbir
-- değişiklik gerektirmeden çalmayı doğru şarkıya bağlar. `tracks`'te birebir
-- satırı olan ID alias'tan önce gelir.
CREATE OR REPLACE FUNCTION public.insert_tracks_batch(p_tracks jsonb)
RETURNS TABLE(spotify_id text, track_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
#variable_conflict use_column
BEGIN
  RETURN QUERY
  WITH girdi AS (
    SELECT t AS j, (t->>'spotify_id')::text AS sid
      FROM jsonb_array_elements(p_tracks) AS t
     WHERE (t->>'spotify_id') IS NOT NULL
  ),
  aliasli AS (
    SELECT g.sid, a.track_id AS tid
      FROM girdi g
      JOIN public.track_spotify_alias a ON a.spotify_id = g.sid
     WHERE NOT EXISTS (SELECT 1 FROM public.tracks x WHERE x.spotify_id = g.sid)
  ),
  eklenen AS (
    INSERT INTO public.tracks (spotify_id, title, artists, album, duration_ms, release_year, spotify_artist_ids)
    SELECT
      g.sid,
      (g.j->>'title')::text,
      ARRAY(SELECT jsonb_array_elements_text(g.j->'artists')),
      (g.j->>'album')::text,
      (g.j->>'duration_ms')::integer,
      (g.j->>'release_year')::integer,
      CASE WHEN g.j->'spotify_artist_ids' IS NOT NULL AND jsonb_typeof(g.j->'spotify_artist_ids') = 'array'
           THEN ARRAY(SELECT jsonb_array_elements_text(g.j->'spotify_artist_ids'))
           ELSE NULL END
    FROM girdi g
    WHERE NOT EXISTS (SELECT 1 FROM aliasli a WHERE a.sid = g.sid)
    ON CONFLICT (spotify_id) DO UPDATE
      SET
        title              = EXCLUDED.title,
        artists            = EXCLUDED.artists,
        album              = COALESCE(EXCLUDED.album, tracks.album),
        duration_ms        = COALESCE(EXCLUDED.duration_ms, tracks.duration_ms),
        spotify_artist_ids = COALESCE(EXCLUDED.spotify_artist_ids, tracks.spotify_artist_ids),
        updated_at         = NOW()
    RETURNING tracks.spotify_id AS sid, tracks.id AS tid
  )
  SELECT e.sid, e.tid FROM eklenen e
  UNION ALL
  SELECT a.sid, a.tid FROM aliasli a;
END;
$$;
