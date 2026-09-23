-- ═══════════════════════════════════════════════════════════════════════════
-- 0339 — Spotify "kendi dev app'ini getir" (BYOC) kimlik bilgileri (2026-09-23)
--
-- Bağlam: Spotify Web API Development Mode uygulama başına 5 kullanıcı
-- allowlist'iyle sınırlı (2026-09-23'te Spotify'ın kendi sayfasından
-- doğrulandı). Extended Quota Mode'a geçiş yapay yollarla (çoklu hesap)
-- denenmedi — Spotify'ın kendi ToS'unda "verilen ek kotayı yalnız
-- incelenen kullanım amacı için kullan" maddesi ve geniş, bildirimsiz
-- fesih yetkisi var; Efendim bu riski almamayı seçti.
--
-- Karar (Efendim, 2026-09-23): Rosso'nun kendi paylaşılan dev app'i ÜRÜN
-- OLARAK sunulmaz — yalnız Efendim'in kişisel kullanımı. Canlı Spotify
-- senkronu isteyen HER kullanıcı kendi Spotify Developer app'ini kurar
-- (developer.spotify.com/dashboard, ücretsiz, ~2 dakika) ve Client
-- ID/Secret'ını Rosso'ya girer. Bu, Spotify'ın "development mode 5
-- kullanıcı" sınırını KULLANICI BAŞINA sıfırlar — her kullanıcı kendi app'inin
-- tek sahibi/kullanıcısı olur, ToS'a tam uyumlu (bkz. docs/plans/…).
--
-- ZIP tabanlı içe aktarma (mevcut akış) sürtünmesiz alternatif olarak kalır;
-- BYOC yalnız canlı senkron + Spotify'a geri yazma (mood playlist export)
-- isteyenler için.
--
-- ── Neden ayrı tablo, platform_connections'a kolon değil ────────────────
-- platform_connections KULLANICI-SPOTIFY bağlantısının durumunu tutar
-- (access/refresh token, senkron zamanı). BYOC kimlik bilgileri ayrı bir
-- kavram: "bu kullanıcı hangi Spotify APP'i üzerinden bağlanıyor" —
-- bağlantı kopsa bile (is_active=false, token süresi doldu) app kimliği
-- kalıcı olabilir/olmayabilir. Ayrı tablo, iki kavramı karıştırmaz ve
-- platform_connections'ın var olan tüm okuyucularını (worker dahil)
-- etkilemeden eklenir.
--
-- ── Neden client_secret ŞİFRELİ, client_id DEĞİL ─────────────────────────
-- Client ID zaten Spotify'ın kendi yetkilendirme URL'sinde AÇIK PARAMETRE
-- olarak gidiyor (bkz. api/spotify/connect) — gizli değil. Client Secret
-- ise token değişimini imzalayan gerçek sır; access/refresh token'larla
-- AYNI şifreleme (`lib/crypto/token-cipher.ts` ↔ `token_cipher.py`,
-- AES-256-GCM, TS/Python bit bit uyumlu) kullanılır. Aynı TOKEN_ENCRYPTION_KEY.
--
-- ── Neden client_secret asla dışa aktarılmaz ─────────────────────────────
-- `lib/account/data-export.ts` zaten Spotify access/refresh token'larını
-- "şifreli sır, ifşa güvenlik açığı" gerekçesiyle dışlıyor (2026-07-27'den
-- beri). BYOC client_secret aynı kategoride — kullanıcının KENDİ verisi
-- olsa da düz metin olarak asla geri verilmez. `data-export.ts` bu tabloyu
-- BİLEREK DIRECT_TABLES'a EKLEMİYOR; ekleyen biri bu notu okumalı.
--
-- ── Doğrulama ─────────────────────────────────────────────────────────
-- `verified_at` yalnız Rosso, girilen Client ID/Secret çiftini Spotify'ın
-- `client_credentials` grant'ıyla gerçekten test ettiğinde dolar (bkz.
-- api/spotify/byoc route). Doğrulanmamış satır OAuth akışında KULLANILMAZ
-- (fallback paylaşılan env'e düşer) — kullanıcı yanlış kopyaladığı bir
-- sırla sessizce kilitlenmesin.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.spotify_byoc_credentials (
  user_id       uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id     text NOT NULL,
  client_secret text NOT NULL, -- şifreli (aes-256-gcm), bkz. not
  verified_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT spotify_byoc_client_id_bicimi CHECK (char_length(client_id) BETWEEN 16 AND 64)
);

ALTER TABLE public.spotify_byoc_credentials ENABLE ROW LEVEL SECURITY;

-- Kullanıcı yalnız KENDİ satırını okur/yazar/siler — service-role zaten
-- RLS'i bypass eder (route handler'lar `createClient()` = kullanıcı oturumlu
-- client kullanır, aynen platform_connections deseni).
CREATE POLICY spotify_byoc_credentials_select_own
  ON public.spotify_byoc_credentials FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY spotify_byoc_credentials_insert_own
  ON public.spotify_byoc_credentials FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY spotify_byoc_credentials_update_own
  ON public.spotify_byoc_credentials FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY spotify_byoc_credentials_delete_own
  ON public.spotify_byoc_credentials FOR DELETE
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.spotify_byoc_credentials_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_spotify_byoc_credentials_updated_at ON public.spotify_byoc_credentials;
CREATE TRIGGER trg_spotify_byoc_credentials_updated_at
  BEFORE UPDATE ON public.spotify_byoc_credentials
  FOR EACH ROW EXECUTE FUNCTION public.spotify_byoc_credentials_updated_at();
