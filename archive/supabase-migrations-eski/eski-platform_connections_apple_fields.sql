-- Apple Music bağlantısı için ek alanlar:
-- music_user_token: MusicKit JS'ten gelen kullanıcı token'ı (şifreli saklanır)
-- apple_reauth_required: token 401 döndüğünde set edilir; yeniden giriş gerektirir
-- storefront: kullanıcının Apple Music ülke kodu (TR, US vb.)
-- subscription_active: kullanıcının aktif Apple Music aboneliği var mı

ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS music_user_token    TEXT,
  ADD COLUMN IF NOT EXISTS apple_reauth_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS storefront          TEXT,
  ADD COLUMN IF NOT EXISTS subscription_active BOOLEAN;
