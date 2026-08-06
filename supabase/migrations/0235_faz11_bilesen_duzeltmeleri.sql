-- ============================================================
-- 0235_faz11_bilesen_duzeltmeleri.sql
-- Plan 10 FAZ 11 — pair_match_score bileşen düzeltmeleri (O2 + O3 + O6).
--
-- ══ O6: s_artist hem HATALI hem EŞDOĞRUSAL ═════════════════════════════════
--
--   Eski: √(Σ(Wa·Wb)) / √(ΣWa·ΣWb)   → 1/√n çöküşü (0225'te strip_overlap'ta
--         düzeltilen aynı hata sınıfı; burada düzeltilmemişti)
--
--   ⚠ Düz kosinüse çevirmek YETMEZ — ölçüldü (561 çift, 2026-08-06):
--         s_song ile korelasyon:  eski 0,667  →  düz kosinüs 0,858
--     Sanatçı ağırlıkları şarkı ağırlıklarının TOPLAMI olduğu için düz kosinüs
--     s_song'un neredeyse kopyası olur; 0,27 ağırlık boş yere harcanır ve
--     tür (0,27) + çıkarım (0,10) ezilir.
--
--   ✅ ÇÖZÜM (rapor önerisi, ölçümle onaylandı): sanatçı kosinüsü ORTAK
--      ŞARKILAR HARİÇ hesaplansın → "aynı sanatçıları seviyoruz ama FARKLI
--      şarkılarından". Ölçüldü: korelasyon 0,858 → 0,392, 498/561 çift pozitif.
--      Bileşen artık s_song'un ölçmediği GERÇEK bir sinyal taşıyor.
--
-- ══ O2: conf aynı kanıtı iki kez cezalandırıyor ════════════════════════════
--
--   Eski: conf = n_ORTAK / (n_ORTAK + 50)
--   Ama s_song zaten örtüşmeyi ölçüyor → örtüşme hem skora hem çarpana giriyor.
--   Ölçüldü: aylin_demir çekirdek uyumu selin'in %71'i, nihai skoru %51'i —
--   farkın yarısı conf cezasından.
--
--   ✅ ÇÖZÜM: güven KANIT HACMİNE bağlansın, örtüşmeye değil:
--        n_evidence = min(|A|, |B|)
--   ⚠ k seçimi ÖLÇÜLDÜ: kütüphane boyutu dağılımı P25=96, medyan=192,
--     min=47, max=3173. k=96 (P25) → medyan kullanıcıda conf=0,67,
--     küçük kütüphanede (47) 0,33, büyükte ~0,97.
--
-- ══ O3: s_behav sabit ofset ════════════════════════════════════════════════
--
--   Ölçüldü: 561 çiftin medyanı 0,945, %69'u 0,85 üstü.
--   ⚠ RAPORUN TEŞHİSİ YANLIŞ: "dört boyutun dar aralığı" demiş, ama ölçüldü —
--     shuffle_reliance 0,040-1,000 arası geziniyor, dar değil.
--     GERÇEK SEBEP: 4'e bölme. Tek boyutta 0,9 fark bile toplama 0,225 katkı
--     verir → benzerlik 0,775. Dört boyut BİRDEN uzaklaşmadıkça 1'e yakın kalır.
--
--   ✅ ÇÖZÜM: Manhattan/4 + Chebyshev karışımı. Tek boyutta büyük ayrılık
--      artık görünür olur.
--   ÖLÇÜLDÜ (uygulama sonrası): medyan 0,945 → 0,693, kapıyı geçen %69 → %20.
-- ============================================================

CREATE OR REPLACE FUNCTION public.behavior_similarity(a uuid, b uuid)
RETURNS real LANGUAGE sql STABLE SET search_path TO 'public' AS $function$
  WITH pa AS (SELECT * FROM public.user_taste_profile WHERE user_id = a),
       pb AS (SELECT * FROM public.user_taste_profile WHERE user_id = b),
       farklar AS (
         SELECT
           abs(COALESCE(pa.intentionality,0)     - COALESCE(pb.intentionality,0))     AS d1,
           abs(COALESCE(pa.shuffle_reliance,0)   - COALESCE(pb.shuffle_reliance,0))   AS d2,
           abs(COALESCE(pa.completion_loyalty,0) - COALESCE(pb.completion_loyalty,0)) AS d3,
           abs(COALESCE(pa.exploration_rate,0)   - COALESCE(pb.exploration_rate,0))   AS d4
         FROM pa, pb
       )
  SELECT COALESCE(
    (SELECT 1.0 - LEAST(1.0,
       -- Ortalama fark (Manhattan/4) TEK BAŞINA yetersiz: tek boyuttaki büyük
       -- ayrılığı 4'e bölerek gizliyor. En büyük farkı da katıyoruz ki
       -- "bir eksende tamamen zıt" çiftler ayrışsın.
       0.5 * ((d1 + d2 + d3 + d4) / 4.0) + 0.5 * GREATEST(d1, d2, d3, d4)
     ) FROM farklar),
    0.5
  )::real;
$function$;

COMMENT ON FUNCTION public.behavior_similarity(uuid, uuid) IS
  'Plan 10 FAZ 11: Manhattan/4 + Chebyshev karisimi. Saf Manhattan/4 sabit ofset '
  'uretiyordu (561 ciftin medyani 0,945, %69u 0,85 ustu) cunku tek boyuttaki '
  '0,9luk farki 4e bolup gizliyordu. Olculdu 2026-08-06.';

