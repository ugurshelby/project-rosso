-- ============================================================
-- 0230_erkek_test_profilleri_muzik_agirliklari.sql
-- Plan 10 FAZ 3b (2/2) — erkek test profillerine kademeli müzik ağırlığı.
--
-- ⚠ TASARIM FARKI: kadın profiller Efendim'in kataloğundan pay aldı (Efendim'in
--   havuzu onlar). Erkekler ise KADIN profillerle kesişmeli ki karşılıklı
--   eşleşme senaryosu kurulabilsin. Kaynak havuz: Efendim'in kataloğu (kadın
--   profiller de oradan beslendiği için ortak zemin otomatik oluşur).
--
-- ⚠ Kademe simetrik: her erkeğe bir "yakın kadın profil" karşılık gelsin diye
--   aynı ever_pay/now_pay aralığı kullanılıyor. Böylece "o da seni beğendi"
--   akışı test edilebilir.
--
-- ÖLÇÜLDÜ (uygulama sonrası): ağırlık 0 → 55-301, evergreen 0 → 11-158,
-- erkek↔kadın kesişen çift 0 → 220.
--
-- ⚠ `test` kullanıcısı bilinçli DIŞARIDA — gerçek profil değil, kayıt akışı
--   testi için duruyor.
-- ============================================================

DELETE FROM public.user_track_weights
WHERE public._is_test_profile(user_id)
  AND user_id IN (SELECT user_id FROM public.social_profiles WHERE gender='male');

CREATE TEMP TABLE _kademe_e (username TEXT PRIMARY KEY, ever_pay REAL, now_pay REAL);
INSERT INTO _kademe_e VALUES
  -- Kademe A — evergreen ağırlıklı ("Değişmeyenler" kulvarı kazanır)
  ('emre_kaya',    0.70, 0.42),
  ('kaan_polat',   0.66, 0.38),
  ('alp_cetin',    0.62, 0.34),
  -- Kademe B — güncel ağırlıklı ("Şu An" kulvarı kazanır)
  ('arda_soylu',   0.28, 0.62),
  ('tolga_bayrak', 0.24, 0.58),
  ('hakan_sen',    0.20, 0.54),
  ('burak_yilmaz', 0.18, 0.50),
  -- Kademe C — orta
  ('can_erdem',    0.14, 0.34),
  ('cem_akgul',    0.12, 0.30),
  ('baris_gunes',  0.11, 0.28),
  ('ufuk_dogan',   0.10, 0.26),
  ('mert_aksoy',   0.09, 0.22),
  -- Kademe D — düşük uyum, sıralamanın altını doldurur
  ('onur_celik',   0.08, 0.20),
  ('eren_kilic',   0.07, 0.18),
  ('koray_unal',   0.06, 0.16),
  ('serkan_ipek',  0.05, 0.12),
  ('yasin_aktas',  0.04, 0.10);

WITH ugur AS (SELECT user_id FROM public.social_profiles WHERE username='ugur'),
ever_havuz AS (
  SELECT w.merge_key, w.title, w.artist, w.final_weight, w.representative_track_id
  FROM public.user_track_weights w, ugur u
  WHERE w.user_id = u.user_id AND w.is_evergreen
  ORDER BY w.final_weight DESC LIMIT 220
),
now_havuz AS (
  SELECT w.merge_key, w.title, w.artist, w.final_weight, w.representative_track_id
  FROM public.user_track_weights w, ugur u
  WHERE w.user_id = u.user_id AND NOT w.is_evergreen
  ORDER BY w.final_weight DESC LIMIT 260
),
hedef AS (
  SELECT sp.user_id, sp.username::text AS uname, k.ever_pay, k.now_pay
  FROM public.social_profiles sp
  JOIN _kademe_e k ON k.username = sp.username::text
  WHERE public._is_test_profile(sp.user_id)
),
sec_ever AS (
  SELECT h.user_id, e.merge_key, e.title, e.artist, e.representative_track_id, true AS is_ever,
    GREATEST(0.5, e.final_weight * (0.7 + (('x'||substr(md5(h.uname||e.merge_key),1,4))::bit(16)::int/65535.0)*0.6))::numeric AS w
  FROM hedef h CROSS JOIN ever_havuz e
  WHERE (('x'||substr(md5(h.uname||'e'||e.merge_key),1,8))::bit(32)::bigint & 2147483647)/2147483647.0 < h.ever_pay
),
sec_now AS (
  SELECT h.user_id, n.merge_key, n.title, n.artist, n.representative_track_id, false AS is_ever,
    GREATEST(0.2, n.final_weight * (0.7 + (('x'||substr(md5(h.uname||n.merge_key),1,4))::bit(16)::int/65535.0)*0.6))::numeric AS w
  FROM hedef h CROSS JOIN now_havuz n
  WHERE (('x'||substr(md5(h.uname||'n'||n.merge_key),1,8))::bit(32)::bigint & 2147483647)/2147483647.0 < h.now_pay
)
INSERT INTO public.user_track_weights
  (user_id, merge_key, representative_track_id, title, artist,
   play_count, raw_weight, decayed_weight, is_evergreen, final_weight,
   first_played_at, last_played_at, computed_at)
