-- ═══════════════════════════════════════════════════════════════════════════
-- 0314 — Katman A: Paylaşılan katalog zekâsı (catalog_ai_enrichment)
--
-- KAYNAK: docs/reference/rosso-ai-integration.md §3 (FAZ 1 / Adım 1).
--   Enrichment KULLANICIYA ÖZEL DEĞİL, katalog seviyesinde globaldir (§3.4):
--   A kullanıcısı için zenginleştirilen sanatçı, B ve C için yeniden AI
--   çağrısı yapılmadan kullanılır. 5 Premium kullanıcının bütçesi, tüm
--   Rosso veritabanını zenginleştiren kalıcı bir yatırıma dönüşür.
--
-- 🔴 SPEC'TEN ZORUNLU SAPMA — SANATÇI İSİM UZAYI (2026-09-19 ölçümü):
--   Spec revizyon §2, `item_id` için `sp:artist:<spotify_artist_id>` diyor.
--   ÖLÇÜLDÜ: `tracks.spotify_artist_ids` 28.694 kaydın TAMAMINDA boş
--   (`count(*) filter (where array_length(spotify_artist_ids,1) > 0)` = 0).
--   Yani o isim uzayı bugün uygulanamaz — elimizde yalnız sanatçı ADI var.
--
--   Çözüm: sanatçılar `name:artist:<normalize_edilmis_ad>` ile anahtarlanır.
--   Parçalar spec'e uyar (`sp:track:<spotify_id>`, 28.526/28.694 kayıtta var).
--   `catalog_item_id()` bu kuralı TEK YERDE tutar; ileride artist id'leri
--   dolduğunda yalnız o fonksiyon değişir, çağıran kod değişmez.
--
-- Ground truth KORUNUR: `tracks.genres` (Last.fm/Deezer) hiç değişmez;
-- AI çıktısı bu AYRI tabloda versiyonlanır (§3.3).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Tablo ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.catalog_ai_enrichment (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id             text NOT NULL,
  item_type           text NOT NULL CHECK (item_type IN ('track', 'artist', 'album')),
  primary_genre       text NOT NULL,
  subgenres           text[] NOT NULL DEFAULT '{}',
  moods               text[] NOT NULL DEFAULT '{}',
  vibe                text[] NOT NULL DEFAULT '{}',
  energy_character    text CHECK (energy_character IN ('low', 'medium', 'high', 'explosive')),
  tempo_character     text CHECK (tempo_character IN ('slow', 'mid-tempo', 'up-tempo', 'variable')),
  sonic_character     text[] NOT NULL DEFAULT '{}',
  language            text,
  era_context         text,
  confidence_score    real NOT NULL CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0),
  enrichment_version  int  NOT NULL DEFAULT 1,
  model_used          text NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, item_type)
);

COMMENT ON TABLE public.catalog_ai_enrichment IS
  '0314 (spec §3) — Paylaşılan katalog zekâsı. Kullanıcıya özel DEĞİL, global. '
  'tracks.genres (Last.fm/Deezer) ground truth olarak korunur, burası AI katmanı.';

COMMENT ON COLUMN public.catalog_ai_enrichment.item_id IS
  'İsim uzayı: sp:track:<spotify_id> | name:artist:<normalize_ad>. Sanatçıda '
  'ad kullanılıyor çünkü tracks.spotify_artist_ids tamamen boş (2026-09-19).';

CREATE INDEX IF NOT EXISTS idx_catalog_enrichment_lookup
  ON public.catalog_ai_enrichment (item_id, item_type);

ALTER TABLE public.catalog_ai_enrichment ENABLE ROW LEVEL SECURITY;
-- Policy YOK — şimdilik yalnız service_role. Bu veri hiçbir UI yüzeyinde
-- kullanılmıyor; en az yetki ilkesi gereği kapalı başlıyor. UI'a bağlanacağı
-- gün `TO authenticated` bir SELECT policy'si eklenir (katalog verisi,
-- kullanıcıya özel bir şey içermiyor).

