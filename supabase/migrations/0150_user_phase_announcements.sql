-- ============================================================
-- 0150_user_phase_announcements.sql  ·  P0.5 — faz geçiş duyurusu
--
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md §P0.5
--
-- AMAÇ: Kullanıcı yeni bir faza geçtiğinde bilgilendirme paneli BİR KEZ
-- gösterilsin; "sonra" derse 24 saat ertelensin; metinler güncellenirse
-- (content_version) yeniden gösterilebilsin.
--
-- Kayıt kullanıcı+faz başına tektir (PK). Panel her açılışta değil, yalnız
-- görülmemiş faz için çıkar.
--
-- §1.8: yalnız CREATE — geri alınamaz işlem YOK, idempotent.
-- §1.66: RLS açık; kullanıcı yalnız KENDİ kaydını görür/yazar.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_phase_announcements (
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phase           smallint NOT NULL CHECK (phase BETWEEN 1 AND 4),
  -- Metin sürümü: içerik güncellenirse artırılır, panel yeniden gösterilir.
  content_version smallint NOT NULL DEFAULT 1,
  seen_at         timestamptz,
  -- "Sonra bak" → 24 saat ertelenir.
  snoozed_until   timestamptz,
  dismissed_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, phase)
);

COMMENT ON TABLE public.user_phase_announcements IS
  'Faz geçiş panelinin kullanıcı başına durumu (görüldü/ertelendi/kapatıldı).';

ALTER TABLE public.user_phase_announcements ENABLE ROW LEVEL SECURITY;

-- SELECT/INSERT/UPDATE ayrı politikalar — tek ALL policy SELECT yolunda
-- "multiple permissive policies" uyarısı doğuruyordu (0141 dersi).
DROP POLICY IF EXISTS upa_select_own ON public.user_phase_announcements;
CREATE POLICY upa_select_own ON public.user_phase_announcements
  FOR SELECT USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS upa_insert_own ON public.user_phase_announcements;
CREATE POLICY upa_insert_own ON public.user_phase_announcements
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS upa_update_own ON public.user_phase_announcements;
CREATE POLICY upa_update_own ON public.user_phase_announcements
  FOR UPDATE USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ── Paneli işaretle (görüldü / ertele / kapat) ────────────────
CREATE OR REPLACE FUNCTION public.mark_phase_announcement(
  p_phase   smallint,
  p_action  text,            -- 'seen' | 'snooze' | 'dismiss'
  p_version smallint DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;
  IF p_action NOT IN ('seen', 'snooze', 'dismiss') THEN
    RAISE EXCEPTION 'invalid_action';
  END IF;

  INSERT INTO public.user_phase_announcements (user_id, phase, content_version, seen_at, snoozed_until, dismissed_at)
  VALUES (
    v_me,
    p_phase,
    p_version,
    CASE WHEN p_action IN ('seen', 'dismiss') THEN now() END,
    CASE WHEN p_action = 'snooze' THEN now() + interval '24 hours' END,
    CASE WHEN p_action = 'dismiss' THEN now() END
  )
  ON CONFLICT (user_id, phase) DO UPDATE SET
    content_version = EXCLUDED.content_version,
    seen_at       = COALESCE(user_phase_announcements.seen_at, EXCLUDED.seen_at),
    snoozed_until = EXCLUDED.snoozed_until,
    dismissed_at  = COALESCE(user_phase_announcements.dismissed_at, EXCLUDED.dismissed_at);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_phase_announcement(smallint, text, smallint)
  TO authenticated, service_role;
