-- ============================================================
-- 0234_shared_rare_secim_olcutu.sql
-- Plan 10 FAZ 9 (4/4) — `shared_rare` konuşma açıcı seçim ölçütü.
--
-- ⚠ ÜRÜN YÜZEYİNDE EN GÖRÜNÜR HATA (ölçüldü 2026-08-06):
--   `shared_rare` kullanıcıya "ortak nadir sanatçılarınız" diye gösteriliyor.
--   Uğur ↔ Ferzan kartında çıkanlar ve Uğur'daki ham ağırlıkları:
--       Ahmet Kaya      → 0,000
--       Internet Money  → 0,000
--       Warkings        → 0,000
--   Yani kart, Efendim'in HİÇ DİNLEMEDİĞİ sanatçıları "ortak zevkiniz" diye
--   sunuyordu. Eski ölçüt `ORDER BY (wa+wb) ASC LIMIT 3` — en AZ dinlenen üçü.
--
-- ⚠ YENİ ÖLÇÜT: idf(s) yüksek VE min(ŵ_a, ŵ_b) bir tabanın üstünde.
--   Sıralama: idf(s) · min(ŵ_a, ŵ_b) DESC
--   → hem nadir (popülasyondan) hem GERÇEKTEN dinlenmiş (her iki tarafta)
--
--   Taban: her iki tarafın normalize ağırlığı > 0 ŞART. Bu, "0,000 ağırlıklı
--   sanatçı karta çıkmasın" kuralının ta kendisi.
--
-- ÖLÇÜLDÜ (uygulama sonrası): kart → Rei 6 · Dedublüman · Güneş
--   (Uğur ağırlıkları 522 / 710 / 272, 9-17 kişilik nadir sanatçılar)
--
-- ⚠ NOT: bu dosyadaki `pair_match_score` daha sonra 0235'te bileşen
--   düzeltmeleriyle (s_artist / conf) yeniden yazıldı.
-- ============================================================

CREATE OR REPLACE FUNCTION public.pair_match_score(a uuid, b uuid)
RETURNS TABLE(raw_score real, now_overlap real, evergreen_overlap real,
              shared_rare jsonb, shared_artist_count integer, shared_track_count integer)
LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $function$
DECLARE
  s_now REAL; s_ever REAL; s_song REAL; s_artist REAL; s_genre REAL;
  s_infer REAL; s_behav REAL; s_core REAL;
  rare JSONB; n_artists INT; n_tracks INT; confidence REAL;
  k_conf CONSTANT REAL := 50.0;
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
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

  SELECT public.genre_cosine(ga.vector, gb.vector)
  INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  s_infer := public.inference_genre_overlap(a, b);
  s_behav := public.behavior_similarity(a, b);

  IF s_infer IS NOT NULL THEN
    s_core := 0.36*s_song + 0.27*s_artist + 0.27*s_genre + 0.10*s_infer;
  ELSE
    s_core := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;
  END IF;

  -- ⚠ DEĞİŞTİ (Plan 10 FAZ 9): nadir konuşma açıcıları.
  -- ESKİ: ORDER BY (wa+wb) ASC LIMIT 3  → en AZ dinlenen üç (ağırlık 0,000 dahil)
  -- YENİ: idf yüksek VE her iki tarafta da GERÇEKTEN dinlenmiş
  WITH sinir AS (
    SELECT 2 AS alt,
           GREATEST(2, ceil((SELECT count(DISTINCT user_id) FROM public.user_track_weights) / 2.0))::int AS ust
  ),
  uygun AS (
    SELECT ai.artist, ai.idf FROM public.artist_idf ai CROSS JOIN sinir s
    WHERE ai.listener_count BETWEEN s.alt AND s.ust
  ),
  na AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a), 0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id=a GROUP BY w.artist HAVING sum(w.final_weight) > 0
  ),
  nb AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b), 0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id=b GROUP BY w.artist HAVING sum(w.final_weight) > 0
  )
  SELECT jsonb_agg(q.artist ORDER BY q.skor DESC) INTO rare
  FROM (
    SELECT na.artist, u.idf * LEAST(na.nw, nb.nw) AS skor
    FROM na JOIN nb USING (artist) JOIN uygun u USING (artist)
    ORDER BY skor DESC
    LIMIT 3
  ) q;

  SELECT count(*) INTO n_artists
  FROM (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=a) wa
  JOIN (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=b) wb
    USING (artist);

  SELECT count(*) INTO n_tracks
  FROM (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=a) ta
  JOIN (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=b) tb
    USING (merge_key);

  confidence := COALESCE(n_tracks, 0)::real / (COALESCE(n_tracks, 0)::real + k_conf);

  raw_score           := ((0.85*s_core + 0.15*s_behav) * confidence)::real;
  now_overlap         := s_now;
  evergreen_overlap   := s_ever;
  shared_rare         := COALESCE(rare, '[]'::jsonb);
  shared_artist_count := COALESCE(n_artists, 0);
  shared_track_count  := COALESCE(n_tracks, 0);
  RETURN NEXT;
END;
$function$;

DO $$
DECLARE
  v_ugur UUID; v_ferzan UUID; v_rare JSONB; v_sifir INT;
BEGIN
  SELECT user_id INTO v_ugur FROM public.social_profiles WHERE username='ugur';
  SELECT user_id INTO v_ferzan FROM public.social_profiles WHERE username='Ferzan';
  SELECT s.shared_rare INTO v_rare FROM public.pair_match_score(v_ugur, v_ferzan) s;

  -- ⚠ ASIL KABUL KRİTERİ: karta çıkan her sanatçının ağırlığı > 0 olmalı
  SELECT count(*) INTO v_sifir
  FROM jsonb_array_elements_text(COALESCE(v_rare,'[]'::jsonb)) AS x(artist)
  WHERE COALESCE((SELECT sum(final_weight) FROM public.user_track_weights w
                  WHERE w.user_id=v_ugur AND w.artist=x.artist), 0) <= 0;

  IF v_sifir > 0 THEN
    RAISE EXCEPTION 'FAZ9: shared_rare de % sanatcinin agirligi 0 — hic dinlenmemis', v_sifir;
  END IF;
  RAISE NOTICE 'FAZ9-3 OK: shared_rare = %', v_rare;
END $$;
