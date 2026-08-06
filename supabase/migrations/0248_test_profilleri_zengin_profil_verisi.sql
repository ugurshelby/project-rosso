-- ============================================================
-- 0248_test_profilleri_zengin_profil_verisi.sql
-- KIRIK 3 — test profillerinin profil sayfası BOŞ görünüyordu.
--
-- ⚠ ÖLÇÜLEN KIRIK (2026-08-06, Efendim'in testi):
--   "Dinleme kartında neredeyse hiç veri yok, sözler kartında iki kısa metin,
--    kullanıcının kendi profilindeki birçok kart test profillerinde yok."
--
--   Ölçüm — profil sayfasının okuduğu HER kaynak:
--   | kaynak              | ugur | test profilleri |
--   |---------------------|------|-----------------|
--   | user_taste_profile  |   1  | 1 ✅            |
--   | user_genre_vectors  |   1  | 1 ✅            |
--   | profile_interests   |   8  | 7 ✅            |
--   | profile_prompts     |   2  | 2-3 ✅          |
--   | **user_stats_pkg**  | **1**| **0** ❌       |
--   | **user_top_strips** |**40**| **3-11** ❌    |
--
--   İki gerçek boşluk: `stats_pkg` HİÇ yok (dinleme kartı bundan besleniyor),
--   `top_strips` yalnız `now` şeridine sahip — `evergreen` şeridi HİÇ YOK
--   (Efendim'de 20 now + 20 evergreen).
--
-- ══ YAKLAŞIM: uydurma DEĞİL, kendi verilerinden türetilmiş ═══════════════
--   Sayıları elle yazmıyorum. Her profilin `user_track_weights` +
--   `play_events` kayıtlarından hesaplıyorum. Böylece dinleme süresi ↔ şarkı
--   sayısı ↔ tür dağılımı birbiriyle tutarlı olur; profil "dolu ama saçma"
--   görünmez.
--
-- ⚠ TEST PROFİLİ ÖLÇÜTÜ: `public._is_test_profile()` (0244'te tanımlı,
--   < 1000 play_event). KENDİ ölçütümü uydurmuyorum — iki farklı tanım
--   olsaydı bir migration'ın "test" saydığını diğeri organik sayardı.
--   Ölçüldü: 31 test profili, organik = yanki · ugur · Ferzan.
--
-- ⚠ PROMPT ANAHTARLARI ÖLÇÜLDÜ: sözlük İngilizce anahtar kullanıyor
--   (`cried_live`, `three_am`, `on_repeat`, …). Türkçe anahtar uydursaydım
--   UI'da boş basardı — anahtar sözlükte yoksa metin çözülmez.
-- ============================================================

-- ── 1) Eksik `evergreen` şeritlerini üret ───────────────────────────────────
-- `now` şeridi zaten var (0224). Evergreen = is_evergreen ağırlıkları.
INSERT INTO public.user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight)
SELECT x.user_id, 'evergreen', x.sira, x.merge_key, x.id, x.title, x.artist, x.final_weight
FROM (
  SELECT w.user_id, w.merge_key, t.id, t.title, t.artist, w.final_weight,
         row_number() OVER (PARTITION BY w.user_id ORDER BY w.final_weight DESC)::int AS sira
  FROM public.user_track_weights w
  JOIN public.social_profiles sp ON sp.user_id = w.user_id
  -- ⚠ `tracks` tablosunda `merge_key` YOK ve sanatçı `artists` (DİZİ).
  --   Bağlantı merge_key'in kendisinden kurulur: "başlık|sanatçı" (küçük harf).
  LEFT JOIN LATERAL (
    SELECT tr.id, tr.title, tr.artists[1] AS artist FROM public.tracks tr
    WHERE lower(tr.title) = split_part(w.merge_key, '|', 1) LIMIT 1
  ) t ON TRUE
  WHERE public._is_test_profile(sp.user_id)
    AND w.is_evergreen
    AND t.title IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.user_top_strips s
      WHERE s.user_id = w.user_id AND s.strip = 'evergreen'
    )
) x
WHERE x.sira <= 20;

-- ── 2) `now` şeridini 20'ye tamamla ─────────────────────────────────────────
-- Ölçüldü: test profillerinde 3-11 satır vardı, Efendim'de 20.
INSERT INTO public.user_top_strips (user_id, strip, rank, merge_key, track_id, title, artist, weight)
SELECT x.user_id, 'now', x.yeni_rank, x.merge_key, x.id, x.title, x.artist, x.final_weight
FROM (
  SELECT w.user_id, w.merge_key, t.id, t.title, t.artist, w.final_weight,
         (SELECT COALESCE(max(s.rank), 0) FROM public.user_top_strips s
          WHERE s.user_id = w.user_id AND s.strip = 'now')
         + row_number() OVER (PARTITION BY w.user_id ORDER BY w.final_weight DESC)::int AS yeni_rank
  FROM public.user_track_weights w
  JOIN public.social_profiles sp ON sp.user_id = w.user_id
  -- ⚠ `tracks` tablosunda `merge_key` YOK ve sanatçı `artists` (DİZİ).
  --   Bağlantı merge_key'in kendisinden kurulur: "başlık|sanatçı" (küçük harf).
  LEFT JOIN LATERAL (
    SELECT tr.id, tr.title, tr.artists[1] AS artist FROM public.tracks tr
    WHERE lower(tr.title) = split_part(w.merge_key, '|', 1) LIMIT 1
  ) t ON TRUE
  WHERE public._is_test_profile(sp.user_id)
    AND NOT w.is_evergreen
    AND t.title IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.user_top_strips s2
      WHERE s2.user_id = w.user_id AND s2.strip = 'now' AND s2.merge_key = w.merge_key
    )
) x
WHERE x.yeni_rank <= 20;

