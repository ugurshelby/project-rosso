-- 0351 — RLS performans düzeltmeleri (2026-09-24 performans denetimi)
--
-- Kaynak: Supabase performans danışmanı (get_advisors) + EXPLAIN. Davranış
-- DEĞİŞMEZ; yalnız politikaların DEĞERLENDİRİLME biçimi değişir.
--
-- ─── 1. Demo persona politikaları: satır başına fonksiyon çağrısı ─────────
-- 0347 her okuma tablosuna `USING (demo_mi(user_id))` ekledi. `demo_mi`
-- SECURITY DEFINER bir SQL fonksiyonu → planner onu satır içine alamaz,
-- HER SATIR için ayrı çağrılır. Sahibin kendi politikasıyla OR'lanınca:
--
--   Filter: (demo_mi(user_id) OR ((InitPlan 1).col1 = user_id))   ← EXPLAIN
--
-- yani kullanıcının kendi `play_events` satırlarında bile her satır için bir
-- `demo_personalar` alt sorgusu koşuyor, ve OR'un bir kolu indekslenemediği
-- için `user_id` indeksi öncül anahtar olarak kullanılamıyor.
--
-- Çözüm: demo kimliklerini BİR KEZ dizi olarak al (InitPlan), satırda yalnız
-- `user_id = ANY(dizi)` karşılaştırması yap. `(SELECT f())` sarmalı Postgres'e
-- "sorgu başına bir kez değerlendir" der; `= ANY(dizi)` indekslenebilir.
--
-- ⚠ `::uuid[]` cast'i ŞART: `ANY ((SELECT f()))` Postgres'te `ANY (alt sorgu)`
-- olarak ayrıştırılır ve her satırı `uuid[]` sayar → `uuid = uuid[]` hatası
-- (42883, Efendim'in ilk uygulamasında alındı). Cast ifadeyi skaler alt
-- sorguya (InitPlan) çevirir, `ANY` diziye uygulanır.
--
-- Eşdeğerlik: `demo_mi(p)` = `p IS NOT NULL AND EXISTS(demo_personalar.user_id = p)`.
-- `p = ANY(dizi)`: p NULL ise NULL (→ satır görünmez), değilse dizide varsa
-- true. Dizi boşsa false. Aynı küme.
--
-- ─── 2. auth_rls_initplan (7 politika) ────────────────────────────────────
-- `auth.uid()` çıplak yazılınca satır başına yeniden hesaplanır; `(select
-- auth.uid())` sorgu başına bir kez (Supabase önerisi). Mantık aynı.
--
-- ─── 3. İndekssiz yabancı anahtarlar (2) ──────────────────────────────────
-- Kullanıcı silme (ON DELETE) ve join'lerde tam tarama önler.

CREATE OR REPLACE FUNCTION public.demo_kullanici_idleri()
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce(array_agg(d.user_id) FILTER (WHERE d.user_id IS NOT NULL), '{}'::uuid[])
  FROM public.demo_personalar d;
$$;

COMMENT ON FUNCTION public.demo_kullanici_idleri() IS
  'Demo persona kullanıcı kimlikleri (dizi). RLS politikalarında (SELECT ...) sarmalıyla '
  'sorgu başına BİR KEZ değerlendirilir — demo_mi() satır başına çağrılıyordu (0351).';

REVOKE ALL ON FUNCTION public.demo_kullanici_idleri() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.demo_kullanici_idleri() TO authenticated, service_role;

ALTER POLICY car_sessions_demo_oku ON public.car_sessions
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY journey_arc_demo_oku ON public.journey_arc
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY journey_year_milestones_demo_oku ON public.journey_year_milestones
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY journey_year_pkg_demo_oku ON public.journey_year_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY liked_songs_events_demo_oku ON public.liked_songs_events
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY mood_pkg_demo_oku ON public.mood_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY play_events_demo_oku ON public.play_events
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY playlist_track_events_demo_oku ON public.playlist_track_events
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY recaps_demo_oku ON public.recaps
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_export_signals_demo_oku ON public.user_export_signals
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_genre_vectors_demo_oku ON public.user_genre_vectors
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_pattern_pkg_demo_oku ON public.user_pattern_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_period_pkg_demo_oku ON public.user_period_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_stats_pkg_demo_oku ON public.user_stats_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_taste_pkg_demo_oku ON public.user_taste_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_taste_profile_demo_oku ON public.user_taste_profile
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY user_top_strips_demo_oku ON public.user_top_strips
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));
ALTER POLICY year_pkg_demo_oku ON public.year_pkg
  USING (user_id = ANY ((SELECT public.demo_kullanici_idleri())::uuid[]));

-- auth_rls_initplan
ALTER POLICY kullanici_animasyonlari_oku ON public.kullanici_animasyonlari
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY kullanici_animasyonlari_ekle ON public.kullanici_animasyonlari
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY user_music_intelligence_self_read ON public.user_music_intelligence
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY spotify_byoc_credentials_select_own ON public.spotify_byoc_credentials
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY spotify_byoc_credentials_insert_own ON public.spotify_byoc_credentials
  WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY spotify_byoc_credentials_update_own ON public.spotify_byoc_credentials
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY spotify_byoc_credentials_delete_own ON public.spotify_byoc_credentials
  USING ((SELECT auth.uid()) = user_id);

-- İndekssiz yabancı anahtarlar
CREATE INDEX IF NOT EXISTS idx_cron_kullanici_sirasi_user_id
  ON public.cron_kullanici_sirasi (user_id);
CREATE INDEX IF NOT EXISTS idx_mood_track_feedback_track_id
  ON public.mood_track_feedback (track_id);
