-- ============================================================
-- 0147_artist_image_backfill_recap_priority.sql
--
-- AMAÇ: Sanatçı görseli dolgusuna "kullanıcının GÖRDÜĞÜ önce dolsun" önceliği.
--
-- SORUN (canlı ölçüm 2026-07-29): sanatçı görseli %2,3 dolu (144/6.178). Cron
-- çalışıyor ama sıra `ORDER BY id` — rastgele. 6.034 boş sanatçının çoğu kimsenin
-- bakmadığı kayıtlar; kullanıcı ise recap/dashboard'da gri kutu görüyor. Spotify
-- Dev Mode tavanı yüzünden hepsini doldurmak aylar alır → SIRA önemli.
--
-- NEDEN RECAP PAYLOAD'I (Efendim'in sorusu üzerine ÖLÇÜLDÜ — §1.5):
-- Efendim sordu: "öncelik hesabı sürekli dönerse UI'ı yavaşlatır mı?"
-- İki aday EXPLAIN ANALYZE ile canlıda karşılaştırıldı:
--   (a) play_events'i tarayıp gerçek dinlenme skoru  → 5.371 ms · 210.314 buffer
--   (b) recaps payload'undaki hazır top_artists      →   106 ms · ~500 satır
-- 50 KAT fark. (a) 0143'te denenmiş ve TIMEOUT vermişti (0144 geri aldı) — bu
-- ölçüm onu doğruladı. Rosso ve worker AYNI Postgres'i paylaşır (60 bağlantı);
-- ağır cron sorgusu dolaylı olarak kullanıcıya gecikme yansıtabilirdi. (b) seçildi:
-- worker'ın zaten hesapladığı özeti okur, 333k satırlık play_events'e DOKUNMAZ.
-- Üstelik recap top_artists TAM OLARAK kullanıcının gördüğü liste (proxy değil):
--   [{"name": "Coldplay", "plays": 55, "image_url": null}, ...]
--
-- ⚠ İKİ AŞAMALI YAPI — NEDEN (uygulama sırasında ÖLÇÜLDÜ, ilk sürüm TIMEOUT verdi):
-- Tek sorguda "tüm boş sanatçıları sırala, sonra köprü ara" yazınca 6.034 sanatçının
-- HEPSİ için tracks JOIN'i çalıştı → timeout (0143'ün aynı tuzağı: ağır iş LIMIT'ten
-- ÖNCE). Ayrıca düz JOIN'de planner GIN indeksini bırakıp Seq Scan'e düştü (1.753 ms).
-- Çözüm: (1) önce LIMIT'le küçük hedef kümesi seç, (2) CROSS JOIN LATERAL + LIMIT 1
-- ile sanatçı BAŞINA indeksli köprü ara → 88 ms (idx_tracks_artists_gin kullanılıyor).
--
-- KAPSAM (dürüst sınır): recap'lerde geçen 194 boş sanatçı önceliklenir. Onlar
-- bitince AŞAMA 2 devreye girer ve eski `ORDER BY id` davranışı AYNEN sürer.
-- Hepsini kapsayan çözüm değil; §1.7 gereği önce çalışan hâl.
--
-- İSTEK SAYISI DEĞİŞMİYOR: aynı batch, aynı §1.6 korumaları (250ms geçit, cooldown,
-- is_blocked). Yalnız SIRA değişiyor → 429 riski artmaz.
--
-- §1.8: forward-fix. 0143/0144'e DOKUNULMADI. Yalnız CREATE OR REPLACE — geri
-- alınamaz işlem (DROP/DELETE/tip daraltma) YOK, idempotent. İmza ve dönüş tipi
-- 0144 ile birebir aynı → cron kodu değişmeden çalışır.
-- ============================================================

CREATE OR REPLACE FUNCTION public.artist_image_backfill_candidates(p_limit integer DEFAULT 100)
RETURNS TABLE (
  id            uuid,
  name          text,
  bridge_track_spotify_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit integer := GREATEST(p_limit, 1);
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- ── AŞAMA 1: Kullanıcının GÖRDÜĞÜ sanatçılar (recap top_artists) ──
  RETURN QUERY
  WITH gorunur AS (
    SELECT
      el->>'name' AS artist_name,
      SUM(COALESCE((el->>'plays')::int, 0)) AS agirlik
    FROM recaps r,
         LATERAL jsonb_array_elements(
           COALESCE(r.payload->'top_artists', '[]'::jsonb)
         ) el
    WHERE el->>'name' IS NOT NULL
    GROUP BY el->>'name'
  ),
  -- Önce KÜÇÜK hedef kümesi (LIMIT burada!) — ağır JOIN'e girmeden.
  hedef AS (
    SELECT a.id, a.name, g.agirlik
    FROM artists a
    JOIN gorunur g ON g.artist_name = a.name
    WHERE a.image_url IS NULL OR a.image_url = ''
    ORDER BY g.agirlik DESC, a.id
    LIMIT v_limit
  )
  -- Sanatçı BAŞINA indeksli köprü (GIN kullanılır, LIMIT 1 ile erken durur).
  -- Tek-sanatçılı track şartı: çok-sanatçılıda yanlış eşleşir (FAZ İ1 kuralı).
  SELECT h.id, h.name, k.spotify_id
  FROM hedef h
  CROSS JOIN LATERAL (
    SELECT t.spotify_id
    FROM tracks t
    WHERE t.artists @> ARRAY[h.name]
      AND t.spotify_id IS NOT NULL
      AND array_length(t.artists, 1) = 1
    LIMIT 1
  ) k
  ORDER BY h.agirlik DESC, h.id;

  IF FOUND THEN
    GET DIAGNOSTICS v_limit = ROW_COUNT;
    v_limit := GREATEST(p_limit, 1) - v_limit;
    IF v_limit <= 0 THEN
      RETURN;  -- kota öncelikli sanatçılarla doldu
    END IF;
  ELSE
    v_limit := GREATEST(p_limit, 1);
  END IF;

  -- ── AŞAMA 2: Kalan kota → eski davranış (ORDER BY id, deterministik) ──
  -- Öncelikli 194 sanatçı bittiğinde tüm katalog buradan dolmaya devam eder.
  RETURN QUERY
  WITH gorunur_adlar AS (
    SELECT DISTINCT el->>'name' AS artist_name
    FROM recaps r,
         LATERAL jsonb_array_elements(
           COALESCE(r.payload->'top_artists', '[]'::jsonb)
         ) el
    WHERE el->>'name' IS NOT NULL
  ),
  hedef2 AS (
    SELECT a.id, a.name
    FROM artists a
    WHERE (a.image_url IS NULL OR a.image_url = '')
      AND NOT EXISTS (SELECT 1 FROM gorunur_adlar ga WHERE ga.artist_name = a.name)
    ORDER BY a.id
    LIMIT v_limit
  )
  SELECT h.id, h.name, k.spotify_id
  FROM hedef2 h
  CROSS JOIN LATERAL (
    SELECT t.spotify_id
    FROM tracks t
    WHERE t.artists @> ARRAY[h.name]
      AND t.spotify_id IS NOT NULL
      AND array_length(t.artists, 1) = 1
    LIMIT 1
  ) k
  ORDER BY h.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.artist_image_backfill_candidates(integer) TO service_role;
