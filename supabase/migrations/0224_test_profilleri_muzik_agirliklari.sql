-- ============================================================
-- 0224_test_profilleri_muzik_agirliklari.sql
-- Plan 10 FAZ 3 — test profillerine KADEMELİ müzik uyumu + evergreen dolumu.
--
-- Efendim (2026-08-06): "Test profillerini eşleşme motorunda en iyi sonuçları
-- verecek biçimde doldurmalı, hatta baştan tasarlamalıyız. Amaç onları organik
-- kullanıcı gibi devasa binlerce veri kaydıyla değil, statik de olsa dolu
-- profillerle görmek."
--
-- ⚠ ÖLÇÜLEN KIRIK (canlı, 2026-08-06):
--   · 30 test profilinin HİÇBİRİNDE `is_evergreen = true` yok
--     → `strip_overlap(a, b, true)` her zaman 0
--     → "Değişmeyenler" kulvarı 95/95 slotta ÖLÜ (üç kulvardan biri çalışmıyor)
--   · Test profillerinde 3-15 ağırlık kaydı var; Uğur'da 2.913
--     → örtüşme oranı anlamsız derecede düşük (ham `now` max 0,0012)
--
-- MOTOR SÖZLEŞMESİ (okundu — tahmin edilmedi):
--   strip_overlap(a,b,evergreen) = kosinüs benzerliği:
--     sqrt(Σ(wa*wb)) / sqrt(Σwa * Σwb)   [aynı merge_key üzerinden]
--   → Yalnız anahtar paylaşmak YETMEZ; AĞIRLIK da yakın olmalı. Test profiline
--     60-120 satır veriyoruz ki payda (Σw) şişmesin ve oran gerçekçi çıksın.
--   merge_key sözleşmesi (ölçüldü): 'başlık|sanatçı', küçük harf.
--
-- KADEME TASARIMI — üç kulvarın ÜÇÜ DE kazanabilmeli:
--   A (evergreen ağırlıklı) → "Değişmeyenler" kulvarı kazanır
--   B (güncel ağırlıklı)    → "Şu An" kulvarı kazanır
--   C (uzun kuyruk)         → "Nadir-Ortak" kulvarı kazanır
--   D (düşük)               → sıralamanın altı; eşik testi
--
-- ⚠ ORGANİK KULLANICILARA DOKUNULMAZ. `play_events` tablosuna HİÇ yazılmaz —
--   yalnız `user_track_weights`. Sahte dinleme olayı üretmek recap/taste/journey
--   paketlerini kirletirdi.
-- ============================================================

-- ── Temizlik: test profillerinin eski (3-15 satırlık) ağırlıkları ───────────
DELETE FROM public.user_track_weights
WHERE public._is_test_profile(user_id);

-- ── Kademe ataması ──────────────────────────────────────────────────────────
-- FAZ 2'deki ilgi kademesiyle TUTARLI: ilgi alanı yakın olan, müzikte de yakın.
-- (Aksi hâli kafa karıştırırdı: "7 ortak ilgi ama %0 müzik uyumu".)
CREATE TEMP TABLE _kademe (username TEXT PRIMARY KEY, kademe TEXT, ever_pay REAL, now_pay REAL) ON COMMIT DROP;
INSERT INTO _kademe VALUES
  -- Kademe A — "ruh ikizi": Efendim'in evergreen'lerinden yüksek pay
  ('selin_arslan', 'A', 0.75, 0.45),
  ('melis_ozturk', 'A', 0.70, 0.40),
  ('zeynep_koc',   'A', 0.65, 0.35),
  -- Kademe B — "şu an" örtüşmesi yüksek, evergreen düşük
  ('gizem_turk',   'B', 0.25, 0.65),
  ('defne_yildiz', 'B', 0.30, 0.60),
  ('pelin_kurt',   'B', 0.20, 0.55),
  ('nisa_erol',    'B', 0.15, 0.50),
  -- Kademe C — nadir-ortak: az ama UZUN KUYRUK sanatçılarda buluşma
  ('sude_aydin',   'C', 0.10, 0.20),
  ('aylin_demir',  'C', 0.08, 0.18),
  ('irem_bulut',   'C', 0.08, 0.15),
  ('nazli_kara',   'C', 0.06, 0.15),
  -- Kademe D — düşük uyum: sıralamanın altını doldurur
  ('deniz_ozkan',  'D', 0.04, 0.08),
  ('elif_sahin',   'D', 0.03, 0.06);

