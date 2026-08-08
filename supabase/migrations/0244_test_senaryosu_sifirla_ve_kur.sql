-- ============================================================
-- 0244_test_senaryosu_sifirla_ve_kur.sql
-- Efendim'in test oturumu için sosyal modül senaryosunu kurar.
--
-- Efendim (2026-08-06): "Test öncesi mesajları istekleri yani önceki
-- aksiyonları sıfırla, organik kullanıcı etkileşimleri kalsın ama test
-- kullanıcıları ile olan tüm etkileşimler sıfırlansın... henüz bana tanışma
-- isteği gelmemiş, yorum gelmemiş vs — tüm senaryoları gözden geçir."
--
-- ⚠ ÖLÇÜLEN DURUM (2026-08-06): sistemin "gelen" yarısı HİÇ test edilemiyordu.
--     bana gelen istek : 0
--     bana gelen yorum : 0
--     okunmamış mesaj  : 0
--   Efendim 4 istek GÖNDERMİŞ ama hiç almamış. Yani kabul/ret ekranı, yorum
--   kartı, okunmamış rozeti — hiçbiri görülemiyordu.
--
-- ⚠ NEDEN DOĞRUDAN TABLOYA YAZIYORUZ: send_match_request / send_comment /
--   follow_user hepsi `auth.uid()` üzerinden çalışıyor (SECURITY DEFINER ama
--   kimliği kendi alıyor). Test profili adına RPC çağrılamaz. Şema kısıtları
--   (sender<>receiver, status CHECK, UNIQUE) burada da geçerli — RPC'nin
--   uyguladığı kurallar korunuyor.
--
-- 🔴 KORUNAN: organik kullanıcılar arası (ugur/Ferzan/yanki) TÜM etkileşimler.
--    Ölçüldü: 3 sohbet + 6 takip. Bunlara DOKUNULMAZ.
-- ============================================================

-- ══════════════════════════════════════════════════════════════════════════
-- BÖLÜM 1 — SIFIRLAMA (yalnız test profilleriyle olan etkileşimler)
-- ══════════════════════════════════════════════════════════════════════════

-- Sıra önemli: messages -> conversations (FK), diğerleri bağımsız.
DELETE FROM public.messages m
USING public.conversations c
WHERE c.id = m.conversation_id
  AND (public._is_test_profile(c.user_a) OR public._is_test_profile(c.user_b));

DELETE FROM public.conversations
WHERE public._is_test_profile(user_a) OR public._is_test_profile(user_b);

DELETE FROM public.match_requests
WHERE public._is_test_profile(sender_id) OR public._is_test_profile(receiver_id);

DELETE FROM public.comments
WHERE public._is_test_profile(sender_id) OR public._is_test_profile(receiver_id);

DELETE FROM public.follows
WHERE public._is_test_profile(follower_id) OR public._is_test_profile(followee_id);

DELETE FROM public.match_passes
WHERE public._is_test_profile(user_id) OR public._is_test_profile(passed_id);

DELETE FROM public.blocks
WHERE public._is_test_profile(blocker_id) OR public._is_test_profile(blocked_id);

-- Günlük slotlar da temizlenir: eski 'requested'/'matched' durumlar kalmasın.
DELETE FROM public.match_daily_slots WHERE batch_date >= CURRENT_DATE - 1;

