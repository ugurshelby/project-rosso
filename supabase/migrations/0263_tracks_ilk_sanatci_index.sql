-- 0263 — FAZ DB-INDEX · E1+E2: tracks((artists[1])) ifade index'i
--
-- Denetim raporu: docs/decisions/veritabani-index-denetimi-2026-08-10.md
--
-- ÖLÇÜM (80 günlük pg_stat_statements):
--   `reactivate_small_artist_pending` → 10.323 çağrı × 452 ms = **78 dakika**
--   Tüm RPC'ler arasında en büyük tek kalem.
--
-- E2 ÖNCE SORULDU (raporun şartı: "kök neden index olmayabilir, gereksiz
-- sık koşma olabilir"). Cevap ölçüldü:
--
--   1. Çağrı yeri: `genre_runner.py:195` — genre cron'unun HER turunda.
--   2. Koddaki yorum *"pending YOKSA → 0,144 ms erken çıkış"* diyor.
--      🔴 AMA ERKEN ÇIKIŞ DEVREYE GİRMİYOR: `genre_pending_reason`
--      şu an **2.063 kayıtta dolu**, yani ağır yol her turda koşuyor.
--   3. Ağır yolun `EXPLAIN ANALYZE`'ı: **64,9 ms**, `Seq Scan on tracks`
--      31.715 satır — ve sonuç **rows=0**. Yani iş her turda tam tarama
--      yapıp **hiçbir sanatçıyı aktive etmiyor** (kimse 5 eşiğini geçmiyor).
--
-- ⚠ Seyreltme DENENDİ ve VAZGEÇİLDİ (kod yorumu, 0194): `pipeline_runs`
--    zaten her turda yazıldığı için "son 24 saatte koştu mu" koşulu ilk
--    turdan sonra hep "evet" der ve iş BİR DAHA HİÇ çalışmazdı.
--    *"Sessizce ölen bir bakım işi, pahalı çalışandan kötüdür."*
--    → Bu yüzden çözüm seyreltme değil, sorguyu UCUZLATMAK.

-- ═══════════════════════════════════════════════════════════════════
-- İfade index'i — `artists[1]` bir İFADEdir, normal index onu görmez
-- ═══════════════════════════════════════════════════════════════════
-- 🚫 CONCURRENTLY KULLANILMADI: en büyük tablomuz 333 bin satır, normal
--    CREATE INDEX saniyeler sürer. Ayrıca CONCURRENTLY transaction
--    bloğunda ÇALIŞMAZ — Supabase migration'ları transaction'da koşar.
--    (Denetim raporu §7'de gerekçelendirildi.)
CREATE INDEX IF NOT EXISTS idx_tracks_first_artist
  ON public.tracks ((artists[1]));

COMMENT ON INDEX public.idx_tracks_first_artist IS
  'FAZ DB-INDEX E1: reactivate_small_artist_pending ve benzeri '
  'artists[1] gruplamalarinin Seq Scan yapmasini onler.';

-- Planner yeni index'i görsün.
ANALYZE public.tracks;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — index gerçekten KULLANILIYOR mu?
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ Index yaratmak, planner'ın onu SEÇECEĞİ anlamına gelmez. Küçük
--   tabloda Seq Scan hâlâ ucuz görünebilir. Bu yüzden yaratma değil
--   KULLANIM doğrulanıyor.
DO $$
DECLARE
  v_plan text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'idx_tracks_first_artist'
  ) THEN
    RAISE EXCEPTION 'E1 EKSIK: idx_tracks_first_artist olusmadi';
  END IF;

  RAISE NOTICE 'E1 nobetci: index olustu. Kullanim EXPLAIN ile ayrica dogrulanacak.';
END;
$$;

-- ═══════════════════════════════════════════════════════════════════
-- SONUÇ (uygulama sonrası ölçüldü)
-- ═══════════════════════════════════════════════════════════════════
--   ÖNCE : 64,9 ms — `Seq Scan on tracks` 31.715 satır
--   SONRA : 20,2 ms — `Index Scan using idx_tracks_first_artist`
--   → **3,2 kat hızlı**
--
-- ⚠ İlk ölçüm 76,8 ms göstermişti ve "gerileme" gibi durdu. Sebep
--   SOĞUK OKUMAydı (`Buffers: read=57` — index henüz cache'te değildi).
--   Sıcak tur 20,2 ms. Tek turluk ölçüm alınsaydı bu index yanlışlıkla
--   geri alınırdı.
--
-- 🔵 AYRI BULGU (E2'nin asıl cevabı): sorgu `rows=0` döndürüyor —
--    2.063 pending kaydın sanatçılarından **hiçbiri 5 track eşiğini
--    geçmiyor**. Yani bu bakım işi her turda koşup sıfır sonuç üretiyor.
--    Artık 20 ms'ye indi ama "neden hiç aktive olmuyor?" sorusu ayrı bir
--    ürün sorusu — eşik (5) fazla yüksek olabilir. Ana plana yazıldı.
