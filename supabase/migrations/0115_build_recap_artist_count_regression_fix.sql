-- ============================================================
-- 0115 — build_recap.artist_count REGRESYON onarımı + nöbetçi (2026-07-20)
--
-- BULGU (Efendim'in ekran görüntüsünden yola çıkıp canlıda ölçüldü):
--   Yıllık recap kapanış kartı "5 SANATÇI" gösteriyordu. 548 recap'in
--   TAMAMI hatalıydı. Gerçek değerler:
--     Ferzan 2023 → payload 5, GERÇEK 2.821
--     Efendim 2025 → payload 5, GERÇEK   810
--
-- KÖK NEDEN — düzeltilmiş bir bug'ın SESSİZCE GERİ GELMESİ:
--   0067 (2026-07-11) tam bu hatayı düzeltmişti ("top-5 listesinin
--   uzunluğunu sayıyordu → her zaman ≤5"). Ama 0086 ve ardından 0090,
--   persona/arketip metinlerini değiştirmek için build_recap'in TAMAMINI
--   yeniden yazdı ve o sırada 0067'nin düzeltmesini fark etmeden geri aldı:
--       select count(*) into v_artist_count from jsonb_array_elements(v_top_artists);
--
--   Kod tabanındaki "0067 DÜZELTME" yorumu 0067 dosyasında kaldığı için
--   okuyan herkes "bu düzeltilmiş" sanıyordu. 9 gün canlıda kaldı.
--
-- DERS (kalıcı): CREATE OR REPLACE, sessiz bir GERİ-ALMA aracıdır. Bir
--   fonksiyonu bütünüyle yeniden yazan migration, o fonksiyonun ÖNCEKİ
--   düzeltmelerini de taşımak zorundadır. Bu yüzden aşağıya bir nöbetçi
--   fonksiyon eklendi — regresyon tekrarlarsa ölçülebilir olsun.
--
-- YAKLAŞIM: 0090'ın gövdesi KOPYALANMADI (kopya = aynı sapmanın tekrarı).
--   Canlı tanım alınıp yalnız hatalı satır doğrusuyla değiştirildi;
--   0090'ın persona/arketip mantığı bire bir korunur.
-- ============================================================
DO $mig$
DECLARE
  v_def text;
  v_new text;
  v_bad text := 'select count(*) into v_artist_count from jsonb_array_elements(v_top_artists);';
  v_fix text := 'select count(distinct tr.artists[1]) into v_artist_count
  from public.play_events pe
  join public.tracks tr on tr.id = pe.track_id
  where pe.user_id = p_user_id
    and pe.played_at >= v_start_ts
    and pe.played_at <  v_end_ts
    and array_length(tr.artists, 1) > 0;
  v_artist_count := coalesce(v_artist_count, 0);';
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'build_recap';

  -- Zaten düzeltilmişse (bu migration ikinci kez çalışıyorsa) sessizce geç.
  IF position('count(distinct tr.artists[1]) into v_artist_count' in lower(v_def)) > 0 THEN
    RAISE NOTICE 'artist_count zaten dogru — atlaniyor';
    RETURN;
  END IF;

  IF position(v_bad in v_def) = 0 THEN
    RAISE EXCEPTION 'Beklenen hatalı satır bulunamadı — fonksiyon değişmiş, elle incele';
  END IF;

  v_new := replace(v_def, v_bad, v_fix);
  EXECUTE v_new;
  RAISE NOTICE 'build_recap.artist_count duzeltildi';
END $mig$;

-- ── Doğrulama: düzeltme gerçekten yerinde mi? ──
DO $verify$
DECLARE ok boolean;
BEGIN
  SELECT position('count(distinct tr.artists[1]) into v_artist_count' in lower(pg_get_functiondef(p.oid))) > 0
  INTO ok
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public' AND p.proname='build_recap';

  IF NOT ok THEN
    RAISE EXCEPTION 'Duzeltme uygulanmadi — migration geri alindi';
  END IF;
END $verify$;

-- ── NÖBETÇİ ──
-- 0086/0090 bir düzeltmeyi sessizce geri aldı ve 9 gün kimse görmedi.
-- Bu fonksiyon "artist_count mantığı hâlâ doğru mu?" sorusunu ölçülebilir
-- kılar. Admin denetim turu / ops-dashboard bunu çağırabilir.
CREATE OR REPLACE FUNCTION public.audit_build_recap_artist_count()
RETURNS TABLE (saglikli boolean, aciklama text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $aud$
DECLARE v_def text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public' AND p.proname='build_recap';

  IF position('jsonb_array_elements(v_top_artists)' in v_def) > 0 THEN
    RETURN QUERY SELECT false,
      'REGRESYON: artist_count yine top-5 listesinin uzunlugunu sayiyor (0067/0115 geri alinmis)'::text;
  ELSIF position('count(distinct tr.artists[1]) into v_artist_count' in lower(v_def)) > 0 THEN
    RETURN QUERY SELECT true, 'artist_count gercek DISTINCT sayiyi hesapliyor'::text;
  ELSE
    RETURN QUERY SELECT false, 'artist_count mantigi taninmadi — elle incele'::text;
  END IF;
END $aud$;

GRANT EXECUTE ON FUNCTION public.audit_build_recap_artist_count() TO authenticated, service_role;

COMMENT ON FUNCTION public.audit_build_recap_artist_count IS
  '0115: build_recap.artist_count mantığının doğru olduğunu doğrular. 0086/0090 bir kez 0067''nin düzeltmesini sessizce geri aldığı için eklendi — regresyonu ölçülebilir kılar.';
