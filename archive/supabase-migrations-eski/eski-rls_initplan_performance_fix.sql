-- ── RLS auth.uid() initplan performance fix (2026-06-22) ─────────────────────
-- Ref: get_advisors WARN — auth_rls_initplan
-- auth.uid() / auth.role() her satır için yeniden değerlendirilir.
-- (select auth.uid()) tek seferde değerlendirilir → büyük tablolarda belirgin fark.
--
-- Etkilenen tablolar: playlists, platform_connections, playlist_tracks,
-- play_events, export_jobs, migration_jobs, sync_rules, sync_runs,
-- auto_playlist_rules, auto_playlist_runs, user_preferences

-- ── playlists ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini görebilir" ON public.playlists;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini ekleyebilir" ON public.playlists;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini güncelleyebilir" ON public.playlists;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist'lerini silebilir" ON public.playlists;

CREATE POLICY "Kullanıcı kendi playlist'lerini görebilir"
  ON public.playlists FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi playlist'lerini ekleyebilir"
  ON public.playlists FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi playlist'lerini güncelleyebilir"
  ON public.playlists FOR UPDATE
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi playlist'lerini silebilir"
  ON public.playlists FOR DELETE
  USING ((select auth.uid()) = user_id);

-- ── platform_connections ─────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını görebilir" ON public.platform_connections;
DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını ekleyebilir" ON public.platform_connections;
DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını güncelleyebilir" ON public.platform_connections;
DROP POLICY IF EXISTS "Kullanıcı kendi bağlantılarını silebilir" ON public.platform_connections;

CREATE POLICY "Kullanıcı kendi bağlantılarını görebilir"
  ON public.platform_connections FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi bağlantılarını ekleyebilir"
  ON public.platform_connections FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi bağlantılarını güncelleyebilir"
  ON public.platform_connections FOR UPDATE
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi bağlantılarını silebilir"
  ON public.platform_connections FOR DELETE
  USING ((select auth.uid()) = user_id);

-- ── playlist_tracks ──────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini görebilir" ON public.playlist_tracks;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini ekleyebilir" ON public.playlist_tracks;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini güncelleyebilir" ON public.playlist_tracks;
DROP POLICY IF EXISTS "Kullanıcı kendi playlist track'lerini silebilir" ON public.playlist_tracks;

CREATE POLICY "Kullanıcı kendi playlist track'lerini görebilir"
  ON public.playlist_tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Kullanıcı kendi playlist track'lerini ekleyebilir"
  ON public.playlist_tracks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Kullanıcı kendi playlist track'lerini güncelleyebilir"
  ON public.playlist_tracks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Kullanıcı kendi playlist track'lerini silebilir"
  ON public.playlist_tracks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND p.user_id = (select auth.uid())
    )
  );

-- ── play_events ──────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanıcı kendi eventlerini görebilir" ON public.play_events;
DROP POLICY IF EXISTS "Kullanıcı kendi eventlerini ekleyebilir" ON public.play_events;

CREATE POLICY "Kullanıcı kendi eventlerini görebilir"
  ON public.play_events FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi eventlerini ekleyebilir"
  ON public.play_events FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

-- ── export_jobs ──────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Kullanıcı kendi job'larını görebilir" ON public.export_jobs;
DROP POLICY IF EXISTS "Kullanıcı kendi job'larını ekleyebilir" ON public.export_jobs;

CREATE POLICY "Kullanıcı kendi job'larını görebilir"
  ON public.export_jobs FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Kullanıcı kendi job'larını ekleyebilir"
  ON public.export_jobs FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

-- ── migration_jobs ───────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users see own migration jobs" ON public.migration_jobs;
DROP POLICY IF EXISTS "Users insert own migration jobs" ON public.migration_jobs;
DROP POLICY IF EXISTS "Users update own migration jobs" ON public.migration_jobs;

CREATE POLICY "Users see own migration jobs"
  ON public.migration_jobs FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own migration jobs"
  ON public.migration_jobs FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own migration jobs"
  ON public.migration_jobs FOR UPDATE
  USING ((select auth.uid()) = user_id);

-- ── sync_rules ───────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users see own sync rules" ON public.sync_rules;
DROP POLICY IF EXISTS "Users insert own sync rules" ON public.sync_rules;
DROP POLICY IF EXISTS "Users update own sync rules" ON public.sync_rules;
DROP POLICY IF EXISTS "Users delete own sync rules" ON public.sync_rules;

CREATE POLICY "Users see own sync rules"
  ON public.sync_rules FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own sync rules"
  ON public.sync_rules FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own sync rules"
  ON public.sync_rules FOR UPDATE
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users delete own sync rules"
  ON public.sync_rules FOR DELETE
  USING ((select auth.uid()) = user_id);

-- ── sync_runs ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users see own sync runs" ON public.sync_runs;

CREATE POLICY "Users see own sync runs"
  ON public.sync_runs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sync_rules sr
      WHERE sr.id = sync_runs.rule_id
        AND sr.user_id = (select auth.uid())
    )
  );

-- ── auto_playlist_rules ──────────────────────────────────────────────────────
DROP POLICY IF EXISTS "auto_playlist_rules_owner" ON public.auto_playlist_rules;

CREATE POLICY "auto_playlist_rules_owner"
  ON public.auto_playlist_rules
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ── auto_playlist_runs ───────────────────────────────────────────────────────
DROP POLICY IF EXISTS "auto_playlist_runs_owner" ON public.auto_playlist_runs;

CREATE POLICY "auto_playlist_runs_owner"
  ON public.auto_playlist_runs
  USING (
    EXISTS (
      SELECT 1 FROM public.auto_playlist_rules r
      WHERE r.id = auto_playlist_runs.rule_id
        AND r.user_id = (select auth.uid())
    )
  );

-- ── user_preferences ─────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "user_preferences_owner" ON public.user_preferences;

CREATE POLICY "user_preferences_owner"
  ON public.user_preferences
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
