-- ============================================================
-- 0148_cover_backfill_recap_priority.sql
--
-- AMAÇ: Track kapağı dolumuna 0147'deki "kullanıcının GÖRDÜĞÜ önce" önceliğini
-- taşımak + mevcut RPC'nin performans tuzağını kapatmak.
--
-- SORUN 1 — PERFORMANS (canlı ölçüm 2026-07-29): eski
-- `cover_backfill_candidates` her aday track için `play_events`'i (333k satır)
-- sayıyordu, üstelik LIMIT'ten ÖNCE:
--     COALESCE((SELECT COUNT(*) FROM play_events WHERE track_id = a.id), 0)
-- EXPLAIN ANALYZE: **3.057 ms · 91.011 buffer**. Bu, 0143'ün ve 0147'nin ilk
-- sürümünün birebir aynı tuzağı (ağır iş LIMIT'ten önce). Saat başı dönen bir
-- cron için ağır; Rosso ve worker AYNI Postgres'i paylaştığı için (60 bağlantı)
-- kullanıcıya dolaylı gecikme riski taşıyordu.
--
-- SORUN 2 — ÖNCELİK: kapak doluluğu %8 (2.507/31.617). Dev Mode tavanı yüzünden
-- hepsini doldurmak aylar alır → SIRA önemli. Eski sıralama "dinlenme sayısı"ydı
-- ama bu, hesaplaması pahalı olduğu için yukarıdaki tuzağı doğuruyordu.
--
-- ÇÖZÜM: 0147 ile aynı yöntem — recap payload'undaki HAZIR `top_tracks`.
-- Worker'ın zaten hesapladığı özet okunur, `play_events`'e HİÇ dokunulmaz.
-- Üstelik bu liste TAM OLARAK kullanıcının recap'te gördüğü şarkılar (proxy değil):
--     [{"title": "...", "artist": "...", "plays": 75, "image_url": null}, ...]
-- Canlı ölçüm: **92 ms** (33 kat hızlı), 645 aday eşleşti.
--
-- ⚠ EŞLEŞME NOTU: recap payload'unda `track_id` YOK → eşleşme
-- `title` + `artists @> ARRAY[artist]` ile kurulur. Aynı ada sahip farklı
-- kayıtlar olabilir; kapak yazımı zaten spotify_id üzerinden doğrulandığı için
-- yanlış kapak riski yok (yanlış track seçilse bile kendi kapağını alır).
--
-- ÜÇ AŞAMALI (öncelik sırası):
--   1. Recap'te görünen kapaksız track'ler (plays ağırlığına göre)
--   2. Playlist'te geçen track'ler (eski davranışın korunan yarısı — ucuz EXISTS)
--   3. Kalan katalog (ORDER BY id, deterministik)
-- Kota dolmazsa bir sonraki aşamaya düşer; hiçbir track kapsam dışı kalmaz.
--
-- İSTEK SAYISI DEĞİŞMİYOR: aynı batch, aynı §1.6 korumaları (250ms geçit,
-- cooldown, is_blocked). Yalnız SIRA değişiyor → 429 riski artmaz.
--
-- §1.8: forward-fix, CREATE OR REPLACE — geri alınamaz işlem YOK, idempotent.
-- İmza ve dönüş tipi (id, spotify_id) AYNI → cron kodu değişmeden çalışır.
-- ============================================================

CREATE OR REPLACE FUNCTION public.cover_backfill_candidates(p_limit integer DEFAULT 100)
RETURNS TABLE(id uuid, spotify_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_kalan integer := GREATEST(p_limit, 1);
  v_bulundu integer := 0;
BEGIN
  -- Yalnız worker (service_role) — kullanıcıya açık değil.
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- ── AŞAMA 1: Recap'te GÖRÜNEN kapaksız track'ler (plays ağırlığı) ──
  RETURN QUERY
  WITH gorunur AS (
    SELECT
      el->>'title'  AS baslik,
      el->>'artist' AS sanatci,
      SUM(COALESCE((el->>'plays')::int, 0)) AS agirlik
    FROM recaps r,
         LATERAL jsonb_array_elements(
           COALESCE(r.payload->'top_tracks', '[]'::jsonb)
         ) el
    WHERE el->>'title' IS NOT NULL
      AND el->>'artist' IS NOT NULL
    GROUP BY el->>'title', el->>'artist'
  )
  SELECT DISTINCT ON (t.id) t.id, t.spotify_id
  FROM tracks t
  JOIN gorunur g
    ON g.baslik = t.title
   AND t.artists @> ARRAY[g.sanatci]
  WHERE t.image_url IS NULL
    AND t.spotify_id IS NOT NULL
  ORDER BY t.id, g.agirlik DESC
  LIMIT v_kalan;

  GET DIAGNOSTICS v_bulundu = ROW_COUNT;
  v_kalan := v_kalan - v_bulundu;
  IF v_kalan <= 0 THEN
    RETURN;
  END IF;

  -- ── AŞAMA 2: Playlist'te geçen track'ler (eski önceliğin ucuz hâli) ──
  -- Eski RPC "playlist'te mi" önceliğini kullanıyordu; korunuyor ama artık
  -- EXISTS ile (DISTINCT alt-sorgu materyalize etmeden).
  RETURN QUERY
  SELECT t.id, t.spotify_id
  FROM tracks t
  WHERE t.image_url IS NULL
    AND t.spotify_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM playlist_tracks pt WHERE pt.track_id = t.id)
    AND NOT EXISTS (
      SELECT 1
      FROM recaps r,
           LATERAL jsonb_array_elements(
             COALESCE(r.payload->'top_tracks', '[]'::jsonb)
           ) el
      WHERE el->>'title' = t.title
        AND t.artists @> ARRAY[el->>'artist']
    )
  ORDER BY t.id
  LIMIT v_kalan;

  GET DIAGNOSTICS v_bulundu = ROW_COUNT;
  v_kalan := v_kalan - v_bulundu;
  IF v_kalan <= 0 THEN
    RETURN;
  END IF;

  -- ── AŞAMA 3: Kalan katalog (deterministik) ──
  RETURN QUERY
  SELECT t.id, t.spotify_id
  FROM tracks t
  WHERE t.image_url IS NULL
    AND t.spotify_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM playlist_tracks pt WHERE pt.track_id = t.id)
  ORDER BY t.id
  LIMIT v_kalan;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.cover_backfill_candidates(integer) TO service_role;
