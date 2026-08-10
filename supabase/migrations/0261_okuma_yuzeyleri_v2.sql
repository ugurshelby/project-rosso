-- 0261 — FAZ EŞLEŞME-V2 · FAZ 8: okuma yüzeyleri yeni motora bağlanır
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md (FAZ 8)
--
-- FAZ 4 partiyi tek skora çevirdi ama OKUMA yüzeyleri hâlâ eski
-- `pair_match_score` + `_affinity_pct` kullanıyordu. Yani parti yeni
-- motorla üretiliyor, ekran eski motorla okuyordu — tutarsızlık.
--
-- ⚠ SÖZLEŞME KORUNUYOR: kolon adları/tipleri/sırası değişmiyor.
--   `discover.ts` · mobil `social.ts` · `queries.ts` kırılmadan çalışmalı.
--   Üç kulvar kolonu (now/evergreen/rare_affinity_pct) DURUYOR ama artık
--   üçü de AYNI değeri taşıyor — şema temizliği FAZ 9'da.

-- ═══════════════════════════════════════════════════════════════════
-- 1. get_match_slots — yeni skor + yeni yüzde
-- ═══════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.get_match_slots(p_user_id uuid DEFAULT auth.uid())
RETURNS TABLE (
  candidate_id uuid,
  username citext,
  display_name text,
  age integer,
  bio text,
  main_photo_path text,
  state text,
  match_type text,
  now_affinity_pct integer,
  evergreen_affinity_pct integer,
  rare_affinity_pct integer,
  now_overlap real,
  evergreen_overlap real,
  rare_score real,
  shared_rare jsonb,
  shared_artist_count integer,
  shared_track_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
    -- ⚠ Üç kulvar kolonu da AYNI değeri taşır: kulvarlar kaldırıldı,
    --   tek skor var. Kolonlar sözleşme uğruna duruyor (FAZ 9'da düşecek).
    -- 🔴 NULL dönebilir (ortak nokta yoksa) — okuyucu bunu "yüzde
    --    gösterme" diye okumalı, 0 diye DEĞİL.
    public._affinity_pct_v2(sl.raw_score),
    public._affinity_pct_v2(sl.raw_score),
    public._affinity_pct_v2(sl.raw_score),
    -- FAZ 4'te bu kolonlara ortak sayıları yazılıyor (şarkı/sanatçı).
    sl.now_overlap,
    sl.evergreen_overlap,
    sl.rare_score,
    '[]'::jsonb,
    ov.shared_artists,
    ov.shared_tracks
  FROM public.match_daily_slots sl
  JOIN public.social_profiles sp ON sp.user_id = sl.candidate_id
  CROSS JOIN LATERAL public.pair_overlap_raw(p_user_id, sl.candidate_id) ov
  WHERE sl.user_id = p_user_id
    AND sl.batch_date = public.rosso_bugun()
    AND sl.state IN ('active','requested')
    AND NOT public.are_blocked(p_user_id, sl.candidate_id)
  ORDER BY sl.raw_score DESC;
END;
$$;

COMMENT ON FUNCTION public.get_match_slots(uuid) IS
  'FAZ ESLESME-V2: slot.raw_score (tek skor) + _affinity_pct_v2. '
  'Uc kulvar kolonu ayni degeri tasir; sema temizligi FAZ 9.';

-- ═══════════════════════════════════════════════════════════════════
-- 2. get_incoming_match_requests — aynı hizalama
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ Varsayılan 50 — ÖLÇÜLDÜ, tahmin edilmedi. (0257/0260'ta iki kez
--   varsayılan uydurup Postgres'e reddettirdim; bu tur önce okudum.)
CREATE OR REPLACE FUNCTION public.get_incoming_match_requests(p_limit integer DEFAULT 50)
RETURNS TABLE (
  request_id uuid,
  sender_id uuid,
  username citext,
  display_name text,
  age integer,
  bio text,
  main_photo_path text,
  created_at timestamptz,
  affinity_pct integer,
  shared_rare jsonb,
  shared_artist_count integer,
  shared_track_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT
    mr.id,
    mr.sender_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = mr.sender_id ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    mr.created_at,
    public._affinity_pct_v2(s.score),
    '[]'::jsonb,
    s.shared_artists,
    s.shared_tracks
  FROM public.match_requests mr
  JOIN public.social_profiles sp ON sp.user_id = mr.sender_id
  CROSS JOIN LATERAL public.pair_score_v2(v_me, mr.sender_id) s
  WHERE mr.receiver_id = v_me
    AND mr.status = 'pending'
    AND NOT public.are_blocked(v_me, mr.sender_id)
  ORDER BY mr.created_at DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

COMMENT ON FUNCTION public.get_incoming_match_requests(integer) IS
  'FAZ ESLESME-V2: pair_score_v2 + _affinity_pct_v2. affinity_pct NULL olabilir.';

-- ═══════════════════════════════════════════════════════════════════
-- 3. dismiss_suggestion — FAZ 7 yazma yolu
-- ═══════════════════════════════════════════════════════════════════
-- Efendim: "önerilerde reddettiğim biri algoritmadan çıkar ama
-- reddetmelerde sistem bana emin misin diye sormalı, elim çarpınca
-- direkt gitmesin kazayla."
-- → Onay UI'da (FAZ 7.2). Burada yalnız yazma yolu.
CREATE OR REPLACE FUNCTION public.dismiss_suggestion(p_candidate uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_candidate IS NULL OR p_candidate = v_me THEN RETURN false; END IF;

  INSERT INTO public.suggestion_passes (user_id, passed_id)
  VALUES (v_me, p_candidate)
  ON CONFLICT (user_id, passed_id) DO NOTHING;

  UPDATE public.suggestion_daily_pkg
  SET state = 'dismissed'
  WHERE user_id = v_me AND candidate_id = p_candidate AND state = 'active';

  RETURN true;
END;
$$;

COMMENT ON FUNCTION public.dismiss_suggestion(uuid) IS
  'FAZ ESLESME-V2 FAZ 7: oneriyi reddet. Eslesme reddinden AYRI '
  '(match_passes''e yazmaz). UI "emin misiniz?" sormali.';

-- ═══════════════════════════════════════════════════════════════════
-- 4. NÖBETÇİ
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_eski_kullanim int;
BEGIN
  -- Okuma yüzeyleri ESKİ motoru artık çağırmamalı
  SELECT count(*) INTO v_eski_kullanim
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN ('get_match_slots','get_incoming_match_requests','get_suggestions')
    AND (p.prosrc LIKE '%pair_match_score%' OR p.prosrc LIKE '%_affinity_pct(%');

  IF v_eski_kullanim > 0 THEN
    RAISE EXCEPTION 'FAZ 8 EKSIK: % okuma yuzeyi hala eski motoru cagiriyor', v_eski_kullanim;
  END IF;

  RAISE NOTICE 'FAZ 8 nobetci gecti: uc okuma yuzeyi de yeni motorda';
END;
$$;
