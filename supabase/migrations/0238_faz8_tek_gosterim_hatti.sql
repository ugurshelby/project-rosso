-- ============================================================
-- 0238_faz8_tek_gosterim_hatti.sql
-- Plan 10 FAZ 8 — tek gösterim hattı + lojistik kalibrasyon (K2 + O5 + D1).
--
-- ══ K2: _affinity_pct'e NORMALİZE değer gidiyordu ══════════════════════════
--   get_match_slots gövdesi: `_affinity_pct(sl.now_overlap, ...)`
--   Ama `now_overlap` sütunu build_match_batch'te NORMALİZE değer olarak
--   yazılıyor. Ölçüldü (Uğur'un 5 slotu, 2026-08-06):
--       aday          ham skor   normalize   GÖSTERİLEN
--       aylin_demir     3,2604      1,0000      %99
--       nisa_erol       0,6483      1,0000      %99
--       sude_aydin      0,2980      0,7917      %99   ← ham 0,298 ama %99!
--   Beş adayın ÜÇÜ %99, en düşüğü %94. Yüzde uyumu değil HAVUZ İÇİ SIRAYI
--   gösteriyordu. Havuzda tek aday olsa %99 görünürdü.
--
-- ══ O5: aynı çift iki yüzeyde iki yüzde ════════════════════════════════════
--   aylin_demir: eşleşme kartı %99 · profil kartı %26  → 73 puan fark.
--   Kullanıcı bunu hata olarak okur ve haklıdır.
--
-- ══ D1: ölü clamp + rejim süreksizliği ═════════════════════════════════════
--   `clamp(1,99, round(55 + pr*44))` — iç ifade zaten [55,99]'da, alt clamp
--   ERİŞİLEMEZ. Ayrıca pool_size=100'de süreksizlik: 99 adayda lojistikten
--   %12 alan biri, 100. aday eklenince percentile rejiminde EN AZ %55 alır.
--
-- ✅ ÇÖZÜM: tek monoton lojistik, parametreler TABLODAN okunur.
--    Rejim anahtarı kaldırıldı. Yüzde HAM skordan türetilir.
--
-- ⚠ Bu dosyadaki parametreler (x0=0,1515 · k=32,15) pair_raw dağılımından.
--   İlk denemede kulvar ham skorlarından alınmıştı ve hepsi %99 çıkmıştı;
--   0239 tek kaynağa indirince doğru yerine oturdu.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.algo_params (
  key         TEXT PRIMARY KEY,
  value       REAL NOT NULL,
  measured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  note        TEXT
);

COMMENT ON TABLE public.algo_params IS
  'Plan 10 FAZ 8: kalibrasyon sabitleri VERI olarak tutulur, sema olarak degil. '
  'Boylece her yeniden kalibrasyon migration gerektirmez.';

INSERT INTO public.algo_params (key, value, note) VALUES
  ('affinity_x0', 0.1515, 'pair_raw medyani (561 cift, 2026-08-06, FAZ 9-11 sonrasi)'),
  ('affinity_k',  32.15,  '4/IQR — IQR=0,1244'),
  ('affinity_min', 1,     'gosterilen en dusuk yuzde'),
  ('affinity_max', 99,    'gosterilen en yuksek yuzde')
ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, measured_at=now(), note=EXCLUDED.note;

REVOKE ALL ON public.algo_params FROM anon;
GRANT SELECT ON public.algo_params TO authenticated;

-- ── Tek rejimli lojistik ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._affinity_pct(p_raw real, p_percentile real, p_pool_size integer)
RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public' AS $function$
  -- ⚠ p_percentile ve p_pool_size artık KULLANILMIYOR (imza korunuyor ki
  --   çağıranlar kırılmasın). Rejim anahtarı kaldırıldı: pool_size=100'de
  --   %12 → %55 sıçraması vardı.
  SELECT GREATEST(
    COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_min'), 1)::int,
    LEAST(
      COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_max'), 99)::int,
      round(100.0 / (1 + exp(
        -COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_k'), 32.15)::numeric
        * (COALESCE(p_raw,0)::numeric - COALESCE((SELECT value FROM public.algo_params WHERE key='affinity_x0'), 0.1515)::numeric)
      )))::int
    )
  );
$function$;

COMMENT ON FUNCTION public._affinity_pct(real, real, integer) IS
  'Plan 10 FAZ 8: tek rejimli lojistik, parametreler algo_params tablosundan. '
  'GIRDI HAM SKOR OLMALI. p_percentile/p_pool_size yok sayilir (imza uyumu).';

-- ── get_match_slots: yüzde artık HAM skordan ─────────────────────────────
-- ⚠ Bu hâlde her kulvar KENDİ ham skorundan yüzde üretiyor. 0239'da üçü de
--   pair_match_score.raw_score'a bağlandı (O5 kapanışı).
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
    -- ⚠ DEĞİŞTİ: girdi artık HAM skor (now_raw), normalize değer değil.
    public._affinity_pct(sl.now_raw, NULL, NULL),
    public._affinity_pct(sl.evergreen_raw, NULL, NULL),
    public._affinity_pct(sl.rare_raw, NULL, NULL),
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

REVOKE EXECUTE ON FUNCTION public.get_match_slots(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public._affinity_pct(real, real, integer) FROM anon;
