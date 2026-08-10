-- 0257 — FAZ EŞLEŞME-V2 · FAZ 2: yeni skor fonksiyonları
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md
-- Taban: docs/decisions/eslesme-v2-faz1-olcum-tabani.md
--
-- 🚫 BU MIGRATION HİÇBİR ŞEYİ BAĞLAMAZ. Yeni fonksiyonlar yazılır ama
--    `build_match_batch` / `get_suggestions` / `_affinity_pct` DEĞİŞMEZ.
--    Amaç: ölçüm yapılabilsin, geri dönüş yolu açık kalsın (plan FAZ 2).
--
-- Efendim'in kararları (2026-08-10) — hepsi algo_params'ta, koda gömülmez:
--   ağırlık 0.60 müzik · 0.25 tür · 0.15 davranış
--   ham sayıda kalınacak (taban/kademe YOK)

-- ═══════════════════════════════════════════════════════════════════
-- 1. Ağırlık parametreleri
-- ═══════════════════════════════════════════════════════════════════
INSERT INTO public.algo_params (key, value) VALUES
  ('match_w_music',    0.60),
  ('match_w_genre',    0.25),
  ('match_w_behavior', 0.15)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ═══════════════════════════════════════════════════════════════════
-- 2. pair_overlap_raw — DÜZ ortak sayısı (ağırlık YOK)
-- ═══════════════════════════════════════════════════════════════════
-- Efendim: "bir şeyi ne kadar çok dinlediğime göre bir ağırlıkla
-- hesaplama vs olmadan, direkt iki kullanıcının dinlediği şarkılar +
-- sanatçılar üstünden örtüşme sayıları."
--
-- ⚠ ÖLÇÜLDÜ (561 çift): ham sayı doğru sıralıyor —
--   gerçek kullanıcılar 911 · 436 · 240, test profilleri <24.
-- ⚠ Oransal normalizasyon DENENDİ ve TERSİNE BOZUYOR: 4 şarkılık iki
--   test profili "oran 1,75" ile tepeye çıkıyor. Bu yüzden ham sayı.
CREATE OR REPLACE FUNCTION public.pair_overlap_raw(a uuid, b uuid)
RETURNS TABLE (shared_tracks integer, shared_artists integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    (SELECT count(*)::int FROM (
       SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id = a
       INTERSECT
       SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id = b
     ) x),
    (SELECT count(*)::int FROM (
       SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id = a
       INTERSECT
       SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id = b
     ) y);
$$;

COMMENT ON FUNCTION public.pair_overlap_raw(uuid, uuid) IS
  'FAZ EŞLEŞME-V2: düz ortak şarkı + ortak sanatçı sayısı. Ağırlık yok, '
  'normalizasyon yok — ham sayı kendi güven çarpanını üretir (ölçüldü).';

-- ═══════════════════════════════════════════════════════════════════
-- 3. behavior_affinity — ÜÇ parametre (shuffle · saat · keşif)
-- ═══════════════════════════════════════════════════════════════════
-- Efendim: "shuffle oranı benzerliği, keşif oranı ve günün en çok
-- dinlenen saati benzerliği, onun dışındakiler egale edilsin."
--
-- ⚠ Üç veri de `user_taste_profile`'da ZATEN VAR (33/33 dolu, ölçüldü).
--   Yeni tablo gerekmedi. Efendim'in tarif ettiği keşif formülü
--   (benzersiz/toplam) mevcut `exploration_rate` ile korelasyon 1,000 —
--   aynı şey, yeniden hesaplanmadı.
CREATE OR REPLACE FUNCTION public.behavior_affinity(a uuid, b uuid)
RETURNS real
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  sa numeric; sb numeric;   -- shuffle
  ea numeric; eb numeric;   -- keşif (exploration)
  ha integer; hb integer;   -- zirve saat
  d_shuffle real; d_kesif real; d_saat real;
  -- ⚠ ÖLÇÜLDÜ: exploration_rate bandı 0,060–0,165 (sapma 0,032).
  --   Ham fark kullanılırsa en uzak iki kullanıcı bile 0,90 yakınlık
  --   alır — sinyal ölür. Bant genişliğine normalize ediliyor.
  c_kesif_bant CONSTANT numeric := 0.105;
BEGIN
  SELECT shuffle_reliance, exploration_rate, peak_hour INTO sa, ea, ha
  FROM public.user_taste_profile WHERE user_id = a;
  SELECT shuffle_reliance, exploration_rate, peak_hour INTO sb, eb, hb
  FROM public.user_taste_profile WHERE user_id = b;

  -- Profil yoksa nötr 0.5 — "bilmiyorum" demek, "benzemiyor" değil.
  IF sa IS NULL OR sb IS NULL THEN RETURN 0.5; END IF;

  d_shuffle := 1.0 - LEAST(1.0, abs(COALESCE(sa,0) - COALESCE(sb,0)))::real;

  d_kesif := 1.0 - LEAST(1.0,
    abs(COALESCE(ea,0) - COALESCE(eb,0)) / c_kesif_bant)::real;

  -- ⚠ SAAT DAİRESELDİR: 23:00 ile 01:00 arası 2 saattir, 22 DEĞİL.
  --   Düz çıkarma yapılsaydı gece kuşları birbirinden EN UZAK görünürdü.
  IF ha IS NULL OR hb IS NULL THEN
    d_saat := 0.5;
  ELSE
    d_saat := 1.0 - (LEAST(abs(ha - hb), 24 - abs(ha - hb))::real / 12.0);
  END IF;

  RETURN GREATEST(0.0, LEAST(1.0, (d_shuffle + d_kesif + d_saat) / 3.0))::real;
END;
$$;

COMMENT ON FUNCTION public.behavior_affinity(uuid, uuid) IS
  'FAZ EŞLEŞME-V2: dinleme alışkanlığı yakınlığı — shuffle + keşif + '
  'zirve saat (dairesel). Eski behavior_similarity''nin yerini alır.';

-- ═══════════════════════════════════════════════════════════════════
-- 4. pair_score_v2 — TEK skor
-- ═══════════════════════════════════════════════════════════════════
-- 🔴 KIRMIZI ÇİZGİ: ortak = 0 ise skor 0. Davranış TEK BAŞINA asla
--    eşleşme üretmez.
--    Sebep (FAZ 1 tabanı): bugün ortak noktası sıfır olan 351 çift
--    ortalama %45 uyum görüyor — çünkü müzik sinyali sıfırken
--    `behavior_similarity` tek başına konuşuyor. Bu yalan.
--
-- Ölçek: ln(1 + ortak). Sıralama ham sayıyla BİREBİR aynı kalır
-- (logaritma monoton), yalnız gösterim düzelir. Ham 1..911 aralığı
-- log'da 0,69..6,82'ye oturuyor (ölçüldü).
CREATE OR REPLACE FUNCTION public.pair_score_v2(a uuid, b uuid)
RETURNS TABLE (
  score real,
  shared_tracks integer,
  shared_artists integer,
  music_component real,
  genre_component real,
  behavior_component real
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  ov RECORD;
  toplam integer;
  s_music real; s_genre real; s_behav real;
  w_m real; w_g real; w_b real;
  -- ln(1+911) ≈ 6,82 → üst uç referansı. Ölçek doyumu bu değere göre.
  c_log_max CONSTANT real := 6.82;
BEGIN
  SELECT * INTO ov FROM public.pair_overlap_raw(a, b);
  toplam := COALESCE(ov.shared_tracks,0) + COALESCE(ov.shared_artists,0);

  shared_tracks  := COALESCE(ov.shared_tracks, 0);
  shared_artists := COALESCE(ov.shared_artists, 0);

  -- 🔴 Ortak nokta yoksa BURADA BİTER.
  IF toplam <= 0 THEN
    score := 0; music_component := 0; genre_component := 0;
    behavior_component := 0;
    RETURN NEXT; RETURN;
  END IF;

  s_music := LEAST(1.0, ln(1.0 + toplam)::real / c_log_max);

  SELECT public.genre_cosine(ga.vector, gb.vector) INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id = a AND gb.user_id = b;
  s_genre := COALESCE(s_genre, 0);

  s_behav := public.behavior_affinity(a, b);

  SELECT COALESCE((SELECT value FROM public.algo_params WHERE key='match_w_music'),    0.60),
         COALESCE((SELECT value FROM public.algo_params WHERE key='match_w_genre'),    0.25),
         COALESCE((SELECT value FROM public.algo_params WHERE key='match_w_behavior'), 0.15)
  INTO w_m, w_g, w_b;

  score := (w_m * s_music + w_g * s_genre + w_b * s_behav)::real;
  music_component    := s_music;
  genre_component    := s_genre;
  behavior_component := s_behav;
  RETURN NEXT;
END;
$$;

COMMENT ON FUNCTION public.pair_score_v2(uuid, uuid) IS
  'FAZ EŞLEŞME-V2 tek skor: 0.60 müzik + 0.25 tür + 0.15 davranış. '
  'ortak=0 ise skor 0 — davranış tek başına eşleşme üretemez.';

-- ═══════════════════════════════════════════════════════════════════
-- 5. NÖBETÇİ — sözleşme ve kırmızı çizgi doğrulaması
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ Nöbetçi düzeltmeyle AYNI ölçüyü kullanmamalı (prosrc dersi).
--   Burada fonksiyonun İÇİNE değil, SONUCUNA bakılıyor.
DO $$
DECLARE
  v_sifir int;
  v_gercek int;
  v_sira boolean;
BEGIN
  -- 1) ortak=0 olan çiftlerin skoru GERÇEKTEN 0 mı?
  SELECT count(*) INTO v_sifir
  FROM (
    SELECT a.user_id ua, b.user_id ub
    FROM public.social_profiles a JOIN public.social_profiles b ON a.user_id < b.user_id
    WHERE a.deleted_at IS NULL AND b.deleted_at IS NULL
  ) c
  CROSS JOIN LATERAL public.pair_score_v2(c.ua, c.ub) s
  WHERE s.shared_tracks + s.shared_artists = 0 AND s.score <> 0;

  IF v_sifir > 0 THEN
    RAISE EXCEPTION 'KIRMIZI ÇİZGİ İHLALİ: ortak=0 olan % çiftin skoru 0 değil', v_sifir;
  END IF;

  -- 2) sıralama korunuyor mu? En yüksek skorlu çift ugur↔Ferzan olmalı
  --    (ham 911 — FAZ 1 tabanında ölçüldü).
  SELECT count(*) INTO v_gercek
  FROM (
    SELECT a.username na, b.username nb, s.score
    FROM public.social_profiles a
    JOIN public.social_profiles b ON a.user_id < b.user_id
    CROSS JOIN LATERAL public.pair_score_v2(a.user_id, b.user_id) s
    WHERE a.deleted_at IS NULL AND b.deleted_at IS NULL
    ORDER BY s.score DESC LIMIT 1
  ) t
  WHERE (na, nb) IN (('ugur','Ferzan'), ('Ferzan','ugur'));

  IF v_gercek <> 1 THEN
    RAISE WARNING 'Sıralama beklenenden farklı — en yüksek çift ugur↔Ferzan değil. '
                  'Veri değişmiş olabilir, FAZ 1 tabanı yeniden okunmalı.';
  END IF;
END;
$$;
