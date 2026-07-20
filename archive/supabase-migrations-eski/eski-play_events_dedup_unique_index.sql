-- Migration 0014: play_events duplicate temizliği + unique index
--
-- Sorun: worker'daki fingerprint pagination bug'ı (Supabase 1000-row limit)
-- nedeniyle aynı event'ler birden fazla kez yazıldı.
-- Bu migration duplicate satırları siler ve tekrarını önleyen unique index ekler.

-- 1. Duplicate satırları sil: her (played_at, spotify_track_uri, user_id)
--    kombinasyonu için en düşük id'yi (ilk yazılanı) koru, diğerlerini sil.
DELETE FROM play_events
WHERE id NOT IN (
  SELECT MIN(id)
  FROM play_events
  GROUP BY played_at, spotify_track_uri, user_id
);

-- 2. Unique index ekle: aynı kullanıcının aynı track'i aynı anda iki kez
--    dinlemesi mümkün değil — bu kombinasyon doğal unique key.
--    NULLS NOT DISTINCT: spotify_track_uri NULL olan event'lerde
--    (podcast/audiobook) played_at + user_id yeterli — NULL'lar eşit sayılır.
CREATE UNIQUE INDEX play_events_dedup_idx
  ON play_events (user_id, played_at, spotify_track_uri)
  NULLS NOT DISTINCT;
