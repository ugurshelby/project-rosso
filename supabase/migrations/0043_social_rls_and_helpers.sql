-- ============================================================
-- 0043_social_rls_and_helpers.sql
-- FAZ SOCIAL S1 — RLS + are_blocked helper + gender_pref-gizli public view.
-- Otorite: rosso-social-media.md Modül 4.5; spec §1.5.
-- Her tablo RLS; block her yüzeyde; gender_pref/birth_date client'a SIZMAZ.
-- ============================================================

-- ── Block helper (STABLE, iki yönlü) — her yüzey kullanır ────────────────────
CREATE OR REPLACE FUNCTION public.are_blocked(a UUID, b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocks
    WHERE (blocker_id = a AND blocked_id = b)
       OR (blocker_id = b AND blocked_id = a)
  );
$$;

-- ── RLS aç ───────────────────────────────────────────────────────────────────
ALTER TABLE public.social_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_photos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_requests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_daily_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_passes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments        ENABLE ROW LEVEL SECURITY;

-- ── social_profiles: sahibi yazar; SELECT sınırlı (gender_pref sızmasın diye
--    okuma public view'dan yapılır, tabloya doğrudan SELECT yalnız sahibi) ─────
DROP POLICY IF EXISTS sp_select_own ON public.social_profiles;
CREATE POLICY sp_select_own ON public.social_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS sp_insert_own ON public.social_profiles;
CREATE POLICY sp_insert_own ON public.social_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS sp_update_own ON public.social_profiles;
CREATE POLICY sp_update_own ON public.social_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- ── profile_photos: sahibi yazar; SELECT sahibi + değil-block başkaları ───────
DROP POLICY IF EXISTS pp_select ON public.profile_photos;
CREATE POLICY pp_select ON public.profile_photos
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR NOT public.are_blocked(auth.uid(), user_id));
DROP POLICY IF EXISTS pp_write ON public.profile_photos;
CREATE POLICY pp_write ON public.profile_photos
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── user_consents: yalnız sahibi ─────────────────────────────────────────────
DROP POLICY IF EXISTS uc_own ON public.user_consents;
CREATE POLICY uc_own ON public.user_consents
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── follows: ilgili iki taraf görür; follower yazar ──────────────────────────
DROP POLICY IF EXISTS fl_select ON public.follows;
CREATE POLICY fl_select ON public.follows
  FOR SELECT TO authenticated USING (auth.uid() IN (follower_id, followee_id));
DROP POLICY IF EXISTS fl_insert ON public.follows;
CREATE POLICY fl_insert ON public.follows
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = follower_id AND NOT public.are_blocked(follower_id, followee_id));
DROP POLICY IF EXISTS fl_delete ON public.follows;
CREATE POLICY fl_delete ON public.follows
  FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- ── blocks: yalnız blocker ───────────────────────────────────────────────────
DROP POLICY IF EXISTS bl_own ON public.blocks;
CREATE POLICY bl_own ON public.blocks
  FOR ALL TO authenticated USING (auth.uid() = blocker_id) WITH CHECK (auth.uid() = blocker_id);

-- ── reports: reporter insert; okuma yalnız service_role (moderasyon) ──────────
DROP POLICY IF EXISTS rp_insert ON public.reports;
CREATE POLICY rp_insert ON public.reports
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
-- SELECT policy YOK → authenticated okuyamaz (service_role bypass eder). Bilinçli.

-- ── match_requests: sender/receiver görür; sender insert; receiver update ─────
DROP POLICY IF EXISTS mr_select ON public.match_requests;
CREATE POLICY mr_select ON public.match_requests
  FOR SELECT TO authenticated USING (auth.uid() IN (sender_id, receiver_id));
DROP POLICY IF EXISTS mr_insert ON public.match_requests;
CREATE POLICY mr_insert ON public.match_requests
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND NOT public.are_blocked(sender_id, receiver_id));
DROP POLICY IF EXISTS mr_update ON public.match_requests;
CREATE POLICY mr_update ON public.match_requests
  FOR UPDATE TO authenticated USING (auth.uid() = receiver_id);

-- ── match_daily_slots: yalnız user_id görür; yazma service_role (batch) ───────
DROP POLICY IF EXISTS ms_select ON public.match_daily_slots;
CREATE POLICY ms_select ON public.match_daily_slots
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- INSERT/UPDATE policy YOK → yalnız service_role (batch RPC).

-- ── match_passes: yalnız user_id ─────────────────────────────────────────────
DROP POLICY IF EXISTS mp_own ON public.match_passes;
CREATE POLICY mp_own ON public.match_passes
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── conversations: katılımcı görür ───────────────────────────────────────────
DROP POLICY IF EXISTS cv_select ON public.conversations;
CREATE POLICY cv_select ON public.conversations
  FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));
-- INSERT/UPDATE RPC ile (open_or_get_conversation / end_conversation).

-- ── messages: conversation katılımcısı + değil-block; sender yazar ───────────
DROP POLICY IF EXISTS mg_select ON public.messages;
CREATE POLICY mg_select ON public.messages
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b)
  ));
DROP POLICY IF EXISTS mg_insert ON public.messages;
CREATE POLICY mg_insert ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND c.status = 'active'
        AND auth.uid() IN (c.user_a, c.user_b)
        AND NOT public.are_blocked(c.user_a, c.user_b)
    )
  );
DROP POLICY IF EXISTS mg_update ON public.messages;
CREATE POLICY mg_update ON public.messages
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b)
  ));  -- read_at işaretleme

-- ── comments: görünürlük asimetrisi (§3.2) ───────────────────────────────────
-- Alıcı her zaman görür; gönderen yalnız reddedilmemişse görür.
DROP POLICY IF EXISTS cm_select ON public.comments;
CREATE POLICY cm_select ON public.comments
  FOR SELECT TO authenticated
  USING (
    auth.uid() = receiver_id
    OR (auth.uid() = sender_id AND status <> 'rejected')
  );
DROP POLICY IF EXISTS cm_insert ON public.comments;
CREATE POLICY cm_insert ON public.comments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND NOT public.are_blocked(sender_id, receiver_id));
DROP POLICY IF EXISTS cm_update ON public.comments;
CREATE POLICY cm_update ON public.comments
  FOR UPDATE TO authenticated USING (auth.uid() = receiver_id);  -- accept/reject

-- ── Public profil view — gender_pref + birth_date HARİÇ, age hesaplı, block filtreli ──
CREATE OR REPLACE VIEW public.social_profiles_public
WITH (security_invoker = true) AS
SELECT
  sp.user_id,
  sp.username,
  sp.display_name,
  sp.bio,
  sp.gender,
  date_part('year', age(sp.birth_date))::int AS age,
  sp.is_discoverable,
  sp.created_at
FROM public.social_profiles sp
WHERE NOT public.are_blocked(auth.uid(), sp.user_id);

GRANT SELECT ON public.social_profiles_public TO authenticated;

COMMENT ON VIEW public.social_profiles_public IS
  'Public profil okuma yüzeyi. gender_pref + ham birth_date SIZDIRILMAZ (yalnız hesaplı age). Block filtreli.';