-- ── 1) Efendim'in şarkılarından PAY ver ─────────────────────────────────────
-- Her profil, Efendim'in en ağır şarkılarından `ever_pay`/`now_pay` oranında
-- rastgele ama DETERMİNİSTİK bir alt küme alır (md5 hash sıralaması — tekrar
-- koşulduğunda aynı sonuç; `random()` kullanmıyoruz ki migration idempotent olsun).
WITH ugur AS (
  SELECT user_id FROM public.social_profiles WHERE username = 'ugur'
),
-- Evergreen havuzu: Efendim'in en ağır 220 evergreen şarkısı
ever_havuz AS (
  SELECT w.merge_key, w.title, w.artist, w.final_weight, w.representative_track_id,
         row_number() OVER (ORDER BY w.final_weight DESC) AS sira
  FROM public.user_track_weights w, ugur u
  WHERE w.user_id = u.user_id AND w.is_evergreen
  ORDER BY w.final_weight DESC
  LIMIT 220
),
-- Güncel havuz: evergreen OLMAYAN en ağır 260 şarkı
now_havuz AS (
  SELECT w.merge_key, w.title, w.artist, w.final_weight, w.representative_track_id,
         row_number() OVER (ORDER BY w.final_weight DESC) AS sira
  FROM public.user_track_weights w, ugur u
  WHERE w.user_id = u.user_id AND NOT w.is_evergreen
  ORDER BY w.final_weight DESC
  LIMIT 260
),
hedef AS (
  SELECT sp.user_id, sp.username::text AS uname, k.kademe, k.ever_pay, k.now_pay
  FROM public.social_profiles sp
  JOIN _kademe k ON k.username = sp.username::text
  WHERE public._is_test_profile(sp.user_id)
),
-- Evergreen payı
sec_ever AS (
  SELECT h.user_id, e.merge_key, e.title, e.artist, e.representative_track_id,
         true AS is_ever,
         -- Ağırlık: Efendim'in ağırlığına yakın ama birebir değil (±%30 sapma,
         -- hash'ten türetilmiş → deterministik). Birebir kopya "sahte" görünürdü.
         GREATEST(0.5, e.final_weight * (0.7 + (('x' || substr(md5(h.uname || e.merge_key), 1, 4))::bit(16)::int / 65535.0) * 0.6))::numeric AS w
  FROM hedef h
  CROSS JOIN ever_havuz e
  WHERE (('x' || substr(md5(h.uname || 'e' || e.merge_key), 1, 8))::bit(32)::bigint & 2147483647) / 2147483647.0 < h.ever_pay
),
-- Güncel pay
sec_now AS (
  SELECT h.user_id, n.merge_key, n.title, n.artist, n.representative_track_id,
         false AS is_ever,
         GREATEST(0.2, n.final_weight * (0.7 + (('x' || substr(md5(h.uname || n.merge_key), 1, 4))::bit(16)::int / 65535.0) * 0.6))::numeric AS w
  FROM hedef h
  CROSS JOIN now_havuz n
  WHERE (('x' || substr(md5(h.uname || 'n' || n.merge_key), 1, 8))::bit(32)::bigint & 2147483647) / 2147483647.0 < h.now_pay
)
INSERT INTO public.user_track_weights
  (user_id, merge_key, representative_track_id, title, artist,
   play_count, raw_weight, decayed_weight, is_evergreen, final_weight,
   first_played_at, last_played_at, computed_at)
SELECT s.user_id, s.merge_key, s.representative_track_id, s.title, s.artist,
  GREATEST(1, round(s.w / 8)::int) AS play_count,
  s.w AS raw_weight,
  s.w AS decayed_weight,
  s.is_ever,
  s.w AS final_weight,
  -- Evergreen = ESKİ ve HÂLÂ çalınan; güncel = son aylarda başlamış.
  CASE WHEN s.is_ever THEN now() - INTERVAL '3 years' ELSE now() - INTERVAL '5 months' END,
  CASE WHEN s.is_ever THEN now() - INTERVAL '9 days'  ELSE now() - INTERVAL '3 days'  END,
  now()