-- ══════════════════════════════════════════════════════════════════════════
-- BÖLÜM 2 — TEST SENARYOSU (Efendim'in göreceği "gelen" akışlar)
-- ══════════════════════════════════════════════════════════════════════════
-- Her akış için EN AZ BİR örnek. Amaç: Efendim uygulamayı açtığında
-- "aksiyon bekleyen" her ekranı görebilsin.

-- ── 2.1 BEKLEYEN TANIŞMA İSTEKLERİ (3 kişi) ───────────────────────────────
-- Efendim'in kabul/ret ekranını test edebilmesi için. Farklı zamanlarda
-- gelmiş olsunlar ki sıralama da görülebilsin.
INSERT INTO public.match_requests (sender_id, receiver_id, status, created_at)
SELECT s.user_id, u.user_id, 'pending', v.zaman
FROM (VALUES
  ('zeynep_koc',   now() - INTERVAL '3 hours'),
  ('gizem_turk',   now() - INTERVAL '1 day 2 hours'),
  ('nazli_kara',   now() - INTERVAL '2 days 5 hours')
) AS v(gonderen, zaman)
JOIN public.social_profiles s ON s.username::text = v.gonderen
JOIN public.social_profiles u ON u.username::text = 'ugur'
ON CONFLICT (sender_id, receiver_id) DO NOTHING;

-- ── 2.2 GELEN YORUMLAR (2 kişi) ───────────────────────────────────────────
-- ⚠ Yorum = profildeki bir öğeye yapılan yorum; kabul edilirse sohbet açılır.
--   Efendim'in yorum kartını ve kabul/ret akışını görmesi için.
INSERT INTO public.comments (sender_id, receiver_id, body, status, created_at)
SELECT s.user_id, u.user_id, v.govde, 'sent', v.zaman
FROM (VALUES
  ('selin_arslan',
   'Elyas & Taha''yı listende görünce şaşırdım, ODTÜ''de o kadar dinleyen yok.',
   now() - INTERVAL '5 hours'),
  ('pelin_kurt',
   'Palaye Royale konserine gitmiş miydin? Ben kaçırdım, hâlâ üzülüyorum.',
   now() - INTERVAL '1 day 8 hours')
) AS v(gonderen, govde, zaman)
JOIN public.social_profiles s ON s.username::text = v.gonderen
JOIN public.social_profiles u ON u.username::text = 'ugur';

-- ── 2.3 BENİM GÖNDERDİĞİM, KABUL EDİLMİŞ İSTEK (1) ───────────────────────
-- "İstek gönderdim, kabul edildi" akışı + sohbetin açılması.
INSERT INTO public.match_requests (sender_id, receiver_id, status, created_at, resolved_at)
SELECT u.user_id, s.user_id, 'accepted',
       now() - INTERVAL '4 days', now() - INTERVAL '3 days 20 hours'
FROM public.social_profiles u, public.social_profiles s
WHERE u.username::text = 'ugur' AND s.username::text = 'melis_ozturk'
ON CONFLICT (sender_id, receiver_id) DO NOTHING;

-- ── 2.4 BENİM GÖNDERDİĞİM, BEKLEYEN İSTEK (1) ────────────────────────────
-- "Gönderdim, cevap bekliyorum" durumu — slot 'requested' görünsün.
INSERT INTO public.match_requests (sender_id, receiver_id, status, created_at)
SELECT u.user_id, s.user_id, 'pending', now() - INTERVAL '6 hours'
FROM public.social_profiles u, public.social_profiles s
WHERE u.username::text = 'ugur' AND s.username::text = 'sude_aydin'
ON CONFLICT (sender_id, receiver_id) DO NOTHING;

-- ── 2.5 TAKİPLER ─────────────────────────────────────────────────────────
-- Efendim'i takip edenler (bildirim/takipçi listesi testi)
INSERT INTO public.follows (follower_id, followee_id, created_at)
SELECT s.user_id, u.user_id, v.zaman
FROM (VALUES
  ('defne_yildiz', now() - INTERVAL '2 days'),
  ('irem_bulut',   now() - INTERVAL '5 days'),
  ('emre_kaya',    now() - INTERVAL '8 hours'),
  ('kaan_polat',   now() - INTERVAL '1 day')
) AS v(kullanici, zaman)
JOIN public.social_profiles s ON s.username::text = v.kullanici
JOIN public.social_profiles u ON u.username::text = 'ugur'
ON CONFLICT DO NOTHING;

-- Efendim'in takip ettikleri — ⚠ KARŞILIKLI takip sohbet açar (sosyal kural).
-- defne + irem karşılıklı olsun ki "karşılıklı takip -> sohbet" test edilsin.
INSERT INTO public.follows (follower_id, followee_id, created_at)
SELECT u.user_id, s.user_id, v.zaman
FROM (VALUES
  ('defne_yildiz', now() - INTERVAL '1 day 12 hours'),
  ('irem_bulut',   now() - INTERVAL '4 days'),
  ('nisa_erol',    now() - INTERVAL '3 days')
) AS v(kullanici, zaman)
JOIN public.social_profiles s ON s.username::text = v.kullanici
JOIN public.social_profiles u ON u.username::text = 'ugur'
ON CONFLICT DO NOTHING;

-- ── 2.6 SOHBETLER + MESAJLAR ─────────────────────────────────────────────
-- ⚠ _ordered_pair kullanılıyor: conversations (user_a, user_b) UNIQUE ve
--   sıralı çift bekliyor. RPC'nin yaptığının aynısı.
-- ⚠ SÖZLEŞME OKUNDU: `uuid[]` döndürür (skaler), tablo DEĞİL — LATERAL ile
--   satır üretmez. `(fn(...))[1]` biçiminde indekslenir.

-- (a) Kabul edilmiş eşleşmeden açılan sohbet — OKUNMAMIŞ mesajla
INSERT INTO public.conversations (user_a, user_b, opened_via, status, created_at, updated_at)
SELECT (public._ordered_pair(u.user_id, s.user_id))[1],
       (public._ordered_pair(u.user_id, s.user_id))[2],
       'match', 'active', now() - INTERVAL '3 days 20 hours', now() - INTERVAL '2 hours'
FROM public.social_profiles u, public.social_profiles s
WHERE u.username::text='ugur' AND s.username::text='melis_ozturk'
ON CONFLICT (user_a, user_b) DO NOTHING;

-- (b) Karşılıklı takipten açılan sohbet — OKUNMAMIŞ mesajla
INSERT INTO public.conversations (user_a, user_b, opened_via, status, created_at, updated_at)
SELECT (public._ordered_pair(u.user_id, s.user_id))[1],
       (public._ordered_pair(u.user_id, s.user_id))[2],
       'mutual_follow', 'active', now() - INTERVAL '1 day', now() - INTERVAL '30 minutes'
FROM public.social_profiles u, public.social_profiles s
WHERE u.username::text='ugur' AND s.username::text='defne_yildiz'
ON CONFLICT (user_a, user_b) DO NOTHING;

-- (c) Karşılıklı takipten açılan, OKUNMUŞ sohbet (kontrast için)
INSERT INTO public.conversations (user_a, user_b, opened_via, status, created_at, updated_at)
SELECT (public._ordered_pair(u.user_id, s.user_id))[1],
       (public._ordered_pair(u.user_id, s.user_id))[2],
       'mutual_follow', 'active', now() - INTERVAL '4 days', now() - INTERVAL '3 days'
FROM public.social_profiles u, public.social_profiles s
WHERE u.username::text='ugur' AND s.username::text='irem_bulut'
ON CONFLICT (user_a, user_b) DO NOTHING;

-- Mesajlar — müzik üzerinden konuşuyorlar (Rosso'nun dili).
-- read_at BİLİNÇLİ karışık: okunmamış rozeti ve sıralama test edilebilsin.
INSERT INTO public.messages (conversation_id, sender_id, body, created_at, read_at)
SELECT c.id, s.user_id, v.govde, v.zaman, v.okundu
FROM (VALUES
  -- melis: 2 mesaj, İKİSİ DE OKUNMAMIŞ (rozet 2 göstermeli)
  ('melis_ozturk', 'Falling In Reverse''ü listende görünce hemen istek attım :)',
   now() - INTERVAL '3 hours', NULL::timestamptz),
  ('melis_ozturk', 'Bir de F1 yazıyor profilinde — pazar yarışını izliyor musun?',
   now() - INTERVAL '2 hours', NULL::timestamptz),
  -- defne: 1 mesaj, OKUNMAMIŞ
  ('defne_yildiz', 'Kadıköy''de iyi bir plakçı arıyorum, önerin var mı?',
   now() - INTERVAL '30 minutes', NULL::timestamptz),
  -- irem: 2 mesaj, İKİSİ DE OKUNMUŞ (kontrast — rozet olmamalı)
  ('irem_bulut', 'April Rain''i sen mi eklemiştin listeye? Çok iyiymiş.',
   now() - INTERVAL '3 days 2 hours', now() - INTERVAL '3 days 1 hour'),
  ('irem_bulut', 'Dalış sonrası dinlemek için birebir.',
   now() - INTERVAL '3 days', now() - INTERVAL '2 days 22 hours')
) AS v(gonderen, govde, zaman, okundu)
JOIN public.social_profiles s ON s.username::text = v.gonderen
JOIN public.social_profiles u ON u.username::text = 'ugur'
JOIN public.conversations c
  ON (c.user_a = s.user_id AND c.user_b = u.user_id)
  OR (c.user_b = s.user_id AND c.user_a = u.user_id);

-- Sohbet sıralaması son mesajla hizalanır.
UPDATE public.conversations c
SET updated_at = GREATEST(c.created_at, COALESCE(
  (SELECT max(m.created_at) FROM public.messages m WHERE m.conversation_id = c.id),
  c.created_at));

-- ══════════════════════════════════════════════════════════════════════════
-- BÖLÜM 3 — DOĞRULAMA NÖBETÇİSİ
-- ══════════════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_u UUID;
  v_gelen_istek INT; v_gelen_yorum INT; v_okunmamis INT;
  v_takipci INT; v_sohbet INT; v_bekleyen_gonderdigim INT;
  v_organik_sohbet INT; v_organik_takip INT;
BEGIN
  SELECT user_id INTO v_u FROM public.social_profiles WHERE username='ugur';

  SELECT count(*) INTO v_gelen_istek FROM public.match_requests
  WHERE receiver_id=v_u AND status='pending';

  SELECT count(*) INTO v_gelen_yorum FROM public.comments
  WHERE receiver_id=v_u AND status='sent';

  SELECT count(*) INTO v_okunmamis FROM public.messages m
  JOIN public.conversations c ON c.id=m.conversation_id
  WHERE m.sender_id <> v_u AND (c.user_a=v_u OR c.user_b=v_u) AND m.read_at IS NULL;

  SELECT count(*) INTO v_takipci FROM public.follows WHERE followee_id=v_u;

  SELECT count(*) INTO v_sohbet FROM public.conversations
  WHERE user_a=v_u OR user_b=v_u;

  SELECT count(*) INTO v_bekleyen_gonderdigim FROM public.match_requests
  WHERE sender_id=v_u AND status='pending';

  -- 🔴 ORGANİK ETKİLEŞİMLER KORUNDU MU?
  SELECT count(*) INTO v_organik_sohbet FROM public.conversations c
  WHERE c.user_a IN (SELECT user_id FROM public.social_profiles WHERE username IN ('ugur','Ferzan','yanki'))
    AND c.user_b IN (SELECT user_id FROM public.social_profiles WHERE username IN ('ugur','Ferzan','yanki'));

  SELECT count(*) INTO v_organik_takip FROM public.follows f
  WHERE f.follower_id IN (SELECT user_id FROM public.social_profiles WHERE username IN ('ugur','Ferzan','yanki'))
    AND f.followee_id IN (SELECT user_id FROM public.social_profiles WHERE username IN ('ugur','Ferzan','yanki'));

  IF v_gelen_istek < 3 THEN RAISE EXCEPTION 'TEST: bekleyen istek % (>=3 sart)', v_gelen_istek; END IF;
  IF v_gelen_yorum < 2 THEN RAISE EXCEPTION 'TEST: gelen yorum % (>=2 sart)', v_gelen_yorum; END IF;
  IF v_okunmamis < 3 THEN RAISE EXCEPTION 'TEST: okunmamis mesaj % (>=3 sart)', v_okunmamis; END IF;
  IF v_takipci < 4 THEN RAISE EXCEPTION 'TEST: takipci % (>=4 sart)', v_takipci; END IF;
  IF v_sohbet < 5 THEN RAISE EXCEPTION 'TEST: sohbet % (>=5 sart)', v_sohbet; END IF;
  IF v_bekleyen_gonderdigim < 1 THEN RAISE EXCEPTION 'TEST: gonderdigim bekleyen istek yok'; END IF;
  -- 🔴 KIRMIZI ÇİZGİ: organik veri silinmiş olamaz
  IF v_organik_sohbet < 3 THEN RAISE EXCEPTION 'KIRMIZI: organik sohbet % (3 olmali) — VERI KAYBI', v_organik_sohbet; END IF;
  IF v_organik_takip < 6 THEN RAISE EXCEPTION 'KIRMIZI: organik takip % (6 olmali) — VERI KAYBI', v_organik_takip; END IF;

  RAISE NOTICE 'TEST SENARYOSU OK: gelen istek % · yorum % · okunmamis % · takipci % · sohbet % | organik korundu (sohbet % takip %)',
    v_gelen_istek, v_gelen_yorum, v_okunmamis, v_takipci, v_sohbet, v_organik_sohbet, v_organik_takip;
END $$;
