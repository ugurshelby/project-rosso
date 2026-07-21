-- ============================================================
-- 0124_silent_empty_field_repair.sql
-- FAZ SBA — Sessiz boş alan onarımı (docs/plans/06-sessiz-bos-alan-onarimi.md)
--
-- 2026-07-21 şema taraması: 51 tablonun tüm nullable sütunları ölçüldü.
-- Üç alan "iki uç yazılmış, ara halka bağlanmamış" sınıfında çıktı — hata
-- vermiyorlar, log basmıyorlar, sadece boş görünüyorlar (ISRC ile aynı sınıf).
--
-- Bu migration yalnız DB tarafını onarır; uygulama tarafı ayrı commit'te.
-- ============================================================

-- ── SBA-2: mainstream_ness — İKİ katmanlı kopukluk ────────────────────────
--
-- 0037 iki yerde birden yanlış yere bakıyordu:
--   (a) signal_source = 'wrapped'  → ZIP ayrıştırıcı 'wrapped_2025' yazıyor
--   (b) üst seviye 'avgTrackPopularity' → gerçek yer: party.avgTrackPopularityScore
--
-- İronik: 0037'nin KENDİ başlığı doğru yeri yazmış —
--   "İDEAL kaynak: L3 Wrapped.party.avgTrackPopularityScore (Efendim: 0.57)"
-- Canlı ölçüm bugün: 0.5693933... ≈ 0.57. Veri en başından beri oradaymış,
-- RPC yanlış anahtara bakıyormuş. Belge doğru, kod yanlış (§1.5 sınıfı).
--
-- Proxy YOK kuralı korunuyor: gerçek değer bulunamazsa NULL kalır.
CREATE OR REPLACE FUNCTION public.compute_user_mainstream(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wrapped    jsonb;
  v_raw        jsonb;
  v_mainstream numeric;
  v_source     text;
  v_has_l3     boolean := false;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- 'wrapped', 'wrapped_2025', 'wrapped_2026'… hepsini yakala. En yeni kayıt
  -- kazanır: aynı kullanıcı birden çok yıl yüklerse son yüklenen geçerli.
  SELECT signal_data INTO v_wrapped
  FROM user_export_signals
  WHERE user_id = p_user_id AND signal_source LIKE 'wrapped%'
  ORDER BY imported_at DESC NULLS LAST
  LIMIT 1;

  IF v_wrapped IS NOT NULL THEN
    -- Gerçek Spotify ZIP şeması (canlı doğrulandı 2026-07-21) önce;
    -- eski/varsayılan üst-seviye ad geriye dönük uyumluluk için sonra.
    v_raw := COALESCE(
      v_wrapped -> 'party' -> 'avgTrackPopularityScore',
      v_wrapped -> 'avgTrackPopularity'
    );

    IF v_raw IS NOT NULL AND jsonb_typeof(v_raw) = 'number' THEN
      v_mainstream := v_raw::text::numeric;
      -- Aralık dışıysa YAZMA. Yanlış veri, boş veriden kötüdür: UI onu
      -- "hesaplanmadı" değil "hesaplandı ve şu" diye gösterir.
      IF v_mainstream < 0 OR v_mainstream > 1 THEN
        v_mainstream := NULL;
      ELSE
        v_source := 'l3_wrapped';
        v_has_l3 := true;
      END IF;
    END IF;
  END IF;

  UPDATE user_taste_profile
  SET mainstream_ness = v_mainstream,
      mainstream_source = v_source,
      has_l3 = (has_l3 OR v_has_l3),
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.compute_user_mainstream(uuid) TO authenticated, service_role;

COMMENT ON FUNCTION public.compute_user_mainstream(uuid) IS
  'Mainstream-ness = L3 Wrapped party.avgTrackPopularityScore [0,1]. 0124: signal_source LIKE ''wrapped%'' + doğru JSON yolu (0037 iki yerde de yanlış bakıyordu, alan 32/32 kullanıcıda boştu). Proxy YOK — gerçek değer yoksa NULL.';

-- Mevcut kullanıcılar için geriye dönük doldur (service_role bağlamı: IDOR
-- guard'ı atlamak için doğrudan UPDATE — RPC'nin auth.uid() kontrolü DDL
-- bağlamında çalışmaz).
UPDATE user_taste_profile utp
SET mainstream_ness = v.deger,
    mainstream_source = 'l3_wrapped',
    has_l3 = true,
    updated_at = now()
FROM (
  SELECT DISTINCT ON (ues.user_id)
    ues.user_id,
    (ues.signal_data -> 'party' ->> 'avgTrackPopularityScore')::numeric AS deger
  FROM user_export_signals ues
  WHERE ues.signal_source LIKE 'wrapped%'
    AND jsonb_typeof(ues.signal_data -> 'party' -> 'avgTrackPopularityScore') = 'number'
  ORDER BY ues.user_id, ues.imported_at DESC NULLS LAST
) v
WHERE utp.user_id = v.user_id
  AND v.deger BETWEEN 0 AND 1;


-- ── SBA-1: featured_playlist_id aynası ────────────────────────────────────
--
-- 0059 sütunu eklerken amacını kendi yorumunda yazmış: "tam-ayna: başkası da
-- görebilsin". Ama yazan taraf (/api/profile/featured-playlist) auth
-- user_metadata'ya yazıyordu; okuyan taraf (social_profiles_public view) bu
-- sütunu okuyor. Sonuç: sabitlenen playlist'i YALNIZ sahibi görüyordu.
--
-- Uygulama tarafı artık her iki yere birden yazıyor. Burada mevcut seçimler
-- tabloya taşınıyor — yalnız playlist gerçekten o kullanıcıya aitse.
UPDATE social_profiles sp
SET featured_playlist_id = (u.raw_user_meta_data ->> 'featured_playlist_id')::uuid
FROM auth.users u
WHERE u.id = sp.user_id
  AND sp.featured_playlist_id IS NULL
  AND u.raw_user_meta_data ->> 'featured_playlist_id' IS NOT NULL
  -- Sahiplik doğrulaması: başkasının listesi aynaya geçmesin.
  AND EXISTS (
    SELECT 1 FROM playlists p
    WHERE p.id = (u.raw_user_meta_data ->> 'featured_playlist_id')::uuid
      AND p.user_id = sp.user_id
  );

-- Sabitlenen playlist silinirse ayna da temizlensin — aksi hâlde profil
-- var olmayan bir listeye işaret eder (getFeaturedPlaylist null döner ama
-- sütun yalan söylemeye devam eder).
ALTER TABLE social_profiles
  DROP CONSTRAINT IF EXISTS social_profiles_featured_playlist_id_fkey;

ALTER TABLE social_profiles
  ADD CONSTRAINT social_profiles_featured_playlist_id_fkey
  FOREIGN KEY (featured_playlist_id) REFERENCES playlists(id) ON DELETE SET NULL;


-- ── SBA-4: ölü sütun temizliği (yalnız KANITLANMIŞ ölüler) ────────────────
--
-- ⚠ Tarama 4 aday çıkardı, kod doğrulaması 2'sini CANLI buldu:
--   · tracks.yt_video_id → migration/engine.ts aktif önbellek (yazıyor+okuyor)
--   · tracks.apple_id    → playlists/generate.ts + auto_playlist_generator.py
--                          platform sütun eşlemesinde kullanıyor
-- İkisi de "boş" ama ölü DEĞİL. Ölçmeden silseydim taşıma motoru kırılırdı.
-- Bu yüzden aşağıda yalnız kod referansı SIFIR olan ikisi düşüyor.

-- Yerini catalog_backfill_at aldı (isrc_backfill damgası). Kod referansı yok.
ALTER TABLE tracks DROP COLUMN IF EXISTS isrc_lookup_failed_at;

-- 0032'de tanımlandı, hiçbir yazıcısı hiç olmadı. Yalnız taste-profile.ts
-- okuyordu (hep null) — o okuma da aynı commit'te kaldırıldı.
ALTER TABLE user_taste_profile DROP COLUMN IF EXISTS identity_blurb;
