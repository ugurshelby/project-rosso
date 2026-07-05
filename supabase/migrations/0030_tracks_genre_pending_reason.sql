-- ============================================================
-- 0030_tracks_genre_pending_reason.sql
-- Az-track'li sanatçı koruması (2026-07-05, Efendim kararı):
-- <5 track'i olan sanatçıda artist-level tür güvenilmez (isim çakışması —
-- Mahmut Tuncer/Yıldız Tilbe aynı adlı yabancı sanatçıyla karışıp yanlış
-- 'black metal' alıyordu). Bu sanatçıların kendi türü bulunamayan track'leri
-- 'pending' bırakılır (lookup_failed DEĞİL — kalıcı kilit değil). Cron bunları
-- ATLAR (sonsuz retry olmaz); sanatçının track sayısı 5'i geçince olay-tabanlı
-- olarak pending temizlenir ve track yeniden işlenir.
-- ============================================================

ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS genre_pending_reason TEXT;

-- Cron performansı: pending olmayan (işlenebilir) track'leri hızlı bulmak için
-- kısmi index — genres/failed_at zaten null olanlarda pending_reason filtresi.
CREATE INDEX IF NOT EXISTS tracks_genre_pending_idx
  ON tracks (genre_pending_reason)
  WHERE genre_pending_reason IS NOT NULL;