FROM (SELECT * FROM sec_ever UNION ALL SELECT * FROM sec_now) s
ON CONFLICT DO NOTHING;

-- ── 2) Özgün şarkılar — %100 örtüşme sahte görünür ──────────────────────────
-- Her profile kendine ait 25 şarkı. Bunlar payda'yı (Σw) büyütür: örtüşme oranı
-- 1.0'a yapışmaz, gerçekçi kalır. Ayrıca profil sayfası "kendi zevki var" der.
INSERT INTO public.user_track_weights
  (user_id, merge_key, title, artist, play_count, raw_weight, decayed_weight,
   is_evergreen, final_weight, first_played_at, last_played_at, computed_at)
SELECT
  h.user_id,
  lower(t.baslik) || '|' || lower(t.sanatci),
  t.baslik,
  t.sanatci,
  GREATEST(1, (12 - t.i)::int),
  (60.0 - t.i * 2.1)::numeric,
  (60.0 - t.i * 2.1)::numeric,
  (t.i % 4 = 0),
  (60.0 - t.i * 2.1)::numeric,
  now() - INTERVAL '2 years',
  now() - INTERVAL '11 days',
  now()
FROM (
  SELECT sp.user_id, sp.username::text AS uname
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id)
    AND sp.username::text IN (SELECT username FROM _kademe)
) h
CROSS JOIN LATERAL (
  -- Profilin kendi kuyruğu: sanatçı adı kullanıcıya özel türetiliyor ki
  -- iki test profili birbirinin kopyası olmasın.
  SELECT i,
    'Parça ' || i AS baslik,
    'Sanatçı ' || upper(substr(md5(h.uname || i::text), 1, 6)) AS sanatci
  FROM generate_series(1, 25) AS i
) t
ON CONFLICT DO NOTHING;

-- ── 3) Nadir-ortak kulvarı için ORTAK UZUN KUYRUK ───────────────────────────
-- Kademe C'nin işi: az sayıda ama NADİR ortaklık. `rare_overlap_raw` düşük
-- toplam ağırlıklı ortak sanatçıları ödüllendirir (1/(1+combined)).
-- Bu yüzden C profillerine, Efendim'in EN AZ dinlediği sanatçılardan pay veriyoruz.
INSERT INTO public.user_track_weights
  (user_id, merge_key, representative_track_id, title, artist,
   play_count, raw_weight, decayed_weight, is_evergreen, final_weight,
   first_played_at, last_played_at, computed_at)
SELECT h.user_id, k.merge_key, k.representative_track_id, k.title, k.artist,
  1, 1.4::numeric, 1.4::numeric, false, 1.4::numeric,
  now() - INTERVAL '14 months', now() - INTERVAL '20 days', now()
FROM (
  SELECT sp.user_id, sp.username::text AS uname
  FROM public.social_profiles sp
  JOIN _kademe km ON km.username = sp.username::text
  WHERE public._is_test_profile(sp.user_id) AND km.kademe = 'C'
) h
CROSS JOIN LATERAL (
  -- Efendim'in kuyruğundaki (düşük ağırlıklı) şarkılardan 14'er tane;
  -- her C profili FARKLI bir dilim alsın diye hash ile kaydırıyoruz.
  --
  -- ⚠ İLK DENEMEDE 40'TI — ÖLÇÜMLE DÜZELTİLDİ (2026-08-06):
  --   `rare_overlap_raw` = Σ 1/(1+combined), yani ortak nadir sanatçı sayısıyla
  --   DOĞRUSAL büyüyor. 40 şarkı `rare_raw`'ı 6,7'ye çıkardı; normalizasyon her
  --   kulvarı kendi tavanına böldüğü için C profilleri `now` ve `evergreen`
  --   kulvarlarını da ezdi → Uğur'un 5 slotunun 4'ü `rare` çıktı.
  --   14'e indirilince rare_raw 3,3'e düştü ve üç kulvar da kazanabilir hâle
  --   geldi (ölçüldü: now=nisa · rare=aylin · evergreen=sude/nazli).
  --   Ders: "nadir-ortak" kulvarı MİKTARLA değil SEYREKLİKLE kazanmalı.
  SELECT w.merge_key, w.title, w.artist, w.representative_track_id
  FROM public.user_track_weights w
  WHERE w.user_id = (SELECT user_id FROM public.social_profiles WHERE username='ugur')
    AND w.final_weight BETWEEN 0.05 AND 3.0
  ORDER BY md5(h.uname || w.merge_key)
  LIMIT 14
) k
ON CONFLICT DO NOTHING;

