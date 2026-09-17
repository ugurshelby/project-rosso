-- 0305_denetim_2026_09_17_index_duzeltmeleri.sql
-- Kaynak: docs/reference/genel-saglik-guvenlik-denetimi-2026-09-17.md, madde 12-13.
-- Kapsam: unindexed foreign key'lerin en sık JOIN/DELETE CASCADE edilenleri + 1 duplicate index.
--
-- Madde 14 (extension'ları public şemasından extensions şemasına taşıma) BİLİNÇLİ OLARAK
-- kapsam dışı bırakıldı: pg_trgm canlıda aktif kullanımda (idx_tracks_title_trgm, gin_trgm_ops) —
-- şema taşınırsa search_path her yerde (RPC'ler, PostgREST config) güncellenmeden trigram
-- arama sessizce kırılabilir. Bu, hijyen kazancına göre riski yüksek bir mimari değişiklik;
-- ayrı bir bakım penceresinde, search_path denetimiyle birlikte ele alınmalı.

-- ── 12. Unindexed foreign keys (öncelikli olanlar — sık JOIN/DELETE CASCADE yolları) ──
CREATE INDEX IF NOT EXISTS idx_comments_sender_id ON public.comments (sender_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_b ON public.conversations (user_b);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports (reporter_id);
CREATE INDEX IF NOT EXISTS idx_system_logs_user_id ON public.system_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_track_id ON public.playlist_tracks (track_id);
CREATE INDEX IF NOT EXISTS idx_match_daily_slots_candidate_id ON public.match_daily_slots (candidate_id);
CREATE INDEX IF NOT EXISTS idx_match_passes_passed_id ON public.match_passes (passed_id);
CREATE INDEX IF NOT EXISTS idx_suggestion_daily_pkg_candidate_id ON public.suggestion_daily_pkg (candidate_id);
CREATE INDEX IF NOT EXISTS idx_suggestion_passes_passed_id ON public.suggestion_passes (passed_id);
CREATE INDEX IF NOT EXISTS idx_discover_contrast_slots_candidate_id ON public.discover_contrast_slots (candidate_id);
CREATE INDEX IF NOT EXISTS idx_auto_playlist_runs_rule_id ON public.auto_playlist_runs (rule_id);
CREATE INDEX IF NOT EXISTS idx_car_sessions_import_job_id ON public.car_sessions (import_job_id);
CREATE INDEX IF NOT EXISTS idx_liked_songs_events_import_job_id ON public.liked_songs_events (import_job_id);
CREATE INDEX IF NOT EXISTS idx_playlist_track_events_import_job_id ON public.playlist_track_events (import_job_id);
CREATE INDEX IF NOT EXISTS idx_migration_jobs_playlist_id ON public.migration_jobs (playlist_id);
CREATE INDEX IF NOT EXISTS idx_migration_queue_playlist_id ON public.migration_queue (playlist_id);
CREATE INDEX IF NOT EXISTS idx_migration_queue_items_track_id ON public.migration_queue_items (track_id);
CREATE INDEX IF NOT EXISTS idx_profile_prompts_track_id ON public.profile_prompts (track_id);
CREATE INDEX IF NOT EXISTS idx_social_profiles_featured_playlist_id ON public.social_profiles (featured_playlist_id);
CREATE INDEX IF NOT EXISTS idx_sync_rules_playlist_id ON public.sync_rules (playlist_id);
CREATE INDEX IF NOT EXISTS idx_user_export_signals_export_job_id ON public.user_export_signals (export_job_id);
CREATE INDEX IF NOT EXISTS idx_user_top_strips_track_id ON public.user_top_strips (track_id);
CREATE INDEX IF NOT EXISTS idx_user_track_weights_representative_track_id ON public.user_track_weights (representative_track_id);

-- ── 13. Duplicate index temizliği ──
-- artists_name_normalized_key zaten UNIQUE constraint'in kendi indeksi; idx_artists_name_normalized
-- onunla birebir aynı kolonu kapsıyor (advisor: duplicate_index). UNIQUE constraint'i koru, fazlalığı kaldır.
DROP INDEX IF EXISTS public.idx_artists_name_normalized;