CREATE OR REPLACE FUNCTION public.pair_match_score(a uuid, b uuid)
RETURNS TABLE(raw_score real, now_overlap real, evergreen_overlap real,
              shared_rare jsonb, shared_artist_count integer, shared_track_count integer)
LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $function$
DECLARE
  s_now REAL; s_ever REAL; s_song REAL; s_artist REAL; s_genre REAL;
  s_infer REAL; s_behav REAL; s_core REAL;
  rare JSONB; n_artists INT; n_tracks INT; n_evidence INT; confidence REAL;
  -- ⚠ ÖLÇÜLDÜ: kütüphane boyutu P25=96 (min 47, medyan 192, max 3173).
  k_conf CONSTANT REAL := 96.0;
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
  s_song := (s_now + s_ever) / 2.0;

  -- ⚠ DEĞİŞTİ (O6): sanatçı kosinüsü ORTAK ŞARKILAR HARİÇ.
  -- "Aynı sanatçıları seviyoruz ama farklı şarkılarından" — s_song'un
  -- ölçmediği bağımsız sinyal. Korelasyon 0,858 → 0,392 (ölçüldü).
  WITH ortak_sarki AS (
    SELECT merge_key FROM public.user_track_weights WHERE user_id = a
    INTERSECT
    SELECT merge_key FROM public.user_track_weights WHERE user_id = b
  ),
  wa AS (
    SELECT artist, sum(final_weight) AS w FROM public.user_track_weights
    WHERE user_id = a AND merge_key NOT IN (SELECT merge_key FROM ortak_sarki)
    GROUP BY artist
  ),
  wb AS (
    SELECT artist, sum(final_weight) AS w FROM public.user_track_weights
    WHERE user_id = b AND merge_key NOT IN (SELECT merge_key FROM ortak_sarki)
    GROUP BY artist
  )
  SELECT COALESCE(
    (SELECT sum(wa.w * wb.w) FROM wa JOIN wb USING (artist))
    / NULLIF(sqrt((SELECT sum(w*w) FROM wa)) * sqrt((SELECT sum(w*w) FROM wb)), 0), 0)::real
  INTO s_artist;

  SELECT public.genre_cosine(ga.vector, gb.vector) INTO s_genre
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

  WITH sinir AS (
    SELECT 2 AS alt,
           GREATEST(2, ceil((SELECT count(DISTINCT user_id) FROM public.user_track_weights)/2.0))::int AS ust
  ),
  uygun AS (
    SELECT ai.artist, ai.idf FROM public.artist_idf ai CROSS JOIN sinir s
    WHERE ai.listener_count BETWEEN s.alt AND s.ust
  ),
  na AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a),0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id=a GROUP BY w.artist HAVING sum(w.final_weight) > 0
  ),
  nb AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b),0) AS nw
    FROM public.user_track_weights w JOIN uygun USING (artist)
    WHERE w.user_id=b GROUP BY w.artist HAVING sum(w.final_weight) > 0
  )
  SELECT jsonb_agg(q.artist ORDER BY q.skor DESC) INTO rare
  FROM (SELECT na.artist, u.idf * LEAST(na.nw, nb.nw) AS skor
        FROM na JOIN nb USING (artist) JOIN uygun u USING (artist)
        ORDER BY skor DESC LIMIT 3) q;

  SELECT count(*) INTO n_artists
  FROM (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=a) x
  JOIN (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=b) y USING (artist);

  SELECT count(*) INTO n_tracks
  FROM (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=a) x
  JOIN (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=b) y USING (merge_key);

  -- ⚠ DEĞİŞTİ (O2): güven ORTÜŞMEYE değil KANIT HACMİNE bağlı.
  SELECT LEAST(
    (SELECT count(*) FROM public.user_track_weights WHERE user_id=a),
    (SELECT count(*) FROM public.user_track_weights WHERE user_id=b)
  ) INTO n_evidence;
  confidence := COALESCE(n_evidence,0)::real / (COALESCE(n_evidence,0)::real + k_conf);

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
DECLARE v_med NUMERIC; v_min REAL; v_max REAL; v_kapi INT; v_toplam INT;
BEGIN
  SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY s)::numeric,4),
         min(s), max(s), count(*) FILTER (WHERE s >= 0.85), count(*)
  INTO v_med, v_min, v_max, v_kapi, v_toplam
  FROM (SELECT public.behavior_similarity(a.user_id,b.user_id) AS s
        FROM public.social_profiles a, public.social_profiles b
        WHERE a.user_id < b.user_id AND a.is_discoverable AND b.is_discoverable) t;

  -- Eski hâl: medyan 0,945, %69 kapıyı geçiyordu. Artık ayrışma olmalı.
  IF v_med > 0.90 THEN
    RAISE EXCEPTION 'FAZ11: s_behav medyani hala % — sabit ofset devam ediyor', v_med;
  END IF;
  RAISE NOTICE 'FAZ11 OK: s_behav medyan % (%-%), 0.85 ustu %/%',
    v_med, v_min, v_max, v_kapi, v_toplam;
END $$;
