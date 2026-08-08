-- Snowball önleme: kullanıcı başına maksimum aktif sync kuralı sınırı.
-- Bu tablo Faz 6'da tam olarak kullanılacak (sync_rules tablosuyla birlikte).
-- Burada sadece uygulama-katmanı check için referans sabit tanımlanır.

-- Faz 5'te: uygulama kodu bu sabitten okur (max 10 aktif sync kuralı/kullanıcı).
-- Faz 6'da: sync_rules tablosu oluşturulunca bu trigger aktif edilir.

-- Şimdilik sadece sabit belgelemek için yorum:
-- MAX_ACTIVE_SYNC_RULES = 10 per user (enforced in application layer, Faz 6 trigger ile pekiştirilir)

-- Bu migration yalnızca belgeler; Faz 6'da sync_rules tablosu gelince uygulama constraint'i eklenir.
SELECT 1; -- no-op migration, intentional
