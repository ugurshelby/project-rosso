-- 0260 — FAZ EŞLEŞME-V2 · FAZ 6: öneri paketi (Efendim'in ana isteği)
--
-- Plan: docs/plans/eslesme-oneri-motoru-sadelestirme-plani.md (FAZ 6, FAZ 7)
--
-- Efendim: "öneriler de direkt eşleşme motoruna bağlanmalı ki cron onu da
-- tetikleyip gece bir paket halinde sunsun; böylece gün içinde uygulamaya
-- girdiğimde zaten hazır olarak sosyal sayfasını görürüm."
--
-- 🚫 YENİ RAILWAY SERVİSİ AÇILMAZ — mevcut `match_batch` döngüsüne bağlanır.

-- ═══════════════════════════════════════════════════════════════════
-- 1. Öneri paketi tablosu
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.suggestion_daily_pkg (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batch_date   date NOT NULL,
  score        real NOT NULL,
  -- Hangi yoldan geldi: 2./3. derece sosyal çevre mi, davranış mı?
  source       text NOT NULL CHECK (source IN ('social_2','social_3','behavior')),
  state        text NOT NULL DEFAULT 'active'
               CHECK (state IN ('active','dismissed','expired')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT suggestion_daily_pkg_self_check CHECK (user_id <> candidate_id),
  CONSTRAINT suggestion_daily_pkg_uniq UNIQUE (user_id, candidate_id, batch_date)
);

CREATE INDEX IF NOT EXISTS idx_suggestion_pkg_user_date
  ON public.suggestion_daily_pkg (user_id, batch_date DESC, score DESC);

ALTER TABLE public.suggestion_daily_pkg ENABLE ROW LEVEL SECURITY;

-- ⚠ Yalnız kendi paketini okur. Yazma service_role'e ait (cron).
DROP POLICY IF EXISTS sug_pkg_select ON public.suggestion_daily_pkg;
CREATE POLICY sug_pkg_select ON public.suggestion_daily_pkg
  FOR SELECT USING (user_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════════
-- 2. FAZ 7 — öneri reddi (eşleşme reddinden AYRI)
-- ═══════════════════════════════════════════════════════════════════
-- Efendim: "geçmişte eşleşmeyi reddettiğim biri burada çıkabilir sorun
-- yok, önerilerde reddettiğim biri algoritmadan çıkar."
-- → İki red BİRBİRİNDEN BAĞIMSIZ. `match_passes` burada okunmaz.
CREATE TABLE IF NOT EXISTS public.suggestion_passes (
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  passed_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, passed_id),
  CONSTRAINT suggestion_passes_self_check CHECK (user_id <> passed_id)
);

ALTER TABLE public.suggestion_passes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sug_pass_select ON public.suggestion_passes;
CREATE POLICY sug_pass_select ON public.suggestion_passes
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS sug_pass_insert ON public.suggestion_passes;
CREATE POLICY sug_pass_insert ON public.suggestion_passes
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════════
-- 3. Sosyal çevre — 3. DERECEYE kadar (bugün 2. derece)
-- ═══════════════════════════════════════════════════════════════════
-- Efendim: "sosyal çevre (takip ettiklerimin takip ettikleri ve onların
-- da takip ettikleri)"
--
-- 🚫 CİNSİYET/YAŞ/ŞEHİR/İLGİ FİLTRESİ YOK — Efendim: "burada eşleşme
--    yapmıyoruz öneri yapıyoruz; iki erkek de bu yolla takipleşebilir."
--    (Eski `get_social_circle_candidates` bu filtreleri uyguluyordu.)
CREATE OR REPLACE FUNCTION public.social_circle_degrees(p_user_id uuid)
RETURNS TABLE (candidate_id uuid, degree smallint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH d1 AS (
    SELECT followee_id AS c FROM public.follows WHERE follower_id = p_user_id
  ),
  d2 AS (
    SELECT DISTINCT f.followee_id AS c
    FROM public.follows f JOIN d1 ON f.follower_id = d1.c
    WHERE f.followee_id <> p_user_id
      AND f.followee_id NOT IN (SELECT c FROM d1)
  ),
  d3 AS (
    SELECT DISTINCT f.followee_id AS c
    FROM public.follows f JOIN d2 ON f.follower_id = d2.c
    WHERE f.followee_id <> p_user_id
      AND f.followee_id NOT IN (SELECT c FROM d1)
      AND f.followee_id NOT IN (SELECT c FROM d2)
  )
  SELECT c, 2::smallint FROM d2
  UNION ALL
  SELECT c, 3::smallint FROM d3;
$$;

COMMENT ON FUNCTION public.social_circle_degrees(uuid) IS
  'Oneri icin sosyal cevre: 2. ve 3. derece. Cinsiyet/yas/sehir filtresi YOK.';

-- ═══════════════════════════════════════════════════════════════════
-- 4. build_suggestion_batch
-- ═══════════════════════════════════════════════════════════════════
-- Skor: sosyal_yakınlık + davranış_yakınlık
--   2. derece 1.0 · 3. derece 0.6 (Efendim onayladı, algo_params'ta)
--   davranış: behavior_affinity (shuffle · saat · keşif)
--
-- ⚠ Sosyal çevre BUGÜN BOŞ (ölçüldü: ugur için 2. derece 0, 3. derece 0).
--   Bu yüzden davranış yolu zorunlu — yoksa ekran boş kalırdı.
CREATE OR REPLACE FUNCTION public.build_suggestion_batch(
  p_user_id uuid,
  p_date date DEFAULT public.rosso_bugun(),
  -- ⚠ 12: `get_suggestions`'ın mevcut varsayılanıyla hizalı (ölçüldü).
  p_limit integer DEFAULT 12
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inserted int := 0;
  w_d2 real; w_d3 real;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT COALESCE((SELECT value FROM public.algo_params WHERE key='sugg_w_degree2'), 1.0),
         COALESCE((SELECT value FROM public.algo_params WHERE key='sugg_w_degree3'), 0.6)
  INTO w_d2, w_d3;

  -- Eskitme: dünün önerileri düşer. 'dismissed' KORUNUR (kullanıcı tepkisi).
  UPDATE public.suggestion_daily_pkg
  SET state = 'expired'
  WHERE user_id = p_user_id AND batch_date < p_date AND state = 'active';

  DELETE FROM public.suggestion_daily_pkg
  WHERE user_id = p_user_id AND batch_date = p_date AND state = 'active';

  WITH cevre AS (
    SELECT sc.candidate_id AS cand, sc.degree
    FROM public.social_circle_degrees(p_user_id) sc
  ),
  havuz AS (
    SELECT sp.user_id AS cand,
           COALESCE(c.degree, 0)::smallint AS degree
    FROM public.social_profiles sp
    LEFT JOIN cevre c ON c.cand = sp.user_id
    WHERE sp.user_id <> p_user_id
      AND sp.deleted_at IS NULL
      AND sp.is_discoverable
      AND NOT public.are_blocked(p_user_id, sp.user_id)
      -- ✅ Öneride reddedilenler hariç (eşleşme reddinden AYRI tablo)
      AND NOT EXISTS (SELECT 1 FROM public.suggestion_passes sps
                      WHERE sps.user_id = p_user_id AND sps.passed_id = sp.user_id)
      -- ✅ Efendim: "o gün eşleşmelerimde olan bir profil burda ASLA çıkmamalı"
      AND NOT EXISTS (SELECT 1 FROM public.match_daily_slots ms
                      WHERE ms.user_id = p_user_id AND ms.candidate_id = sp.user_id
                        AND ms.batch_date = p_date
                        AND ms.state IN ('active','requested','matched'))
      -- Zaten takip ettiklerim öneri olmaz
      AND NOT EXISTS (SELECT 1 FROM public.follows f
                      WHERE f.follower_id = p_user_id AND f.followee_id = sp.user_id)
      -- 🚫 cinsiyet · yaş · şehir · ilgi filtresi YOK (Efendim'in kararı)
  ),
  skorlu AS (
    SELECT h.cand, h.degree,
      CASE h.degree WHEN 2 THEN w_d2 WHEN 3 THEN w_d3 ELSE 0 END
        + public.behavior_affinity(p_user_id, h.cand) AS score,
      CASE h.degree WHEN 2 THEN 'social_2' WHEN 3 THEN 'social_3'
           ELSE 'behavior' END AS source
    FROM havuz h
  )
  INSERT INTO public.suggestion_daily_pkg
    (user_id, candidate_id, batch_date, score, source, state)
  SELECT p_user_id, s.cand, p_date, s.score, s.source, 'active'
  FROM (SELECT * FROM skorlu ORDER BY score DESC LIMIT GREATEST(1, LEAST(50, p_limit))) s
  ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

COMMENT ON FUNCTION public.build_suggestion_batch(uuid, date, integer) IS
  'FAZ ESLESME-V2 FAZ 6: gece oneri paketi. Sosyal cevre (2./3. derece) + '
  'davranis. Cinsiyet/yas/sehir filtresi YOK. O gunun eslesme slotu haric.';

-- Ağırlık parametreleri (Efendim onayladı)
INSERT INTO public.algo_params (key, value) VALUES
  ('sugg_w_degree2', 1.0),
  ('sugg_w_degree3', 0.6)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ═══════════════════════════════════════════════════════════════════
-- 5. get_suggestions — artık PAKETTEN okur
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ SÖZLEŞME KORUNDU: 11 kolon, aynı adlar ve tipler. Okuma yüzeyleri
--   (discover.ts · mobile/social.ts) değişmeden çalışmalı.
-- ⚠ Paket o gün üretilmemişse (yeni kullanıcı / cron kaçmış) ekran boş
--   kalmasın diye CANLI hesaba düşer (plan FAZ 6.4 şartı).
-- ⚠ İMZA BİREBİR KORUNDU — ölçüldü, tahmin edilmedi:
--   `p_user_id uuid DEFAULT auth.uid(), p_limit integer DEFAULT 12`
--   İlk denemede varsayılansız yazdım, Postgres reddetti:
--   "cannot remove parameter defaults from existing function".
--   Limit varsayılanı da 12'ydi (10 değil) — çağıranlar parametresiz
--   çağırıyorsa 12 bekliyor demektir.
CREATE OR REPLACE FUNCTION public.get_suggestions(
  p_user_id uuid DEFAULT auth.uid(),
  p_limit integer DEFAULT 12
)
RETURNS TABLE (
  candidate_id uuid,
  username citext,
  display_name text,
  age integer,
  bio text,
  main_photo_path text,
  affinity_pct integer,
  shared_rare jsonb,
  source text,
  shared_artist_count integer,
  shared_track_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_var boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.suggestion_daily_pkg
    WHERE user_id = p_user_id AND batch_date = public.rosso_bugun() AND state = 'active'
  ) INTO v_var;

  -- Yedek yol: paket yoksa anında üret (ilk giriş / cron kaçmış).
  IF NOT v_var THEN
    PERFORM public.build_suggestion_batch(p_user_id, public.rosso_bugun(), p_limit);
  END IF;

  RETURN QUERY
  SELECT
    pkg.candidate_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = pkg.candidate_id
      ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    -- ⚠ Öneride uyum yüzdesi GÖSTERİLMEZ (NULL): burada müzik örtüşmesi
    --   ölçülmüyor, sosyal yakınlık + dinleme alışkanlığı ölçülüyor.
    --   Bir yüzde basmak "zevkiniz %X uyuşuyor" yanılgısı üretirdi.
    NULL::integer,
    '[]'::jsonb,
    pkg.source,
    ov.shared_artists,
    ov.shared_tracks
  FROM public.suggestion_daily_pkg pkg
  JOIN public.social_profiles sp ON sp.user_id = pkg.candidate_id
  CROSS JOIN LATERAL public.pair_overlap_raw(p_user_id, pkg.candidate_id) ov
  WHERE pkg.user_id = p_user_id
    AND pkg.batch_date = public.rosso_bugun()
    AND pkg.state = 'active'
  ORDER BY pkg.score DESC
  LIMIT GREATEST(1, LEAST(50, p_limit));
END;
$$;

COMMENT ON FUNCTION public.get_suggestions(uuid, integer) IS
  'FAZ ESLESME-V2: gece paketinden okur. Paket yoksa aninda uretir. '
  'affinity_pct NULL — oneride muzik ortusmesi olculmuyor.';

-- ═══════════════════════════════════════════════════════════════════
-- 6. NÖBETÇİ
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_uid uuid; v_n int; v_cakisma int; v_bugun date;
BEGIN
  SELECT public.rosso_bugun() INTO v_bugun;
  SELECT user_id INTO v_uid FROM public.social_profiles WHERE username = 'ugur';

  PERFORM public.build_suggestion_batch(v_uid, v_bugun, 12);

  SELECT count(*) INTO v_n FROM public.suggestion_daily_pkg
  WHERE user_id = v_uid AND batch_date = v_bugun AND state = 'active';

  IF v_n = 0 THEN
    RAISE EXCEPTION 'ONERI PAKETI BOS — sosyal cevre bos olsa bile davranis yolu doldurmali';
  END IF;

  -- 🔴 Efendim'in acik sarti: ayni profil eslesme VE oneride birden CIKMAMALI
  SELECT count(*) INTO v_cakisma
  FROM public.suggestion_daily_pkg sg
  JOIN public.match_daily_slots ms
    ON ms.user_id = sg.user_id AND ms.candidate_id = sg.candidate_id
   AND ms.batch_date = sg.batch_date
  WHERE sg.user_id = v_uid AND sg.batch_date = v_bugun
    AND sg.state = 'active' AND ms.state IN ('active','requested','matched');

  IF v_cakisma > 0 THEN
    RAISE EXCEPTION 'CAKISMA: % profil hem eslesmede hem oneride', v_cakisma;
  END IF;

  RAISE NOTICE 'FAZ 6 nobetci gecti: % oneri, cakisma yok', v_n;
END;
$$;
