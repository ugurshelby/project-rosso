-- Forward-only cleanup for removed Taste "Technical Log Signal" (inferences).
-- Owner-approved 2026-11-27. Safe: keeps user_export_signals, liked_songs_events
-- and playlist_track_events tables intact because other features use them.
--
-- Rollback note: deleted 'inferences' rows can be re-ingested from the user's
-- Spotify Account Data ZIP if ever needed; public.user_phase can re-add
-- 'inferences' to the IN list.

DELETE FROM public.user_export_signals
WHERE signal_source = 'inferences';

CREATE OR REPLACE FUNCTION public.user_phase(p_user uuid DEFAULT NULL::uuid)
 RETURNS TABLE(
   phase smallint,
   is_override boolean,
   natural_phase smallint,
   has_spotify boolean,
   has_history boolean,
   has_account_data boolean,
   has_technical_log boolean,
   processing boolean
 )
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user  uuid := COALESCE(p_user, auth.uid());
  v_sp    boolean;
  v_hist  boolean;
  v_acc   boolean;
  v_tech  boolean;
  v_proc  boolean;
  v_nat   smallint;
  v_ovr   smallint;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'user_required';
  END IF;

  IF auth.role() <> 'service_role' AND v_user <> auth.uid() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM platform_connections pc
    WHERE pc.user_id = v_user AND pc.platform = 'spotify' AND pc.is_active
  ) INTO v_sp;

  SELECT EXISTS (
    SELECT 1 FROM play_events pe
    WHERE pe.user_id = v_user AND pe.source = 'spotify_export'
  ) INTO v_hist;

  SELECT EXISTS (
           SELECT 1 FROM user_export_signals s
           WHERE s.user_id = v_user
             AND s.signal_source IN ('wrapped_2025', 'sound_capsule')
         )
      OR EXISTS (SELECT 1 FROM user_saved_library l WHERE l.user_id = v_user)
    INTO v_acc;

  SELECT EXISTS (
           SELECT 1 FROM user_export_signals s
           WHERE s.user_id = v_user
             AND s.signal_source IN ('daylist_aggregate', 'on_repeat', 'shuffle_behavior',
                                     'home_section_categories', 'playlist_created')
         )
      OR EXISTS (SELECT 1 FROM car_sessions c WHERE c.user_id = v_user)
    INTO v_tech;

  SELECT EXISTS (
    SELECT 1 FROM export_jobs ej
    WHERE ej.user_id = v_user AND ej.status IN ('queued', 'processing')
  ) INTO v_proc;

  v_nat := CASE
             WHEN v_acc AND v_tech THEN 4
             WHEN v_hist           THEN 3
             WHEN v_sp             THEN 2
             ELSE 1
           END;

  SELECT o.forced_phase INTO v_ovr
  FROM user_phase_overrides o
  WHERE o.user_id = v_user
    AND (o.expires_at IS NULL OR o.expires_at > now());

  RETURN QUERY SELECT
    COALESCE(v_ovr, v_nat)::smallint,
    (v_ovr IS NOT NULL),
    v_nat,
    v_sp, v_hist, v_acc, v_tech, v_proc;
END;
$function$;

REVOKE ALL ON FUNCTION public.user_phase(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.user_phase(uuid) TO authenticated, service_role;
