-- ============================================================
-- 0232_rare_overlap_idf_kosinus.sql
-- Plan 10 FAZ 9 (2/4) — nadir-ortak kulvarı IDF tabanlı kosinüse geçti.
--
-- ⚠ BU DOSYA İLK DENEMEDİR. Eşik `percentile_cont(0.75)` ile kuruldu ve
--   ÇALIŞMADI — hemen ardından 0233 ile düzeltildi. Tarih kaybolmasın diye
--   duruyor: aynı tuzağa bir daha düşülmesin.
--
-- ══ ESKİ FORMÜLÜN ÜÇ HATASI (hepsi ölçüldü 2026-08-06) ══════════════════════
--
--   R = Σ 1/(1 + w_a(s) + w_b(s))
--
-- (1) NADİRLİK YANLIŞ TANIMLI. Terim w→0 iken MAKSİMUMA gider. Ölçüldü
--     (Uğur ↔ aylin_demir, en yüksek katkıdan aşağı):
--        Aleah        Uğur ağırlığı 0,103 → katkı 0,3995   ← neredeyse hiç dinlenmemiş
--        Kojo Funds   Uğur ağırlığı 4,396 → katkı 0,0994   ← ikisi de GERÇEKTEN dinliyor
--     Yani "ikimiz de kazara bir kez çalmışız" 4 kat daha çok puan getiriyordu.
--
-- (2) NADİRLİK YANLIŞ YERDEN OKUNUYOR. Nadirlik bir POPÜLASYON özelliğidir
--     ("kaç kişi dinliyor"), çiftin kendi alışkanlığı değil ("ben ne kadar
--     dinliyorum"). Eski formül ikisini tek terimde karıştırıyordu.
--
-- (3) ÖLÇEK BAĞIMLI + ÜST SINIRSIZ. w_a+w_b mutlak ağırlık; final_weight sönüm
--     katsayısı yeniden kalibre edilse TÜM R değerleri kayardı. Ayrıca ortak
--     nadir sanatçı sayısıyla DOĞRUSAL büyüyordu → FAZ 3'te 40 şarkı verince
--     R=6,7'ye fırladı ve diğer iki kulvarı EZDİ (5 slotun 4'ü rare).
--     O zaman test verisini 14'e indirerek BELİRTİYİ bastırmıştık; bu migration
--     NEDENİ kaldırıyor.
--
-- ══ YENİ FORMÜL ═════════════════════════════════════════════════════════════
--
--   ŵ_x(s) = w_x(s) / Σ_t w_x(t)          kullanıcı içi normalize (ölçek bağımsız)
--   idf(s) = artist_idf'ten (popülasyon)
--
--            Σ idf(s)² · ŵ_a(s) · ŵ_b(s)
--   R = ───────────────────────────────────────────      → [0, 1]
--       √(Σ idf² ŵ_a²) · √(Σ idf² ŵ_b²)
--
--   · Az dinlenen ortak sanatçı artık ÖDÜL DEĞİL — ağırlığı kadar katkı verir
--   · Nadirlik popülasyondan gelir, çiftin alışkanlığından değil
--   · Kosinüs olduğu için MİKTARLA BÜYÜMEZ → "seyreklikle kazanmalı" kuralı
--     yorumdan FORMÜLE taşındı, normalizasyona bırakılmadı
-- ============================================================

CREATE OR REPLACE FUNCTION public.rare_overlap_raw(a UUID, b UUID)
RETURNS REAL LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  WITH esik AS (
    -- ⚠ BU EŞİK ÇALIŞMIYOR — bkz. 0233. IDF dağılımı basık olduğu için
    --   P75 = P50 = P25 çıkıyor ve hiçbir çift kesişemiyor.
    SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY idf) AS p75 FROM public.artist_idf
  ),
  na AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id = a), 0) AS nw
    FROM public.user_track_weights w
    JOIN public.artist_idf ai ON ai.artist = w.artist
    CROSS JOIN esik e
    WHERE w.user_id = a AND ai.idf >= e.p75
    GROUP BY w.artist
  ),
  nb AS (
    SELECT w.artist, sum(w.final_weight) / NULLIF(
             (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id = b), 0) AS nw
    FROM public.user_track_weights w
    JOIN public.artist_idf ai ON ai.artist = w.artist
    CROSS JOIN esik e
    WHERE w.user_id = b AND ai.idf >= e.p75
    GROUP BY w.artist
  ),
  pay AS (
    SELECT COALESCE(sum(ai.idf * ai.idf * na.nw * nb.nw), 0) AS v
    FROM na JOIN nb USING (artist) JOIN public.artist_idf ai USING (artist)
  ),
  norm AS (
    SELECT
      sqrt(COALESCE((SELECT sum(ai.idf*ai.idf*na.nw*na.nw) FROM na JOIN public.artist_idf ai USING (artist)), 0)) AS la,
      sqrt(COALESCE((SELECT sum(ai.idf*ai.idf*nb.nw*nb.nw) FROM nb JOIN public.artist_idf ai USING (artist)), 0)) AS lb
  )
  SELECT COALESCE((SELECT v FROM pay) / NULLIF((SELECT la*lb FROM norm), 0), 0)::real;
$$;

REVOKE EXECUTE ON FUNCTION public.rare_overlap_raw(uuid, uuid) FROM anon;
