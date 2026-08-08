-- Kullanıcı durum alanı: active / suspended / pending
-- Admin panelinden kullanıcı yönetimi için

ALTER TABLE user_preferences
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'pending'));

COMMENT ON COLUMN user_preferences.status IS 'Kullanıcı hesap durumu: active | suspended | pending';
