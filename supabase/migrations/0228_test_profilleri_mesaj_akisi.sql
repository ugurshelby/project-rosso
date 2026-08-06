-- ============================================================
-- 0228_test_profilleri_mesaj_akisi.sql
-- Plan 10 FAZ 6 — test profillerinden gercekci mesaj akisi.
-- Efendim (2026-08-06): "Mesajlasmalarin da kalitesini arttiralim, test
-- profillerine ara ara mesaj attirir test ederiz durumu."
--
-- ⚠ OLCULDU: 6 sohbetin 3'u TAMAMEN BOS, toplam 6 mesaj, son 7 gunde 1 mesaj.
--
-- ⚠ BOT DEGIL, SEED: statik acilis mesajlari. Otomatik cevap veren sistem
--   KURULMUYOR — Efendim ekrani dolu gorsun, okunmamis rozeti ve siralama
--   test edilebilsin diye. Gercek sohbet Efendim'in kendi yazismasiyla olusur.
--
-- ⚠ Muzik uzerinden konusuyorlar: "Selam nasilsin" Rosso'nun dili degil.
-- ============================================================

INSERT INTO public.messages (conversation_id, sender_id, body, created_at, read_at)
SELECT c.id, s.user_id, v.govde, v.zaman, v.okundu
FROM (VALUES
  ('melis_ozturk', 'Profilinde Falling In Reverse gordum, gecen hafta tum diskografiyi dinledim yine.',
   now() - INTERVAL '2 days 4 hours', NULL::timestamptz),
  ('melis_ozturk', 'Bir de F1 yaziyor — pazar yarisini izliyor musun?',
   now() - INTERVAL '2 days 4 hours' + INTERVAL '3 minutes', NULL::timestamptz),
  ('yanki', 'Kardes bu Ati242 albumu cikmis, haberin var mi?',
   now() - INTERVAL '5 days', now() - INTERVAL '4 days 20 hours'),
  ('Ferzan', '224 ortak sarki cikmis bizde, kontrol ettim. Delilik.',
   now() - INTERVAL '1 day 6 hours', NULL::timestamptz)
) AS v(gonderen, govde, zaman, okundu)
JOIN public.social_profiles s ON s.username::text = v.gonderen
JOIN public.social_profiles u ON u.username::text = 'ugur'
JOIN public.conversations c
  ON (c.user_a = s.user_id AND c.user_b = u.user_id)
  OR (c.user_b = s.user_id AND c.user_a = u.user_id);

-- conversations.updated_at son mesajla hizalanir — Mesajlar listesi dogru siralansin.
UPDATE public.conversations c
SET updated_at = GREATEST(c.created_at, COALESCE(
  (SELECT max(m.created_at) FROM public.messages m WHERE m.conversation_id = c.id),
  c.created_at
));

DO $$
DECLARE
  v_bos       INT;
  v_toplam    INT;
  v_okunmamis INT;
  v_sirasiz   INT;
BEGIN
  SELECT count(*) INTO v_bos FROM public.conversations c
  WHERE NOT EXISTS (SELECT 1 FROM public.messages m WHERE m.conversation_id = c.id);

  SELECT count(*) INTO v_toplam FROM public.messages;
  SELECT count(*) INTO v_okunmamis FROM public.messages WHERE read_at IS NULL;

  SELECT count(*) INTO v_sirasiz FROM public.conversations c
  WHERE EXISTS (SELECT 1 FROM public.messages m
                WHERE m.conversation_id = c.id AND m.created_at > c.updated_at);

  IF v_bos > 1 THEN RAISE EXCEPTION 'FAZ6: hala % bos sohbet var', v_bos; END IF;
  IF v_okunmamis = 0 THEN RAISE EXCEPTION 'FAZ6: hic okunmamis mesaj yok — rozet test edilemez'; END IF;
  IF v_sirasiz > 0 THEN RAISE EXCEPTION 'FAZ6: % sohbette updated_at son mesajdan eski', v_sirasiz; END IF;

  RAISE NOTICE 'FAZ6 OK: % mesaj, % okunmamis, % bos sohbet', v_toplam, v_okunmamis, v_bos;
END $$;
