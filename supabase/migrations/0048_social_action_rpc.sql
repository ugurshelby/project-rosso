-- ============================================================
-- 0048_social_action_rpc.sql
-- FAZ SOCIAL S4-S6 — Aksiyon RPC'leri: eşleşme yanıt, takip, sohbet, comment,
-- block, report. Hepsi SECURITY DEFINER + auth.uid() guard. Otorite: Modül 2-4.
-- ============================================================

-- ── conversation normalize helper (user_a < user_b) ─────────────────────────
CREATE OR REPLACE FUNCTION public._ordered_pair(x UUID, y UUID)
RETURNS UUID[] LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN x < y THEN ARRAY[x,y] ELSE ARRAY[y,x] END;
$$;

-- ── EŞLEŞME (Modül 2.2) ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.send_match_request(p_candidate UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id UUID; v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'unauthenticated'; END IF;
  IF public.are_blocked(v_me, p_candidate) THEN RAISE EXCEPTION 'blocked'; END IF;
  INSERT INTO public.match_requests (sender_id, receiver_id, status)
  VALUES (v_me, p_candidate, 'pending')
  ON CONFLICT (sender_id, receiver_id) DO NOTHING
  RETURNING id INTO v_id;
  UPDATE public.match_daily_slots SET state='requested'
  WHERE user_id=v_me AND candidate_id=p_candidate AND state='active';
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_match_request(p_request UUID, p_accept BOOLEAN)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_sender UUID; v_conv UUID; v_pair UUID[];
BEGIN
  SELECT sender_id INTO v_sender FROM public.match_requests
  WHERE id=p_request AND receiver_id=v_me AND status='pending';
  IF v_sender IS NULL THEN RAISE EXCEPTION 'not_found_or_forbidden'; END IF;

  UPDATE public.match_requests
  SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END, resolved_at=now()
  WHERE id=p_request;

  IF p_accept THEN
    v_pair := public._ordered_pair(v_me, v_sender);
    INSERT INTO public.conversations (user_a, user_b, opened_via)
    VALUES (v_pair[1], v_pair[2], 'match')
    ON CONFLICT (user_a, user_b) DO UPDATE SET status='active', updated_at=now()
    RETURNING id INTO v_conv;
    UPDATE public.match_daily_slots SET state='matched'
    WHERE candidate_id IN (v_me, v_sender) AND user_id IN (v_me, v_sender);
    RETURN v_conv;
  END IF;
  RETURN NULL;  -- ret: sessiz, slot boşalır
END;
$$;

CREATE OR REPLACE FUNCTION public.pass_candidate(p_candidate UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid();
BEGIN
  INSERT INTO public.match_passes (user_id, passed_id) VALUES (v_me, p_candidate)
  ON CONFLICT DO NOTHING;
  UPDATE public.match_daily_slots SET state='rejected'
  WHERE user_id=v_me AND candidate_id=p_candidate;
END;
$$;

-- ── TAKİP (Modül 3.1) ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.follow_user(p_target UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_pair UUID[];
BEGIN
  IF public.are_blocked(v_me, p_target) THEN RAISE EXCEPTION 'blocked'; END IF;
  INSERT INTO public.follows (follower_id, followee_id) VALUES (v_me, p_target)
  ON CONFLICT DO NOTHING;
  -- karşılıklı olduysa conversation aç (mutual_follow)
  IF EXISTS (SELECT 1 FROM public.follows WHERE follower_id=p_target AND followee_id=v_me) THEN
    v_pair := public._ordered_pair(v_me, p_target);
    INSERT INTO public.conversations (user_a, user_b, opened_via)
    VALUES (v_pair[1], v_pair[2], 'mutual_follow')
    ON CONFLICT (user_a, user_b) DO UPDATE SET status='active', updated_at=now();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.unfollow_user(p_target UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.follows WHERE follower_id=auth.uid() AND followee_id=p_target;
END;
$$;

-- ── SOHBET + MESAJ (Modül 3.1, 3.3) ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.open_or_get_conversation(p_target UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_pair UUID[]; v_conv UUID; v_mutual BOOLEAN;
BEGIN
  IF public.are_blocked(v_me, p_target) THEN RAISE EXCEPTION 'blocked'; END IF;
  v_pair := public._ordered_pair(v_me, p_target);
  SELECT id INTO v_conv FROM public.conversations WHERE user_a=v_pair[1] AND user_b=v_pair[2];
  IF v_conv IS NOT NULL THEN RETURN v_conv; END IF;
  -- yalnız karşılıklı takip varsa yeni açılabilir (comment/match ayrı yollarla açar)
  v_mutual := EXISTS (SELECT 1 FROM public.follows WHERE follower_id=v_me AND followee_id=p_target)
          AND EXISTS (SELECT 1 FROM public.follows WHERE follower_id=p_target AND followee_id=v_me);
  IF NOT v_mutual THEN RAISE EXCEPTION 'not_mutual'; END IF;
  INSERT INTO public.conversations (user_a, user_b, opened_via)
  VALUES (v_pair[1], v_pair[2], 'mutual_follow') RETURNING id INTO v_conv;
  RETURN v_conv;
END;
$$;

CREATE OR REPLACE FUNCTION public.end_conversation(p_conversation UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.conversations SET status='ended', updated_at=now()
  WHERE id=p_conversation AND auth.uid() IN (user_a, user_b);
END;
$$;

-- Mesaj gönderme RLS insert policy ile de korunuyor; RPC kolaylık + updated_at.
CREATE OR REPLACE FUNCTION public.send_message(p_conversation UUID, p_body TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_id UUID; v_a UUID; v_b UUID; v_status TEXT;
BEGIN
  SELECT user_a, user_b, status INTO v_a, v_b, v_status
  FROM public.conversations WHERE id=p_conversation;
  IF v_me NOT IN (v_a, v_b) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF v_status <> 'active' THEN RAISE EXCEPTION 'conversation_ended'; END IF;
  IF public.are_blocked(v_a, v_b) THEN RAISE EXCEPTION 'blocked'; END IF;
  INSERT INTO public.messages (conversation_id, sender_id, body)
  VALUES (p_conversation, v_me, p_body) RETURNING id INTO v_id;
  UPDATE public.conversations SET updated_at=now() WHERE id=p_conversation;
  RETURN v_id;
END;
$$;

-- ── COMMENT/INTRO (Modül 3.2 — ret sayacı + görünürlük asimetrisi) ───────────
CREATE OR REPLACE FUNCTION public.send_comment(p_target UUID, p_body TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_id UUID; v_rejects INT;
BEGIN
  IF public.are_blocked(v_me, p_target) THEN RAISE EXCEPTION 'blocked'; END IF;
  -- ret sayacı: 2. ret sonrası artık atamaz (§3.2)
  SELECT count(*) INTO v_rejects FROM public.comments
  WHERE sender_id=v_me AND receiver_id=p_target AND status='rejected';
  IF v_rejects >= 2 THEN RAISE EXCEPTION 'comment_limit_reached'; END IF;
  INSERT INTO public.comments (sender_id, receiver_id, body)
  VALUES (v_me, p_target, p_body) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_comment(p_comment UUID, p_accept BOOLEAN)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid(); v_sender UUID; v_pair UUID[]; v_conv UUID;
BEGIN
  SELECT sender_id INTO v_sender FROM public.comments
  WHERE id=p_comment AND receiver_id=v_me AND status='sent';
  IF v_sender IS NULL THEN RAISE EXCEPTION 'not_found_or_forbidden'; END IF;
  UPDATE public.comments
  SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END, resolved_at=now()
  WHERE id=p_comment;
  IF p_accept THEN
    v_pair := public._ordered_pair(v_me, v_sender);
    INSERT INTO public.conversations (user_a, user_b, opened_via)
    VALUES (v_pair[1], v_pair[2], 'comment')
    ON CONFLICT (user_a, user_b) DO UPDATE SET status='active', updated_at=now()
    RETURNING id INTO v_conv;
    RETURN v_conv;
  END IF;
  RETURN NULL;
END;
$$;

-- ── BLOCK / REPORT (Modül 3.4) ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.block_user(p_target UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me UUID := auth.uid();
BEGIN
  IF v_me = p_target THEN RAISE EXCEPTION 'cannot_block_self'; END IF;
  INSERT INTO public.blocks (blocker_id, blocked_id) VALUES (v_me, p_target)
  ON CONFLICT DO NOTHING;
  -- takipleri iki yönlü kopar (§3.4)
  DELETE FROM public.follows
  WHERE (follower_id=v_me AND followee_id=p_target)
     OR (follower_id=p_target AND followee_id=v_me);
END;
$$;

CREATE OR REPLACE FUNCTION public.unblock_user(p_target UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.blocks WHERE blocker_id=auth.uid() AND blocked_id=p_target;
  -- unblock eski ilişkiyi GERİ GETİRMEZ (§3.4) — yalnız block kaydı silinir.
END;
$$;

CREATE OR REPLACE FUNCTION public.report_target(p_type TEXT, p_target UUID, p_category TEXT, p_detail TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id UUID;
BEGIN
  INSERT INTO public.reports (reporter_id, target_type, target_id, category, detail)
  VALUES (auth.uid(), p_type, p_target, p_category, p_detail) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- anon revoke (hepsi authenticated aksiyonu)
REVOKE EXECUTE ON FUNCTION public.send_match_request(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.respond_match_request(uuid, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pass_candidate(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.follow_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.unfollow_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.open_or_get_conversation(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.end_conversation(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.send_message(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.send_comment(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.respond_comment(uuid, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.block_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.unblock_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.report_target(text, uuid, text, text) FROM anon;