-- ── 2) İsim uzayı tek kaynak ──────────────────────────────────────────────
/**
 * Katalog öğesi anahtarı üretir. TEK YER — isim uzayı kuralı burada yaşar.
 * Sanatçı adı normalize edilir (küçük harf, kenar boşlukları, çoklu boşluk),
 * böylece "Tame Impala " ile "tame impala" aynı satıra düşer.
 */
CREATE OR REPLACE FUNCTION public.catalog_item_id(p_item_type text, p_key text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_key IS NULL OR btrim(p_key) = '' THEN NULL
    WHEN p_item_type = 'track'  THEN 'sp:track:'  || p_key
    WHEN p_item_type = 'album'  THEN 'sp:album:'  || p_key
    WHEN p_item_type = 'artist' THEN 'name:artist:' || regexp_replace(lower(btrim(p_key)), '\s+', ' ', 'g')
    ELSE NULL
  END;
$$;

-- ── 3) Önceliklendirme (§3.2) ─────────────────────────────────────────────
/**
 * Zenginleştirilecek PARÇA adayları.
 *
 * §3.2 formülü: Skor = (Play Count × 0.5) + (Tazelik × 0.3) + (Tekrar × 0.2)
 * Üç bileşen de 0..1'e normalize edilir, yoksa "play count" diğer ikisini ezerdi.
 *
 * Tüm kullanıcıların dinlemesi TOPLANIR — enrichment global olduğu için
 * önceliklendirme de global olmalı (§3.4).
 *
 * Zaten zenginleştirilmiş öğeler DÖNMEZ: aynı şey için ikinci kez ödeme yapılmaz.
 */