-- ── 3) `user_stats_pkg` — dinleme kartının kaynağı ─────────────────────────
-- ⚠ Payload şekli Efendim'inkiyle BİREBİR: genres[] · total_ms · total_ms_1y
--   · unique_tracks · unique_artists. Okuyucu tek bir şekil bekliyor.
INSERT INTO public.user_stats_pkg (user_id, payload, generated_at)
SELECT
  sp.user_id,
  jsonb_build_object(
    'genres', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('genre', g.genre, 'play_count', g.adet)
                       ORDER BY g.adet DESC)
      FROM (
        SELECT lower(tg.genre) AS genre, count(*)::int AS adet
        FROM public.play_events pe
        JOIN public.tracks tr ON tr.id = pe.track_id
        CROSS JOIN LATERAL unnest(COALESCE(tr.genres, ARRAY[]::text[])) AS tg(genre)
        WHERE pe.user_id = sp.user_id
        GROUP BY lower(tg.genre)
        ORDER BY count(*) DESC
        LIMIT 20
      ) g
    ), '[]'::jsonb),
    'total_ms',      COALESCE((SELECT sum(pe.ms_played)::bigint FROM public.play_events pe WHERE pe.user_id = sp.user_id), 0),
    'total_ms_1y',   COALESCE((SELECT sum(pe.ms_played)::bigint FROM public.play_events pe
                               WHERE pe.user_id = sp.user_id AND pe.played_at > now() - interval '1 year'), 0),
    'unique_tracks', COALESCE((SELECT count(DISTINCT w.merge_key)::int FROM public.user_track_weights w WHERE w.user_id = sp.user_id), 0),
    -- ⚠ Sanatçı merge_key'in İKİNCİ parçası ("başlık|sanatçı") — `tracks`
    --   tablosuna JOIN gerekmez, orada `merge_key` sütunu zaten yok.
    'unique_artists',COALESCE((SELECT count(DISTINCT split_part(w.merge_key, '|', 2))::int
                               FROM public.user_track_weights w
                               WHERE w.user_id = sp.user_id
                                 AND split_part(w.merge_key, '|', 2) <> ''), 0)
  ),
  now()
FROM public.social_profiles sp
WHERE public._is_test_profile(sp.user_id)
ON CONFLICT (user_id) DO UPDATE
  SET payload = EXCLUDED.payload, generated_at = EXCLUDED.generated_at;

-- ── 4) Sözler (`profile_prompts`) — 2-3'ten 5'e ────────────────────────────
-- Efendim: "Sözler kartında yalnızca iki kısa metin var."
-- ⚠ Anahtarlar ÖLÇÜLEN sözlükten: cried_live · three_am · on_repeat ·
--   guilty_pleasure · desert_island · first_album · first_song.
INSERT INTO public.profile_prompts (user_id, prompt_key, answer, position)
SELECT sp.user_id, v.anahtar, v.cevap, v.sira
FROM public.social_profiles sp
CROSS JOIN LATERAL (
  VALUES
    ('three_am',       'Gece üçte kulaklık takıp şehri dinlemek gibi bir şey; sözler daha başka geliyor.', 4),
    ('guilty_pleasure','Kimseye söylemem ama listemde utanmadan tekrar tekrar açtığım fazlasıyla neşeli bir şarkı var.', 5),
    ('on_repeat',      'Bir şarkıyı sevdiysem yirmi kez üst üste dinlerim, sonra aylarca elimi sürmem.', 6)
) AS v(anahtar, cevap, sira)
WHERE public._is_test_profile(sp.user_id)
  AND NOT EXISTS (
    SELECT 1 FROM public.profile_prompts p
    WHERE p.user_id = sp.user_id AND p.prompt_key = v.anahtar
  );

-- ── DOĞRULAMA NÖBETÇİSİ ────────────────────────────────────────────────────
-- ⚠ "Başarılı döndü" kanıt değildir (CLAUDE.md §2). Sonucu ölç, tutmazsa patla.
DO $$
DECLARE
  v_stats_eksik INT;
  v_evergreen_eksik INT;
  v_organik_bozuldu INT;
BEGIN
  SELECT count(*) INTO v_stats_eksik
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND NOT EXISTS (SELECT 1 FROM public.user_stats_pkg k WHERE k.user_id = sp.user_id);

  SELECT count(*) INTO v_evergreen_eksik
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND EXISTS (SELECT 1 FROM public.user_track_weights w
                WHERE w.user_id = sp.user_id AND w.is_evergreen)
    AND NOT EXISTS (SELECT 1 FROM public.user_top_strips s
                    WHERE s.user_id = sp.user_id AND s.strip = 'evergreen');

  -- 🔴 KIRMIZI ÇİZGİ: organik kullanıcıların verisi DEĞİŞMEMELİ.
  SELECT count(*) INTO v_organik_bozuldu
  FROM public.social_profiles sp
  WHERE sp.username IN ('ugur','Ferzan','yanki')
    AND (SELECT count(*) FROM public.user_top_strips s WHERE s.user_id = sp.user_id) = 0;

  IF v_stats_eksik > 0 THEN
    RAISE EXCEPTION 'KIRIK 3: % test profilinde hala stats_pkg YOK', v_stats_eksik;
  END IF;
  IF v_evergreen_eksik > 0 THEN
    RAISE EXCEPTION 'KIRIK 3: % test profilinde evergreen serit YOK', v_evergreen_eksik;
  END IF;
  IF v_organik_bozuldu > 0 THEN
    RAISE EXCEPTION 'KIRMIZI: organik kullanicinin seritleri kayboldu';
  END IF;

  RAISE NOTICE 'KIRIK 3 OK: stats_pkg + evergreen serit + sozler dolduruldu';
END $$;
