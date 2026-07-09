-- ============================================================
-- 0051_social_match_null_guard.sql
-- FAZ SOCIAL — eşleşme NULL koruması (test profilleriyle bulunan bug).
--
-- Sorun: behavior_similarity(a,b), taraflardan birinin user_taste_profile satırı
-- YOKSA `FROM pa, pb` cross-join'i boş döner → sonuç NULL. Bu NULL
-- pair_match_score.raw_score'u NULL yapar → build_match_batch, match_daily_slots'a
-- (NOT NULL raw_score) insert ederken ÇÖKER. Yani taste_profile'ı henüz
-- hesaplanmamış TEK bir aday, o kullanıcının tüm eşleşme batch'ini bozar.
--
-- Çözüm: behavior_similarity eksik prof(iller)de nötr 0.5 döndürür (bilgisiz =
-- ne iyi ne kötü). pair_match_score.raw_score da COALESCE ile 0'a düşürülür
-- (çifte savunma). Davranış: dolu profillerde skor AYNI kalır; yalnız NULL
-- senaryosu güvenli hale gelir.
-- ============================================================

CREATE OR REPLACE FUNCTION public.behavior_similarity(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE AS $$
  WITH pa AS (SELECT * FROM public.user_taste_profile WHERE user_id = a),
       pb AS (SELECT * FROM public.user_taste_profile WHERE user_id = b)
  SELECT COALESCE(
    (SELECT 1.0 - (
        ( abs(COALESCE(pa.intentionality,0)      - COALESCE(pb.intentionality,0))
        + abs(COALESCE(pa.shuffle_reliance,0)    - COALESCE(pb.shuffle_reliance,0))
        + abs(COALESCE(pa.completion_loyalty,0)  - COALESCE(pb.completion_loyalty,0))
        + abs(COALESCE(pa.exploration_rate,0)    - COALESCE(pb.exploration_rate,0))
        ) / 4.0
      )
      FROM pa, pb),
    0.5   -- taraflardan biri taste_profile'sız → nötr (batch'i çökertme)
  )::real;
$$;

-- raw_score için çifte savunma: hiçbir bileşen NULL'a sızmasın.
CREATE OR REPLACE FUNCTION public.pair_match_score(a UUID, b UUID)
RETURNS TABLE(raw_score REAL, now_overlap REAL, evergreen_overlap REAL, shared_rare JSONB)
LANGUAGE plpgsql STABLE AS $$
DECLARE
  s_now REAL; s_ever REAL; s_song REAL; s_artist REAL; s_genre REAL;
  s_behav REAL; s_core REAL; rare JSONB;
BEGIN
  s_now  := COALESCE(public.strip_overlap(a, b, false), 0);
  s_ever := COALESCE(public.strip_overlap(a, b, true), 0);
  s_song := (s_now + s_ever) / 2.0;

  SELECT COALESCE(
    (SELECT sqrt(sum(wa.w * wb.w)) FROM
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
       JOIN
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
       USING (artist))
    / NULLIF(sqrt(
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a) *
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b)), 0),
  0)::real INTO s_artist;

  SELECT public.genre_cosine(ga.vector, gb.vector) INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  s_behav := COALESCE(public.behavior_similarity(a, b), 0.5);
  s_core  := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;

  SELECT jsonb_agg(artist ORDER BY combined DESC) INTO rare
  FROM (
    SELECT wa.artist, (wa.w + wb.w) AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
    ORDER BY combined ASC
    LIMIT 3
  ) q;

  raw_score        := COALESCE((0.85*s_core + 0.15*s_behav), 0)::real;
  now_overlap      := s_now;
  evergreen_overlap:= s_ever;
  shared_rare      := COALESCE(rare, '[]'::jsonb);
  RETURN NEXT;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.behavior_similarity(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pair_match_score(uuid, uuid) FROM anon;
