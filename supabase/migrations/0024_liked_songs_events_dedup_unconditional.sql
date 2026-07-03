-- ============================================================
-- 0024_liked_songs_events_dedup_unconditional.sql
-- idx_liked_songs_dedup_platform'u partial'dan koşulsuz UNIQUE
-- constraint'e çevirir.
--
-- Kök neden (canlı keşif, 2026-07-03): Postgres'te ON CONFLICT (cols)
-- hedefi mutlaka koşulsuz bir UNIQUE constraint/index olmalı — partial
-- index (WHERE platform != 'spotify') hedeflenemiyor (hata 42P10: "there
-- is no unique or exclusion constraint matching the ON CONFLICT
-- specification"). ytmusic_liked_runner.py'nin upsert(on_conflict=...)
-- çağrısı bu yüzden her satırda sessizce başarısız oluyordu.
--
-- Güvenlik: liked_songs_events şu an tamamen boş (doğrulandı), backfill
-- riski yok. Koşulsuz hale gelince Spotify satırları da bu constraint'e
-- tabi olur ama external_id = spotify_uri (migration 0022 backfill'i)
-- olduğu için idx_liked_songs_dedup (spotify_uri bazlı) ile aynı
-- garantiyi verir, çakışma yaratmaz.
-- ============================================================

DROP INDEX IF EXISTS idx_liked_songs_dedup_platform;

ALTER TABLE liked_songs_events
  ADD CONSTRAINT liked_songs_events_dedup_platform_unique
    UNIQUE (user_id, platform, external_id, event_type);

COMMENT ON CONSTRAINT liked_songs_events_dedup_platform_unique ON liked_songs_events IS
  'Koşulsuz UNIQUE — ON CONFLICT (user_id,platform,external_id,event_type) hedefi
   olarak kullanılabilmesi için partial index yerine geçti (2026-07-03).';
