-- ============================================================
-- 0337_zip_canli_dinleme_cakismasi_temizligi.sql
--
-- SİLME İÇERİR — Efendim onayladı (2026-09-22).
--
-- 0336'nın kopya şarkıları birleştirmesi 172 ZIP↔canlı çakışmayı görünür
-- yaptı: ZIP işlenirken bu satırlar henüz kopya şarkı kimliğine bağlıydı,
-- bu yüzden worker'ın `drop_near_realtime` (±5 sn) koruması onları
-- yakalayamadı — o an aynı track_id'yi paylaşmıyorlardı.
--
-- Ölçüldü: 172 çift, birebir eşleşme (172 ZIP satırı ↔ 172 canlı satırı,
-- her biri tek kullanıcıya, tek eşe bağlı). 2 Temmuz – 19 Eylül arası.
--
-- POLİTİKA: `drop_near_realtime` ile aynı — canlı dinleme birincil kabul
-- edilir (gerçek zamanlı, ölçülen tam süre), ZIP satırı atlanır/silinir.
-- Bu yüzden ZIP tarafı silinir, canlı satır dokunulmaz.
--
-- NÖBETÇİ: beklenen silinecek sayı ÖNCEDEN hesaplanır (172); tutmazsa
-- RAISE EXCEPTION → geri alınır.
-- ============================================================

DO $$
DECLARE
  v_bekl  bigint;
  v_once  bigint;
  v_sonra bigint;
BEGIN
  CREATE TEMP TABLE _cakisan_zip ON COMMIT DROP AS
  SELECT DISTINCT z.id
    FROM public.play_events z
    JOIN public.play_events r
      ON r.user_id = z.user_id
     AND r.track_id = z.track_id
     AND r.source = 'api_realtime'
     AND r.played_at BETWEEN z.played_at - interval '5 seconds' AND z.played_at + interval '5 seconds'
   WHERE z.source = 'spotify_export';

  SELECT count(*) INTO v_bekl FROM _cakisan_zip;
  SELECT count(*) INTO v_once FROM public.play_events;

  RAISE NOTICE 'silinecek ZIP<->canli cakismasi: %', v_bekl;

  DELETE FROM public.play_events WHERE id IN (SELECT id FROM _cakisan_zip);

  SELECT count(*) INTO v_sonra FROM public.play_events;

  RAISE NOTICE 'play_events: % -> % (silinen %)', v_once, v_sonra, v_once - v_sonra;

  IF v_once - v_sonra <> v_bekl THEN
    RAISE EXCEPTION 'NOBETCI: silinen % <> beklenen %', v_once - v_sonra, v_bekl;
  END IF;
  IF v_bekl <> 172 THEN
    RAISE EXCEPTION 'NOBETCI: beklenen sayi degisti (% <> 172) — rapor edilen olcumle uyusmuyor, dur ve olc', v_bekl;
  END IF;
END $$;
