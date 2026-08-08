-- ============================================================
-- 0111 — gender/gender_pref kanonik değer kısıtı
-- (bekleyen-isler-envanteri madde 1'in kalıcı kapanışı)
--
-- Ölçüm (2026-07-18 gece oturumu): canlı veride yalnız kanonik İngilizce
-- değerler var (male/female/non-binary; gender_pref boş ya da bu kümenin
-- alt-kümesi). UI 2026-07-13'ten beri value=EN + label=TR yazıyor
-- (onboarding-wizard.tsx GENDER_OPTIONS/PREF_OPTIONS) — yani envanterde
-- 🔴 "en yüksek öncelik" duran TR/EN karışıklığı fiilen çözülmüştü; ama
-- gelecekte yanlış değer girişini engelleyen DB kısıtı YOKTU.
--
-- Bu CHECK'ler sınıfı kalıcı kapatır: bir daha "Erkek"/"Kadın" gibi
-- ekran-etiketi, eşleşme motorunun tam-string filtresini sessizce kıran
-- bir değer olarak yazılamaz — yazılırsa INSERT/UPDATE anında patlar.
-- ============================================================
ALTER TABLE public.social_profiles
  ADD CONSTRAINT social_profiles_gender_canonical
  CHECK (gender IS NULL OR gender IN ('female','male','non-binary','unspecified'));

ALTER TABLE public.social_profiles
  ADD CONSTRAINT social_profiles_gender_pref_canonical
  CHECK (gender_pref IS NULL OR gender_pref <@ ARRAY['female','male','non-binary']);
