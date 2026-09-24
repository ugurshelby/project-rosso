-- 0346 — Kullanıcı dil tercihi (2026-09-24)
--
-- Uygulamanın ana dili İngilizce, her şeyin Türkçe karşılığı var; onboarding'in
-- ilk adımı dil seçimi (docs/plans/yeni-kullanici-deneyimi-quick-start.md §13).
--
--   locale IS NULL → kullanıcı henüz SEÇMEDİ (onboarding dil adımı gösterilir)
--   'en' | 'tr'    → seçti; arayüz bu dilde çalışır
--
-- Çözümleme sırası (`web/src/lib/i18n/server.ts`): bu kolon → `rosso-locale`
-- çerezi → Accept-Language → 'en'. Yeni kolon eklemelidir; mevcut satırlar NULL
-- kalır (= henüz seçmedi, davranış değişmez: tarayıcı diline/İngilizce'ye düşer).
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS locale text;
ALTER TABLE public.user_preferences DROP CONSTRAINT IF EXISTS user_preferences_locale_check;
ALTER TABLE public.user_preferences
  ADD CONSTRAINT user_preferences_locale_check CHECK (locale IS NULL OR locale IN ('en', 'tr'));
