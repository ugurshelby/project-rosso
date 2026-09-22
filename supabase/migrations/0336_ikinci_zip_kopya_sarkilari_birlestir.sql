-- ============================================================
-- 0336_ikinci_zip_kopya_sarkilari_birlestir.sql
--
-- SİLME İÇERİR — Efendim onayladı (2026-09-22: "iki önerini de onaylıyorum").
--
-- 2026-09-22 06:05'te işlenen ikinci ZIP, 0304'te birleştirilip silinmiş
-- Spotify ID'lerini geri getirdi; `insert_tracks_batch` onları tanımadığı
-- için 1.125 şarkı yeniden yaratıldı ve 6.158 eski çalma ikinci kez yazıldı
-- (kök neden ve kalıcı önlem: 0335).
--
-- Kuru çalışmada ÖLÇÜLDÜ: aynı hatanın ikinci yüzü — 34 şarkı 17-21 Eylül
-- arasında (0304'ten hemen sonra) canlı yollarca yeniden yaratılmıştı; ZIP
-- 345 eski çalmayı onlara ikinci kez yazdı. Bu yüzden kesim ZIP anı değil
-- 0304'ün uygulandığı an: o andan sonra yaratılan ve kanıt kuralını sağlayan
-- her şarkı kopyadır.
--
-- Kuru çalışma sonucu (geri alındı): 1.159 kopya şarkı, 6.173 çift çalma
-- (6.158 ZIP + 15 canlı dinleme: 16-17 Eylül'de aynı canlı çalma milisaniyesi
-- aynı iki şarkı kimliğiyle iki kez yazılmış). Efendim'in ZIP satırı
-- 131.452 → 125.294 = 122.996 (ilk ZIP) + 2.297 (yeni dönem) + 1 (eski
-- dönemde gerçekten yeni tek çalma). Tüm kanonik şarkılar tek kullanıcıya ait.
--
-- KANIT KURALI (kopya = aynı kayıt): o gün yaratılan bir şarkının en az bir
-- çalması, ESKİ bir şarkının çalmasıyla AYNI kullanıcı + AYNI saniye + AYNI
-- ms_played + ikisi de spotify_export. Aynı saniyede aynı milisaniye kadar
-- dinlenmiş iki farklı çalma olamaz — bu, aynı çalmanın iki kaydıdır.
-- Ölçüldü: 1.125 kopya şarkının her biri TEK bir eski şarkıya eşleşiyor
-- (birden fazla eşleşen 0). Birden fazla adaya eşleşen olursa DOKUNULMAZ.
--
-- İŞLEM: her kopya için `merge_track_into(kopya, eski)` (0335 sürümü):
--   aynı saniyedeki çift çalmayı siler, kalan çalmaları (yeni dönem) eskiye
--   taşır, referansları taşır, "kopya ID → eski" alias'ını yazar, kopya
--   şarkıyı siler.
--
-- NÖBETÇİ: beklenen silinecek çalma ve şarkı sayısı ÖNCEDEN hesaplanır;
-- sonuç birebir tutmazsa ya da hiçbir çift kalmamış değilse RAISE EXCEPTION
-- → tüm migration geri alınır.
-- ============================================================

DO $$
DECLARE
  -- 0304'ün canlıya uygulandığı an (schema_migrations 20260917075143).
  -- Ondan sonra yaratılan her şarkı, silinmiş bir ID'nin geri dönüşü olabilir.
  v_kesim        timestamptz := '2026-09-17 07:51:43+00';
  v_cift         record;
  v_kopya_say    int;
  v_bekl_silinen bigint;
  v_once_pe      bigint;
  v_sonra_pe     bigint;
  v_once_tr      bigint;
  v_sonra_tr     bigint;
  v_kalan_cift   bigint;
  v_alias        bigint;
BEGIN
  CREATE TEMP TABLE _kopya ON COMMIT DROP AS
  WITH yeni AS (
    SELECT id FROM public.tracks WHERE created_at >= v_kesim
  ),
  eslesme AS (
    SELECT DISTINCT e.track_id AS kopya_id, o.track_id AS eski_id
      FROM public.play_events e
      JOIN public.play_events o
        ON o.user_id   = e.user_id
       AND o.played_at = e.played_at
       AND o.ms_played = e.ms_played
       AND o.id       <> e.id
       AND o.source    = 'spotify_export'
     WHERE e.source   = 'spotify_export'
       AND e.track_id IN (SELECT id FROM yeni)
       AND o.track_id NOT IN (SELECT id FROM yeni)
  )
  SELECT kopya_id, min(eski_id::text)::uuid AS eski_id
    FROM eslesme
   GROUP BY kopya_id
  HAVING count(DISTINCT eski_id) = 1;   -- belirsiz eşleşmeye dokunma

  SELECT count(*) INTO v_kopya_say FROM _kopya;

  -- merge_track_into'nun sileceği çalmalar: kopyadaki, aynı saniyede eskide
  -- de satırı olanlar.
  SELECT count(*) INTO v_bekl_silinen
    FROM public.play_events pl
    JOIN _kopya k ON k.kopya_id = pl.track_id
   WHERE EXISTS (
     SELECT 1 FROM public.play_events w
      WHERE w.user_id = pl.user_id AND w.played_at = pl.played_at AND w.track_id = k.eski_id
   );

  SELECT count(*) INTO v_once_pe FROM public.play_events;
  SELECT count(*) INTO v_once_tr FROM public.tracks;

  RAISE NOTICE 'kopya sarki: %, beklenen silinecek cift calma: %', v_kopya_say, v_bekl_silinen;

  FOR v_cift IN SELECT kopya_id, eski_id FROM _kopya LOOP
    PERFORM public.merge_track_into(v_cift.kopya_id, v_cift.eski_id);
  END LOOP;

  SELECT count(*) INTO v_sonra_pe FROM public.play_events;
  SELECT count(*) INTO v_sonra_tr FROM public.tracks;
  SELECT count(*) INTO v_alias
    FROM public.track_spotify_alias a JOIN _kopya k ON k.eski_id = a.track_id;

  -- Hâlâ aynı saniye + aynı ms ile iki spotify_export satırı var mı (kesimden
  -- sonra yaratılmış şarkılar için)?
  SELECT count(*) INTO v_kalan_cift
    FROM public.play_events e
    JOIN public.play_events o
      ON o.user_id = e.user_id AND o.played_at = e.played_at AND o.ms_played = e.ms_played
     AND o.id <> e.id AND o.source = 'spotify_export'
   WHERE e.source = 'spotify_export'
     AND e.track_id IN (SELECT id FROM public.tracks WHERE created_at >= v_kesim);

  RAISE NOTICE 'play_events: % -> % (silinen %), tracks: % -> % (silinen %), alias: %, kalan cift: %',
    v_once_pe, v_sonra_pe, v_once_pe - v_sonra_pe, v_once_tr, v_sonra_tr, v_once_tr - v_sonra_tr, v_alias, v_kalan_cift;

  IF v_once_pe - v_sonra_pe <> v_bekl_silinen THEN
    RAISE EXCEPTION 'NOBETCI: silinen calma % <> beklenen %', v_once_pe - v_sonra_pe, v_bekl_silinen;
  END IF;
  IF v_once_tr - v_sonra_tr <> v_kopya_say THEN
    RAISE EXCEPTION 'NOBETCI: silinen sarki % <> kopya sayisi %', v_once_tr - v_sonra_tr, v_kopya_say;
  END IF;
  IF v_alias < v_kopya_say THEN
    RAISE EXCEPTION 'NOBETCI: alias % < kopya %', v_alias, v_kopya_say;
  END IF;
  IF v_kalan_cift <> 0 THEN
    RAISE EXCEPTION 'NOBETCI: hala % cift calma var', v_kalan_cift;
  END IF;
END $$;
