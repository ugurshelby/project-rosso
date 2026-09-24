-- 0349 — Kapak görseli: Deezer yedeği, Spotify öncelikli (2026-09-24)
--
-- Efendim'in kuralı (docs/plans/yeni-kullanici-deneyimi-quick-start.md §14):
--   1. DB'de zaten varsa oradan (başka kullanıcı sayesinde çekilmişse).
--   2. Yoksa Deezer'dan çek, ÖNCE arayüzde göster, sonra DB'de AYRI Deezer alanına yaz.
--   3. Spotify kapağı sonradan gelirse ÖNCELİK SPOTİFY'IN; ikisinden biri varsa hangisi
--      ilk ve en hızlıysa o. Kaynaklar arasında çakışma OLMAZ.
--
-- TASARIM: `image_url` "gösterilecek en iyi kapak" olarak KALIR — bugün ona okuyan
-- her yüzey (RPC'ler, Recap/Journey paketleri, CoverArt, toplu kapak ucu) değişiklik
-- OLMADAN Deezer kapağını da görür. Ayrım iki yeni kolonda:
--   deezer_image_url  Deezer'dan gelen kapak (Spotify gelse de YEDEK olarak durur)
--   image_kaynagi     `image_url` kimden? 'spotify' | 'deezer' | NULL (kapak yok)
-- Öncelik kuralı tetikleyicide (aşağıda), yani hangi yazıcı (web, worker, cron) hangi
-- sırayla yazarsa yazsın SONUÇ aynı: Spotify kazanır, çakışma çıkmaz.
--
--   • Spotify yazar (image_url = X)          → image_kaynagi='spotify' (Deezer'ı ezer)
--   • Deezer yazar (deezer_image_url = Y):
--       image_url boşsa                       → image_url = Y, kaynak 'deezer'
--       image_url Spotify'ınsa                → image_url DEĞİŞMEZ (Spotify kalır)
--       image_url zaten Deezer'inse           → image_url = Y (yenilenmiş kopya)
--
-- `deezer_kapak_denendi_at`: Deezer'da aranıp BULUNAMAYAN satır tekrar tekrar aranmasın
-- (worker 30 gün sonra yeniden dener).
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

ALTER TABLE public.tracks
  ADD COLUMN IF NOT EXISTS deezer_image_url text,
  ADD COLUMN IF NOT EXISTS image_kaynagi text,
  ADD COLUMN IF NOT EXISTS deezer_kapak_denendi_at timestamptz;

ALTER TABLE public.artists
  ADD COLUMN IF NOT EXISTS deezer_image_url text,
  ADD COLUMN IF NOT EXISTS image_kaynagi text,
  ADD COLUMN IF NOT EXISTS deezer_kapak_denendi_at timestamptz;

ALTER TABLE public.tracks  DROP CONSTRAINT IF EXISTS tracks_image_kaynagi_check;
ALTER TABLE public.tracks  ADD CONSTRAINT tracks_image_kaynagi_check
  CHECK (image_kaynagi IS NULL OR image_kaynagi IN ('spotify', 'deezer'));
ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_image_kaynagi_check;
ALTER TABLE public.artists ADD CONSTRAINT artists_image_kaynagi_check
  CHECK (image_kaynagi IS NULL OR image_kaynagi IN ('spotify', 'deezer'));

-- Mevcut kapaklar Spotify kaynaklıdır (Deezer yolu bu migration ile açılıyor).
-- Tetikleyici bundan SONRA kurulur: geri doldurma tek geçişte, tetikleyicisiz.
UPDATE public.tracks  SET image_kaynagi = 'spotify' WHERE image_url IS NOT NULL AND image_kaynagi IS NULL;
UPDATE public.artists SET image_kaynagi = 'spotify' WHERE image_url IS NOT NULL AND image_kaynagi IS NULL;

CREATE OR REPLACE FUNCTION public.kapak_kaynagi_kurali()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Deezer kapağı yenilendi (ör. Storage kopyası yazıldı) ve `image_url` zaten
  -- Deezer'den geliyordu → `image_url` yenisini izler. Spotify'a dokunmaz.
  IF TG_OP = 'UPDATE'
     AND OLD.image_kaynagi = 'deezer'
     AND NEW.image_url IS NOT DISTINCT FROM OLD.image_url
     AND NEW.deezer_image_url IS DISTINCT FROM OLD.deezer_image_url THEN
    NEW.image_url := NEW.deezer_image_url;
    NEW.image_kaynagi := CASE WHEN NEW.image_url IS NULL THEN NULL ELSE 'deezer' END;
    RETURN NEW;
  END IF;

  IF NEW.image_url IS NULL THEN
    IF NEW.deezer_image_url IS NOT NULL THEN
      NEW.image_url := NEW.deezer_image_url;
      NEW.image_kaynagi := 'deezer';
    ELSE
      NEW.image_kaynagi := NULL;
    END IF;
  ELSIF NEW.image_url IS NOT DISTINCT FROM NEW.deezer_image_url THEN
    NEW.image_kaynagi := 'deezer';
  ELSE
    -- Deezer'dan farklı bir görsel = Spotify (ya da onun Storage kopyası): ÖNCELİK.
    NEW.image_kaynagi := 'spotify';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS tracks_kapak_kaynagi ON public.tracks;
CREATE TRIGGER tracks_kapak_kaynagi
  BEFORE INSERT OR UPDATE OF image_url, deezer_image_url ON public.tracks
  FOR EACH ROW EXECUTE FUNCTION public.kapak_kaynagi_kurali();

DROP TRIGGER IF EXISTS artists_kapak_kaynagi ON public.artists;
CREATE TRIGGER artists_kapak_kaynagi
  BEFORE INSERT OR UPDATE OF image_url, deezer_image_url ON public.artists
  FOR EACH ROW EXECUTE FUNCTION public.kapak_kaynagi_kurali();

-- ─────────────────────── Worker aday kuyrukları (Deezer) ───────────────────────
-- Spotify kuyruklarından (paket_gorsel_adaylari_*, migration 0221) FARKI: kullanıcı
-- kotası/kimliği YOK — herkesin (ZIP-only dahil) paketlerinde duran, HİÇ kapağı
-- olmayan ve Deezer'da son 30 günde aranmamış satırlar. "Rosso'da göremeyeceği
-- görseli çekme" kuralı korunur (yalnız paketlerde duranlar).

CREATE OR REPLACE FUNCTION public.deezer_kapak_adaylari_track(p_limit integer DEFAULT 100)
 RETURNS TABLE(id uuid, isrc text, title text, artists text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  WITH paket_track AS (
    SELECT DISTINCT (e->>'track_id')::uuid AS track_id
    FROM public.user_period_pkg, LATERAL jsonb_array_elements(payload->'top_tracks') e
    WHERE e->>'track_id' IS NOT NULL
    UNION
    SELECT DISTINCT (c->>'track_id')::uuid
    FROM public.journey_year_pkg,
         LATERAL jsonb_array_elements(COALESCE(payload->'covers', '[]'::jsonb)) c
    WHERE c->>'track_id' IS NOT NULL
  )
  SELECT t.id, t.isrc, t.title, t.artists
  FROM paket_track p
  JOIN public.tracks t ON t.id = p.track_id
  WHERE t.image_url IS NULL
    AND t.deezer_image_url IS NULL
    AND (t.deezer_kapak_denendi_at IS NULL OR t.deezer_kapak_denendi_at < now() - interval '30 days')
  ORDER BY t.id
  LIMIT GREATEST(1, LEAST(500, p_limit));
$$;

CREATE OR REPLACE FUNCTION public.deezer_kapak_adaylari_sanatci(p_limit integer DEFAULT 100)
 RETURNS TABLE(id uuid, name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  WITH paket_sanatci AS (
    SELECT DISTINCT e->>'artist_name' AS ad
    FROM public.user_period_pkg, LATERAL jsonb_array_elements(payload->'top_artists') e
    WHERE nullif(e->>'artist_name', '') IS NOT NULL
  )
  SELECT a.id, a.name
  FROM paket_sanatci p
  JOIN public.artists a ON a.name = p.ad
  WHERE a.image_url IS NULL
    AND a.deezer_image_url IS NULL
    AND (a.deezer_kapak_denendi_at IS NULL OR a.deezer_kapak_denendi_at < now() - interval '30 days')
  ORDER BY a.id
  LIMIT GREATEST(1, LEAST(500, p_limit));
$$;

REVOKE ALL ON FUNCTION public.deezer_kapak_adaylari_track(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.deezer_kapak_adaylari_sanatci(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deezer_kapak_adaylari_track(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.deezer_kapak_adaylari_sanatci(integer) TO service_role;
