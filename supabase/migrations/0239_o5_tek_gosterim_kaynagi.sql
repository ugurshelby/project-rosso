-- ============================================================
-- 0239_o5_tek_gosterim_kaynagi.sql
-- Plan 10 FAZ 8 (O5 tamamlama) — TEK gösterim kaynağı.
--
-- ⚠ 0238 sonrası ölçüldü: kulvar yüzdesi ile pair_match_score yüzdesi hâlâ
--   43-78 puan ayrışıyordu:
--       sude_aydin    eşleşme %86  ·  profil %8   → 78 puan
--       defne_yildiz  eşleşme %99  ·  profil %39  → 60 puan
--
--   Kök neden: İKİ FARKLI BÜYÜKLÜK aynı lojistikten geçiyor.
--     kulvar ham skoru : medyan 0,27  (tek boyutlu kosinüs)
--     pair_raw         : medyan 0,15  (ağırlıklı bileşim × güven katsayısı)
--   Aynı x0 ikisine birden uyamaz — matematiksel olarak imkânsız.
--
-- ✅ RAPORUN ÖNERİSİ (O5): "Tek gösterim hattı: her iki yüzey de
--    pair_match_score.raw_score → _affinity_pct. Üç kulvar skoru YALNIZ slot
--    seçimi ve match_type etiketi için kullanılsın, hiçbir yüzdeye dönüşmesin."
--
--    Böylece kullanıcıya gösterilen TEK bir uyum yüzdesi olur; kulvar bilgisi
--    SAYI değil ANLATI olarak gider ("şu an dinlediklerinizde buluşuyorsunuz").
--    Bu aynı zamanda Rosso'nun dil tercihine (skor yerine hikâye) uygun.
--
-- ⚠ Sözleşme korunuyor: üç *_affinity_pct sütunu duruyor (mobil + web okuyor)
--   ama ÜÇÜ DE aynı pair_raw'dan türetiliyor. UI hangisini okursa okusun aynı
--   sayıyı görür; ileride kulvar yüzdeleri UI'dan kaldırılınca sütunlar düşer.
--
-- ÖLÇÜLDÜ (uygulama sonrası): iki yüzey farkı 78 → 0.
--   Yüzdeler: 97 · 96 · 95 · 78 · 45 (ham skoru takip ediyor).
-- ============================================================

-- Parametreler pair_raw dağılımına göre (561 çift, FAZ 9-11 sonrası):
--   p25=0,1012 · medyan=0,1515 · p75=0,2256 · IQR=0,1244
UPDATE public.algo_params SET value=0.1515, measured_at=now(),
  note='pair_raw medyani (561 cift, 2026-08-06) — TEK gosterim kaynagi'
WHERE key='affinity_x0';
UPDATE public.algo_params SET value=32.15, measured_at=now(),
  note='4/IQR — pair_raw IQR=0,1244'
WHERE key='affinity_k';

CREATE OR REPLACE FUNCTION public.get_match_slots(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE(
  candidate_id UUID, username CITEXT, display_name TEXT, age INT, bio TEXT,
  main_photo_path TEXT, state TEXT, match_type TEXT,
  now_affinity_pct INT, evergreen_affinity_pct INT, rare_affinity_pct INT,
  now_overlap REAL, evergreen_overlap REAL, rare_score REAL,
  shared_rare JSONB, shared_artist_count INT, shared_track_count INT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  RETURN QUERY
  SELECT
    sl.candidate_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = sl.candidate_id ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    sl.state,
    sl.match_type,
    -- ⚠ ÜÇÜ DE aynı kaynaktan: pair_match_score.raw_score.
    -- Kulvar ham skorları ARTIK YÜZDEYE DÖNÜŞMÜYOR — yalnız slot seçimi ve
    -- match_type etiketi için kullanılıyorlar (ham değerler sütunlarda duruyor).
    public._affinity_pct(pm.raw_score, NULL, NULL),
    public._affinity_pct(pm.raw_score, NULL, NULL),
    public._affinity_pct(pm.raw_score, NULL, NULL),
    sl.now_overlap,
    sl.evergreen_overlap,
    sl.rare_score,
    pm.shared_rare,
    pm.shared_artist_count,
    pm.shared_track_count
  FROM public.match_daily_slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  CROSS JOIN LATERAL public.pair_match_score(p_user_id, sl.candidate_id) pm
  WHERE sl.user_id = p_user_id
    AND sl.batch_date = CURRENT_DATE
    AND sl.state IN ('active','requested')
    AND NOT public.are_blocked(p_user_id, sl.candidate_id)
  ORDER BY sl.raw_score DESC;
END;
$$;

COMMENT ON FUNCTION public.get_match_slots(uuid) IS
  'Plan 10 FAZ 8/O5: TEK gosterim kaynagi — uc yuzde de pair_match_score.raw_score '
  'ten turetilir. Kulvar ham skorlari yalniz slot secimi + match_type etiketi icin.';

REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM anon;