SELECT s.user_id, s.merge_key, s.representative_track_id, s.title, s.artist,
  GREATEST(1, round(s.w/8)::int), s.w, s.w, s.is_ever, s.w,
  CASE WHEN s.is_ever THEN now() - INTERVAL '3 years' ELSE now() - INTERVAL '5 months' END,
  CASE WHEN s.is_ever THEN now() - INTERVAL '9 days'  ELSE now() - INTERVAL '3 days'  END,
  now()
FROM (SELECT * FROM sec_ever UNION ALL SELECT * FROM sec_now) s
ON CONFLICT DO NOTHING;

-- Özgün şarkılar — %100 örtüşme sahte görünür. Payda'yı büyütür,
-- örtüşme oranı 1.0'a yapışmaz.
INSERT INTO public.user_track_weights
  (user_id, merge_key, title, artist, play_count, raw_weight, decayed_weight,
   is_evergreen, final_weight, first_played_at, last_played_at, computed_at)
SELECT h.user_id, lower(t.baslik)||'|'||lower(t.sanatci), t.baslik, t.sanatci,
  GREATEST(1,(12-t.i)::int), (60.0-t.i*2.1)::numeric, (60.0-t.i*2.1)::numeric,
  (t.i % 4 = 0), (60.0-t.i*2.1)::numeric,
  now() - INTERVAL '2 years', now() - INTERVAL '11 days', now()
FROM (
  SELECT sp.user_id, sp.username::text AS uname FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.username::text IN (SELECT username FROM _kademe_e)
) h
CROSS JOIN LATERAL (
  SELECT i, 'Parça '||i AS baslik,
    'Sanatçı '||upper(substr(md5(h.uname||i::text),1,6)) AS sanatci
  FROM generate_series(1,25) AS i
) t
ON CONFLICT DO NOTHING;

DROP TABLE IF EXISTS _kademe_e;

DO $$
DECLARE v_az INT; v_ever_yok INT; v_kesisim INT;
BEGIN
  SELECT count(*) INTO v_az FROM public.social_profiles sp
  WHERE sp.gender='male' AND public._is_test_profile(sp.user_id) AND sp.username::text<>'test'
    AND (SELECT count(*) FROM public.user_track_weights w WHERE w.user_id=sp.user_id) < 40;

  SELECT count(*) INTO v_ever_yok FROM public.social_profiles sp
  WHERE sp.gender='male' AND public._is_test_profile(sp.user_id) AND sp.username::text<>'test'
    AND NOT EXISTS (SELECT 1 FROM public.user_track_weights w WHERE w.user_id=sp.user_id AND w.is_evergreen);

  -- ⚠ ASIL KABUL KRİTERİ: erkek-kadın çifti gerçekten kesişiyor mu?
  SELECT count(*) INTO v_kesisim
  FROM public.social_profiles e, public.social_profiles k
  WHERE e.gender='male' AND k.gender='female'
    AND public._is_test_profile(e.user_id) AND public._is_test_profile(k.user_id)
    AND public.strip_overlap(e.user_id, k.user_id, false) > 0;

  IF v_az > 0 THEN RAISE EXCEPTION 'FAZ3b: % erkek profilde 40tan az agirlik', v_az; END IF;
  IF v_ever_yok > 0 THEN RAISE EXCEPTION 'FAZ3b: % erkek profilde evergreen yok', v_ever_yok; END IF;
  IF v_kesisim < 100 THEN RAISE EXCEPTION 'FAZ3b: erkek-kadin kesisimi yalniz % cift', v_kesisim; END IF;

  RAISE NOTICE 'FAZ3b-2 OK: kesisen cift %', v_kesisim;
END $$;
