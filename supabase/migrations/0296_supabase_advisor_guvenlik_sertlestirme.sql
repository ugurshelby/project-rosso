-- 0296_supabase_advisor_guvenlik_sertlestirme.sql
-- Kaynak: Supabase Advisors CSV dökümü (Efendim sağladı, 2026-09-15) — 157
-- bulgu, tamamı SECURITY/WARN. docs/plans/user-system.md ADIM 5.
--
-- Bu migration 2 bulgu sınıfını kapatır (aşağıya bkz.); geri kalan 2 sınıf
-- ("extension_in_public" ve "auth_leaked_password_protection") bilinçli
-- olarak DIŞARIDA bırakıldı — gerekçe raporda, Efendim'e ayrıca soruldu.

-- ============================================================================
-- 1) authenticated_security_definer_function_executable (152 bulgudan 72'si)
--
-- Yöntem: CSV'deki her fonksiyonun `/rest/v1/rpc/<ad>` yolu web/src ve
-- admin/src'te `.rpc('<ad>')` olarak GERÇEKTEN çağrılıyor mu diye tarandı
-- (regex: \.rpc\(\s*['"`]<ad>). 80 fonksiyon istemciden çağrılıyor — onlara
-- DOKUNULMADI (kasıtlı API yüzeyi). Aşağıdaki 72 fonksiyon hiçbir yerden
-- `.rpc()` ile çağrılmıyor; şüpheli görünen isimler (get_my_profile,
-- get_follow_state, playlist_tracks_page, saved_library_page,
-- get_journey_survey_state, toggle_ritual_answer, get_ritual_state,
-- get_outgoing_match_requests vb.) ayrıca web/admin genelinde serbest metin
-- taramasıyla da doğrulandı — hiçbirinde ne kod ne yorum satırı referansı
-- bulundu; eski/üretilmiş (superseded) sürümler.
--
-- Neden güvenli: bu fonksiyonların hepsi ya (a) pg_cron/worker tarafından
-- SQL içinden çağrılan "build_*"/"compute_*" paket üreticileri (pg_cron
-- `postgres` rolüyle çalışır, bu REVOKE'tan etkilenmez), (b) worker'ın
-- SERVICE ROLE ile eriştiği yardımcılar (service_role bu REVOKE listesinde
-- yok, dokunulmaz) ya da (c) artık hiçbir yüzeyden çağrılmayan eski RPC'ler.
-- SECURITY DEFINER olduğu için iç çağrı zincirleri (bir fonksiyonun başka
-- birini SQL içinden çağırması) fonksiyon SAHİBİ olarak çalışır — bu
-- REVOKE'tan etkilenmez.
REVOKE EXECUTE ON FUNCTION public._affinity_pct_v2(p_score real) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.apply_liked_songs_weight(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.artist_image_backfill_candidates(p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.audit_recap_coverage(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.behavior_affinity(a uuid, b uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.budget_check_and_consume(p_scope text, p_count integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.budget_reset(p_scope text) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.budget_status() FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_discover_contrast_batch(p_user_id uuid, p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_journey_year_pkg(p_user_id uuid, p_covers integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_match_batch(p_user_id uuid, p_date date) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_mood_pkg(p_user_id uuid, p_mood_key text) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_suggestion_batch(p_user_id uuid, p_date date, p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_user_pattern_pkg(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_user_period_pkg(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_user_stats_pkg(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.build_user_taste_pkg(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_logs(p_days_to_keep integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.compute_user_behavioral_signals(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.compute_user_genre_vector(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.compute_user_identity(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.compute_user_mainstream(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.compute_user_track_weights(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.cover_backfill_candidates(p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.daylist_identity_contrast(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.daylist_name_pool(p_user_id uuid, p_min_count integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.genre_play_counts_2025(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_discover_contrast(p_user_id uuid, p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_follow_state(p_target uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_journey_lock_status(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_journey_mining_events(p_user_id uuid, p_year integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_journey_pillar_candidates(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_journey_survey_state(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_migration_queue(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_my_profile() FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_outgoing_match_requests(p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_ritual_state(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_export_signals(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_plan(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.invalidate_journey_years(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.is_real_user(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.mark_phase_announcement(p_phase smallint, p_action text, p_version smallint) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.mood_profile(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.pair_overlap_raw(a uuid, b uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.pair_score_v2(a uuid, b uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.paket_gorsel_adaylari_sanatci(p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.paket_gorsel_adaylari_track(p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.playlist_reco_candidates() FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.playlist_tracks_page(p_user_id uuid, p_playlist_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_discovery_total(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_genre_variety(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_hourly_distribution(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_listening_age(p_user_id uuid, p_from date, p_to date) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_number_one(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_real_user_ids() FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.recap_top_albums(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone, p_limit integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.refresh_listening_summary_cache(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.save_year_milestones(p_user_id uuid, p_year integer, p_career text[], p_love text[], p_social text[], p_vibe text[]) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.saved_library_page(p_user_id uuid, p_item_type text, p_limit integer, p_offset integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.shuffle_identity(p_user_id uuid, p_from timestamp with time zone, p_to timestamp with time zone) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.shuffle_similarity(a uuid, b uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.social_circle_degrees(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.soundcapsule_coverage(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.toggle_ritual_answer(p_user_id uuid, p_question_key text, p_year integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.track_genre_plays_2025(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.user_liked_track_ids(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.user_migration_capacity_today(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.user_phase(p_user uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.wrapped_engine_inputs(p_user_id uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.wrapped_taste_similarity(a uuid, b uuid) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.year_has_enough_data(p_user_id uuid, p_year integer) FROM authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.yt_pool_remaining_tracks() FROM authenticated, anon;

-- ============================================================================
-- 2) public_bucket_allows_listing (1 bulgu)
--
-- `catalog-images` bucket'ı public (track/artist/playlist kapakları, Spotify'da
-- zaten herkese açık). `ci_bucket_select` policy'si storage.objects üzerinde
-- geniş SELECT veriyordu — bu, bucket içeriğini LİSTELEMEYE izin verir
-- (Supabase Storage'ın public URL servis yolu bu policy'ye bağımlı DEĞİLDİR;
-- `getPublicUrl()` ile üretilen URL'ler RLS'i bypass eder). Kod tarafı
-- doğrulandı: web/src/lib/images/catalog-cache.ts yalnız
-- `createServiceClient()` (yazma) ve `getPublicUrl()` (okuma) kullanıyor —
-- hiçbir yerde `.storage.from().list()` veya `.download()` ile bu bucket'a
-- oturum bazlı erişim yok. Policy'yi tamamen kaldırmak görsellerin
-- görüntülenmesini ETKİLEMEZ, yalnız toplu listelemeyi kapatır.
DROP POLICY IF EXISTS ci_bucket_select ON storage.objects;