CREATE OR REPLACE FUNCTION public.catalog_enrichment_track_adaylari(p_limit int DEFAULT 50)
RETURNS TABLE (
  item_id      text,
  track_id     uuid,
  title        text,
  artist_name  text,
  album        text,
  release_year int,
  bilinen_tur  text,
  oncelik      numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH istatistik AS (
    SELECT
      pe.track_id,
      count(*)::numeric                                   AS calma,
      max(pe.played_at)                                   AS son_calma,
      count(DISTINCT pe.played_at::date)::numeric         AS farkli_gun
    FROM public.play_events pe
    WHERE pe.incognito_mode = false
    GROUP BY pe.track_id
  ),
  tavan AS (
    SELECT
      greatest(max(calma), 1)      AS max_calma,
      greatest(max(farkli_gun), 1) AS max_gun
    FROM istatistik
  ),
  puanli AS (
    SELECT
      t.id AS track_id,
      t.title,
      t.artists[1] AS artist_name,
      t.album,
      t.release_year,
      CASE WHEN array_length(t.genres, 1) > 0 THEN array_to_string(t.genres[1:3], ', ') ELSE NULL END AS bilinen_tur,
      public.catalog_item_id('track', t.spotify_id) AS item_id,
      round((
          0.5 * (ln(1 + i.calma) / ln(1 + (SELECT max_calma FROM tavan)))
        + 0.3 * greatest(0, 1 - (extract(epoch FROM (now() - i.son_calma)) / 86400.0) / 365.0)
        + 0.2 * (ln(1 + i.farkli_gun) / ln(1 + (SELECT max_gun FROM tavan)))
      )::numeric, 4) AS oncelik
    FROM istatistik i
    JOIN public.tracks t ON t.id = i.track_id
    WHERE t.spotify_id IS NOT NULL
      AND t.title IS NOT NULL
      AND array_length(t.artists, 1) > 0
  )
  SELECT p.item_id, p.track_id, p.title, p.artist_name, p.album, p.release_year, p.bilinen_tur, p.oncelik
  FROM puanli p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.catalog_ai_enrichment e
    WHERE e.item_id = p.item_id AND e.item_type = 'track'
  )
  ORDER BY p.oncelik DESC
  LIMIT greatest(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION public.catalog_enrichment_track_adaylari(int) TO service_role;

/** Aynı önceliklendirme SANATÇI için (ad bazlı anahtarla). */
CREATE OR REPLACE FUNCTION public.catalog_enrichment_artist_adaylari(p_limit int DEFAULT 25)
RETURNS TABLE (
  item_id       text,
  artist_name   text,
  ornek_parcalar text,
  bilinen_tur   text,
  oncelik       numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH istatistik AS (
    SELECT
      t.artists[1]                                AS artist_name,
      count(*)::numeric                           AS calma,
      max(pe.played_at)                           AS son_calma,
      count(DISTINCT pe.played_at::date)::numeric AS farkli_gun
    FROM public.play_events pe
    JOIN public.tracks t ON t.id = pe.track_id
    WHERE pe.incognito_mode = false
      AND array_length(t.artists, 1) > 0
    GROUP BY t.artists[1]
  ),
  tavan AS (
    SELECT greatest(max(calma), 1) AS max_calma, greatest(max(farkli_gun), 1) AS max_gun
    FROM istatistik
  ),
  puanli AS (
    SELECT
      i.artist_name,
      public.catalog_item_id('artist', i.artist_name) AS item_id,
      round((
          0.5 * (ln(1 + i.calma) / ln(1 + (SELECT max_calma FROM tavan)))
        + 0.3 * greatest(0, 1 - (extract(epoch FROM (now() - i.son_calma)) / 86400.0) / 365.0)
        + 0.2 * (ln(1 + i.farkli_gun) / ln(1 + (SELECT max_gun FROM tavan)))
      )::numeric, 4) AS oncelik
    FROM istatistik i
  )
  SELECT
    p.item_id,
    p.artist_name,
    -- Modele sanatçının kim olduğunu hatırlatan 3 örnek parça (§2 "salt ID verilmez").
    (SELECT string_agg(x.title, ' / ')
       FROM (SELECT t2.title FROM public.tracks t2
             WHERE t2.artists[1] = p.artist_name AND t2.title IS NOT NULL
             ORDER BY t2.title LIMIT 3) x)                        AS ornek_parcalar,
    (SELECT array_to_string(t3.genres[1:3], ', ') FROM public.tracks t3
      WHERE t3.artists[1] = p.artist_name AND array_length(t3.genres,1) > 0
      LIMIT 1)                                                    AS bilinen_tur,
    p.oncelik
  FROM puanli p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.catalog_ai_enrichment e
    WHERE e.item_id = p.item_id AND e.item_type = 'artist'
  )
  ORDER BY p.oncelik DESC
  LIMIT greatest(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION public.catalog_enrichment_artist_adaylari(int) TO service_role;

-- ── 4) Güvenli yazma ucu ──────────────────────────────────────────────────
/**
 * AI enrichment sonucunu yazar. TS tarafındaki doğrulamadan BAĞIMSIZ ikinci
 * bariyer: CHECK'lere uymayan enerji/tempo değerleri NULL'a düşürülür (satır
 * tamamen kaybolmasın), boş primary_genre reddedilir.
 *
 * `p_items` beklenen şekil (jsonb dizi):
 *   [{ "item_id": "...", "primary_genre": "...", "subgenres": [...], ... }]
 */
CREATE OR REPLACE FUNCTION public.save_catalog_enrichment(
  p_item_type text,
  p_model     text,
  p_items     jsonb
)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_yazilan int := 0;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_item_type NOT IN ('track', 'artist', 'album') THEN
    RAISE EXCEPTION 'gecersiz item_type: %', p_item_type;
  END IF;

  INSERT INTO public.catalog_ai_enrichment AS c (
    item_id, item_type, primary_genre, subgenres, moods, vibe,
    energy_character, tempo_character, sonic_character,
    language, era_context, confidence_score, model_used, updated_at
  )
  SELECT
    e.item_id,
    p_item_type,
    left(e.primary_genre, 80),
    coalesce(e.subgenres, '{}')::text[],
    coalesce(e.moods, '{}')::text[],
    coalesce(e.vibe, '{}')::text[],
    -- Modelin uydurduğu bir değer CHECK'i patlatıp TÜM batch'i düşürmesin:
    -- geçersizse NULL'a düşür, satırın kalanı korunur.
    CASE WHEN e.energy_character IN ('low','medium','high','explosive') THEN e.energy_character END,
    CASE WHEN e.tempo_character IN ('slow','mid-tempo','up-tempo','variable') THEN e.tempo_character END,
    coalesce(e.sonic_character, '{}')::text[],
    left(e.language, 40),
    left(e.era_context, 80),
    least(greatest(coalesce(e.confidence_score, 0.5), 0.0), 1.0),
    p_model,
    now()
  FROM jsonb_to_recordset(p_items) AS e(
    item_id          text,
    primary_genre    text,
    subgenres        text[],
    moods            text[],
    vibe             text[],
    energy_character text,
    tempo_character  text,
    sonic_character  text[],
    language         text,
    era_context      text,
    confidence_score real
  )
  WHERE e.item_id IS NOT NULL
    AND btrim(coalesce(e.primary_genre, '')) <> ''
  ON CONFLICT (item_id, item_type) DO UPDATE
    SET primary_genre    = excluded.primary_genre,
        subgenres        = excluded.subgenres,
        moods            = excluded.moods,
        vibe             = excluded.vibe,
        energy_character = excluded.energy_character,
        tempo_character  = excluded.tempo_character,
        sonic_character  = excluded.sonic_character,
        language         = excluded.language,
        era_context      = excluded.era_context,
        confidence_score = excluded.confidence_score,
        model_used       = excluded.model_used,
        enrichment_version = c.enrichment_version + 1,
        updated_at       = now();

  GET DIAGNOSTICS v_yazilan = ROW_COUNT;
  RETURN v_yazilan;
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_catalog_enrichment(text, text, jsonb) TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — isim uzayı, önceliklendirme ve geçersiz-değer dayanıklılığı
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_id      text;
  v_aday    int;
  v_yazilan int;
  v_energy  text;
BEGIN
  -- 1. İsim uzayı normalizasyonu
  SELECT public.catalog_item_id('artist', '  Tame   Impala ') INTO v_id;
  IF v_id IS DISTINCT FROM 'name:artist:tame impala' THEN
    RAISE EXCEPTION '0314 KIRIK: artist normalizasyonu yanlis: %', v_id;
  END IF;

  SELECT public.catalog_item_id('track', 'abc123') INTO v_id;
  IF v_id IS DISTINCT FROM 'sp:track:abc123' THEN
    RAISE EXCEPTION '0314 KIRIK: track isim uzayi yanlis: %', v_id;
  END IF;

  -- 2. Önceliklendirme gerçek veri döndürüyor mu?
  SELECT count(*) INTO v_aday FROM public.catalog_enrichment_track_adaylari(10);
  IF v_aday = 0 THEN
    RAISE EXCEPTION '0314 KIRIK: track adayi hic donmedi (play_events bos olmamali)';
  END IF;

  -- 3. Geçersiz enerji değeri TÜM batch''i düşürmemeli, NULL''a düşmeli.
  SELECT public.save_catalog_enrichment('track', '__nobetci__', jsonb_build_array(
    jsonb_build_object(
      'item_id', 'sp:track:__nobetci__',
      'primary_genre', 'test-genre',
      'energy_character', 'UYDURMA_DEGER',
      'confidence_score', 0.9
    )
  )) INTO v_yazilan;

  IF v_yazilan <> 1 THEN
    RAISE EXCEPTION '0314 KIRIK: gecersiz enerji degeri tum batchi dusurdu';
  END IF;

  SELECT energy_character INTO v_energy
  FROM public.catalog_ai_enrichment WHERE item_id = 'sp:track:__nobetci__';
  IF v_energy IS NOT NULL THEN
    RAISE EXCEPTION '0314 KIRIK: gecersiz enerji NULL''a dusurulmedi: %', v_energy;
  END IF;

  DELETE FROM public.catalog_ai_enrichment WHERE model_used = '__nobetci__';

  RAISE NOTICE '0314 nobetci gecti: isim uzayi + oncelik (% aday) + gecersiz-deger dayanikliligi', v_aday;
END;
$$;
