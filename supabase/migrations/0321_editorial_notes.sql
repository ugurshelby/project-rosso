-- 0321_editorial_notes.sql
-- Katman D (Editoryal Motor, rosso-ai-integration.md §6) — AI'ın yazdığı kısa
-- editoryal metinlerin TEK deposu: Recap "3 kelimelik karakter", Journey "yıl
-- notu", Liner Notes "küratör notu".
--
-- 🔴 AI VAZGEÇİLMEZ DEĞİL: bu tablo boşsa üç ekran da eksiksiz açılır, yalnız
-- editoryal satır çizilmez. Okuma sahibin kendi satırlarıyla sınırlı (RLS);
-- YAZMA yalnız service_role (cron) — istemci kendi "AI notunu" yazamaz.
--
-- input_hash: notun üretildiği veri özeti. Veri değişmedikçe (aynı hash) model
-- yeniden ÇAĞRILMAZ → maliyet ve kota korunur.

CREATE TABLE IF NOT EXISTS public.editorial_notes (
  user_id        uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind           text        NOT NULL CHECK (kind IN ('recap_character', 'journey_years', 'liner_note')),
  -- recap: period_label · journey: 'all' · liner: mood_key
  scope          text        NOT NULL CHECK (char_length(scope) BETWEEN 1 AND 80),
  body           jsonb       NOT NULL,
  input_hash     text        NOT NULL,
  model          text        NOT NULL,
  prompt_version text        NOT NULL,
  generated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, scope)
);

ALTER TABLE public.editorial_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS editorial_notes_sahibi_okur ON public.editorial_notes;
CREATE POLICY editorial_notes_sahibi_okur ON public.editorial_notes
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.editorial_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.editorial_notes TO authenticated;
GRANT ALL ON public.editorial_notes TO service_role;

-- Nöbetçi: istemci rolleri YAZAMAMALI.
DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.editorial_notes', 'INSERT')
     OR has_table_privilege('authenticated', 'public.editorial_notes', 'UPDATE')
     OR has_table_privilege('anon', 'public.editorial_notes', 'SELECT') THEN
    RAISE EXCEPTION '0321: editorial_notes yetkileri fazla geniş';
  END IF;
END $$;