-- ── Doğrulama nöbetçisi ─────────────────────────────────────────────────────
DO $$
DECLARE
  v_ugur       UUID;
  v_az_kayit   INT;
  v_ever_yok   INT;
  v_ever_poz   INT;
  v_now_poz    INT;
  v_rare_poz   INT;
  v_max_now    REAL;
  v_max_ever   REAL;
  v_organik    INT;
BEGIN
  SELECT user_id INTO v_ugur FROM public.social_profiles WHERE username='ugur';

  -- Her test profilinde en az 40 kayıt olmalı ("dolu" ölçütü; eskiden 3-15'ti).
  SELECT count(*) INTO v_az_kayit FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND (SELECT count(*) FROM public.user_track_weights w WHERE w.user_id=sp.user_id) < 40;

  -- ⚠ ASIL KIRIK: evergreen kaydı olmayan test profili KALMAMALI.
  SELECT count(*) INTO v_ever_yok FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND NOT EXISTS (SELECT 1 FROM public.user_track_weights w
                    WHERE w.user_id=sp.user_id AND w.is_evergreen);

  -- Üç kulvarın da Uğur'a karşı POZİTİF skor üretmesi lazım.
  SELECT count(*) INTO v_ever_poz FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND public.strip_overlap(v_ugur, sp.user_id, true) > 0;

  SELECT count(*) INTO v_now_poz FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND public.strip_overlap(v_ugur, sp.user_id, false) > 0;

  SELECT count(*) INTO v_rare_poz FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female'
    AND public.rare_overlap_raw(v_ugur, sp.user_id) > 0;

  SELECT max(public.strip_overlap(v_ugur, sp.user_id, false)),
         max(public.strip_overlap(v_ugur, sp.user_id, true))
  INTO v_max_now, v_max_ever
  FROM public.social_profiles sp
  WHERE public._is_test_profile(sp.user_id) AND sp.gender='female';

  -- Organik kullanıcıların ağırlıkları silinmemiş olmalı.
  SELECT count(*) INTO v_organik FROM public.user_track_weights WHERE user_id = v_ugur;

  IF v_az_kayit > 0 THEN RAISE EXCEPTION 'FAZ3: % profilde 40 tan az agirlik kaydi', v_az_kayit; END IF;
  IF v_ever_yok > 0 THEN RAISE EXCEPTION 'FAZ3: % profilde HIC evergreen yok', v_ever_yok; END IF;
  IF v_ever_poz < 3 THEN RAISE EXCEPTION 'FAZ3: evergreen kulvari yalniz % profilde pozitif (>=3 sart)', v_ever_poz; END IF;
  IF v_now_poz  < 6 THEN RAISE EXCEPTION 'FAZ3: now kulvari yalniz % profilde pozitif', v_now_poz; END IF;
  IF v_rare_poz < 6 THEN RAISE EXCEPTION 'FAZ3: rare kulvari yalniz % profilde pozitif', v_rare_poz; END IF;
  -- Eski hâlde ham now max 0,0012 idi — anlamsizdi. Artik olculebilir olmali.
  IF v_max_now < 0.05 THEN RAISE EXCEPTION 'FAZ3: en yuksek now ortusmesi hala cok dusuk (%)', v_max_now; END IF;
  IF v_max_ever < 0.05 THEN RAISE EXCEPTION 'FAZ3: en yuksek evergreen ortusmesi cok dusuk (%)', v_max_ever; END IF;
  IF v_organik < 2900 THEN RAISE EXCEPTION 'FAZ3: Ugur un agirliklari bozulmus (%)', v_organik; END IF;

  RAISE NOTICE 'FAZ3 OK: ever_poz=% now_poz=% rare_poz=% max_now=% max_ever=%',
    v_ever_poz, v_now_poz, v_rare_poz, v_max_now, v_max_ever;
END $$;
