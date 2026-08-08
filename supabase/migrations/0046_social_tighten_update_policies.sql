-- ============================================================
-- 0046_social_tighten_update_policies.sql
-- GÜVENLİK düzeltmesi (otomatik denetim bulgusu, 2026-07-08):
-- 0043'teki mg_update/cm_update/mr_update politikaları gövde/sender gibi
-- DEĞİŞMEZ alanların UPDATE'ine izin veriyordu → mesaj tahrifatı / kimlik taklidi.
--
-- Çözüm: doğrudan UPDATE politikalarını KALDIR. Tek meşru mutasyonlar zaten dar
-- SECURITY DEFINER RPC'lerle yapılıyor:
--   - comments  → respond_comment (yalnız status: accept/reject, alıcı)
--   - match_requests → respond_match_request (yalnız status, alıcı)
--   - messages  → read_at için yeni mark_message_read RPC (yalnız ALICI, yalnız read_at)
-- Doğrudan UPDATE grant'ı da revoke edilir (RLS + grant ikili kilit).
-- ============================================================

-- ── Zayıf UPDATE politikalarını kaldır ───────────────────────────────────────
DROP POLICY IF EXISTS mg_update ON public.messages;
DROP POLICY IF EXISTS cm_update ON public.comments;
DROP POLICY IF EXISTS mr_update ON public.match_requests;

-- ── Doğrudan tablo UPDATE'ini authenticated'dan al (RPC SECURITY DEFINER yeter) ──
REVOKE UPDATE ON public.messages       FROM authenticated;
REVOKE UPDATE ON public.comments        FROM authenticated;
REVOKE UPDATE ON public.match_requests  FROM authenticated;

-- ── Okundu bilgisi: yalnız ALICI, yalnız read_at (gövde/sender dokunulamaz) ───
CREATE OR REPLACE FUNCTION public.mark_message_read(p_message UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_conv UUID;
  v_sender UUID;
BEGIN
  SELECT conversation_id, sender_id INTO v_conv, v_sender
  FROM public.messages WHERE id = p_message;
  IF v_conv IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;

  -- Yalnız konuşma katılımcısı VE mesajın göndereni DEĞİL (başkasının mesajını okur).
  IF NOT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = v_conv AND v_me IN (c.user_a, c.user_b)
  ) OR v_sender = v_me THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  UPDATE public.messages SET read_at = COALESCE(read_at, now())
  WHERE id = p_message;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_message_read(uuid) FROM anon;
