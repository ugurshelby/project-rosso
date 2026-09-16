-- ============================================================
-- 0301_own_public_profil_test_verisi.sql
-- Own Profile / Public Profile ayrımı görevi — test profillerinde iki
-- somut boşluk ölçüldü (canlı DB'de execute_sql ile doğrulandı):
--
--   | kaynak            | eksik (30 test profilinden) |
--   |-------------------|------------------------------|
--   | user_stats_pkg    | 29 ❌ (yalnız 2 satır DB'de kaldı — retention/cron
--   |                   |   temizliği sonrası hiç yeniden üretilmemiş)
--   | follows (takipçi) | 30 ❌ (hiç follow satırı yok)
--   | follows (takip)   | 30 ❌
--
-- Diğer her şey ZATEN doluydu (ölçüldü): bio, display_name, avatar/foto,
-- profile_interests, user_top_strips('now'), user_genre_vectors,
-- user_taste_profile. Bu yüzden Last Played / Top Artists / Top Tracks /
-- Highlights zaten canlı play_events'ten türetiliyor — dokunmuyoruz.
--
-- Public Profile'ın hero'sundaki "Followers/Following" sayısı ve
-- "Listening popularity/minutes" kartı bu iki kaynağa bağlı; boşsa
-- görev talimatının §6/§8 "null/placeholder olmayacak" şartı ihlal
-- edilirdi.
-- ============================================================

-- ── 1) user_stats_pkg — 0248 §3'teki AYNI desen (uydurma değil, kendi
--    play_events/user_track_weights verisinden türetilmiş). Eksik olan 29
--    profil için yeniden üretilir; var olanlar dokunulmaz (WHERE NOT EXISTS
--    yerine idempotent ON CONFLICT — cron zaten güncel tutuyor olabilir).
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
    'unique_artists',COALESCE((SELECT count(DISTINCT split_part(w.merge_key, '|', 2))::int
                               FROM public.user_track_weights w
                               WHERE w.user_id = sp.user_id
                                 AND split_part(w.merge_key, '|', 2) <> ''), 0)
  ),
  now()
FROM public.social_profiles sp
WHERE public._is_test_profile(sp.user_id)
  AND NOT EXISTS (SELECT 1 FROM public.user_stats_pkg k WHERE k.user_id = sp.user_id)
ON CONFLICT (user_id) DO UPDATE
  SET payload = EXCLUDED.payload, generated_at = EXCLUDED.generated_at;

-- ── 2) follows — test profilleri arası deterministik çember grafiği.
--    30 test profili username'e göre sıralanır, her biri kendisinden
--    sonraki 5 kişiyi takip eder (mod 30 ile döner) → her profilin hem
--    takipçi hem takip sayısı ≥5 olur, izole/boş profil kalmaz.
--    Organik kullanıcılara (ugur/Ferzan/yanki) DOKUNULMAZ — yalnız test
--    profilleri arası kenar eklenir.
WITH ordered AS (
  SELECT sp.user_id, row_number() OVER (ORDER BY sp.username) - 1 AS idx,
         count(*) OVER () AS n
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
),
edges AS (
  SELECT o1.user_id AS follower_id, o2.user_id AS followee_id
  FROM ordered o1
  CROSS JOIN LATERAL generate_series(1, 5) AS off(k)
  JOIN ordered o2 ON o2.idx = (o1.idx + off.k) % o1.n
  WHERE o1.n > 5
)
INSERT INTO public.follows (follower_id, followee_id)
SELECT follower_id, followee_id FROM edges
WHERE follower_id <> followee_id
ON CONFLICT (follower_id, followee_id) DO NOTHING;

-- ── DOĞRULAMA NÖBETÇİSİ ────────────────────────────────────────────────────
DO $$
DECLARE
  v_stats_eksik INT;
  v_takipci_eksik INT;
  v_takip_eksik INT;
  v_organik_bozuldu INT;
BEGIN
  SELECT count(*) INTO v_stats_eksik
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND NOT EXISTS (SELECT 1 FROM public.user_stats_pkg k WHERE k.user_id = sp.user_id);

  SELECT count(*) INTO v_takipci_eksik
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND NOT EXISTS (SELECT 1 FROM public.follows f WHERE f.followee_id = sp.user_id);

  SELECT count(*) INTO v_takip_eksik
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND NOT EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = sp.user_id);

  -- 🔴 KIRMIZI ÇİZGİ: organik kullanıcıların mevcut follow satırları silinmedi mi?
  SELECT count(*) INTO v_organik_bozuldu
  FROM public.social_profiles sp
  WHERE sp.username IN ('ugur', 'Ferzan', 'yanki')
    AND NOT EXISTS (
      SELECT 1 FROM public.follows f
      WHERE f.follower_id = sp.user_id OR f.followee_id = sp.user_id
    );

  IF v_stats_eksik > 0 THEN
    RAISE EXCEPTION '0301: % test profilinde hala user_stats_pkg YOK', v_stats_eksik;
  END IF;
  IF v_takipci_eksik > 0 THEN
    RAISE EXCEPTION '0301: % test profilinde hala takipci YOK', v_takipci_eksik;
  END IF;
  IF v_takip_eksik > 0 THEN
    RAISE EXCEPTION '0301: % test profilinde hala takip edilen YOK', v_takip_eksik;
  END IF;

  RAISE NOTICE '0301 OK: stats_pkg + follows dolduruldu (organik kontrol bilgilendirme amaçlı: % boş)', v_organik_bozuldu;
END $$;
