-- ============================================================
-- 0041_rls_service_role_only_intent.sql
-- Fable 5 güvenlik denetimi #7 (düşük): RLS açık ama policy'siz tablolar.
--
-- api_cooldowns / pipeline_runs / yt_search_quota tablolarında RLS AÇIK ama
-- hiçbir policy YOK → anon/authenticated için default-deny (yalnız worker'ın
-- kullandığı service_role bypass eder). Bu BİLİNÇLİ ve güvenlidir (bu tablolar
-- yalnızca worker/cron içindir, kullanıcıya açılmaz).
--
-- Advisor rls_enabled_no_policy (INFO) bunu "policy unutuldu mu?" diye işaretler.
-- Niyeti kalıcı olarak belgelemek için tablo yorumu ekleniyor — ileride biri
-- yanlışlıkla açan bir policy eklemesin. Davranış değişmez, yalnız COMMENT.
-- ============================================================

COMMENT ON TABLE public.api_cooldowns IS
  'service_role-only (worker). RLS açık, policy YOK = bilinçli default-deny. Kullanıcıya açık DEĞİL; policy EKLEME.';

COMMENT ON TABLE public.pipeline_runs IS
  'service_role-only (worker/cron kayıtları). RLS açık, policy YOK = bilinçli default-deny. Kullanıcıya açık DEĞİL; policy EKLEME.';

COMMENT ON TABLE public.yt_search_quota IS
  'service_role-only (YT Music günlük kota sayacı). RLS açık, policy YOK = bilinçli default-deny. Kullanıcıya açık DEĞİL; policy EKLEME.';
