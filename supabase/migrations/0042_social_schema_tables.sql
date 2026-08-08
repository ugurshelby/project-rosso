-- ============================================================
-- 0042_social_schema_tables.sql
-- FAZ SOCIAL S1 — Sosyal platform tabloları (Modül 2-3 + EK A/B).
-- Otorite: docs/vision/rosso-social-media.md; spec: 2026-07-08-social-media-modulu-spec.md
-- RLS + helper + public view AYRI migration'da (0043).
-- Modül 1 (taste) P6'da canlı (0032-0038); bu tablolar onun ÜZERİNE oturur.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS citext;

-- ── Sosyal profil (auth.users'a 1:1, taste'ten ayrı) ─────────────────────────
CREATE TABLE IF NOT EXISTS public.social_profiles (
  user_id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username        CITEXT UNIQUE NOT NULL,
  display_name    TEXT,
  bio             TEXT CHECK (char_length(bio) <= 300),
  birth_date      DATE NOT NULL,
  gender          TEXT NOT NULL,
  gender_pref     TEXT[] NOT NULL DEFAULT '{}',        -- ASLA client'a gitmez
  is_discoverable BOOLEAN NOT NULL DEFAULT true,
  onboarded_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 18+ kapısı: doğum tarihi en az 18 yıl önce
  CONSTRAINT adult_only CHECK (birth_date <= (CURRENT_DATE - INTERVAL '18 years')),
  CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_]{3,30}$')
);

-- ── Profil fotoğrafları (1-3, biri main) — private bucket path ────────────────
CREATE TABLE IF NOT EXISTS public.profile_photos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  position     SMALLINT NOT NULL DEFAULT 0,
  is_main      BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_profile_photos_user ON public.profile_photos(user_id);

-- ── Granular rıza (KVKK Modül 4.3) ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_consents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,  -- music_processing | taste_profile | gender_pref_matching | cross_border
  granted      BOOLEAN NOT NULL,
  granted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, consent_type)
);

-- ── Sosyal graf ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  followee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)
);
CREATE INDEX IF NOT EXISTS idx_follows_followee ON public.follows(followee_id);

CREATE TABLE IF NOT EXISTS public.blocks (
  blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON public.blocks(blocked_id);

CREATE TABLE IF NOT EXISTS public.reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile','comment','message')),
  target_id   UUID NOT NULL,
  category    TEXT NOT NULL,
  detail      TEXT,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','actioned','dismissed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Eşleşme (Modül 2) ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.match_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  raw_score   REAL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  UNIQUE (sender_id, receiver_id),
  CHECK (sender_id <> receiver_id)
);
CREATE INDEX IF NOT EXISTS idx_match_req_receiver ON public.match_requests(receiver_id, status);

CREATE TABLE IF NOT EXISTS public.match_daily_slots (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batch_date        DATE NOT NULL,
  raw_score         REAL NOT NULL,
  now_overlap       REAL,
  evergreen_overlap REAL,
  shared_rare       JSONB,
  state             TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active','requested','rejected','matched')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, candidate_id, batch_date),
  CHECK (user_id <> candidate_id)
);
CREATE INDEX IF NOT EXISTS idx_match_slots_user_date ON public.match_daily_slots(user_id, batch_date, state);

CREATE TABLE IF NOT EXISTS public.match_passes (
  user_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  passed_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, passed_id)
);

-- ── Mesajlaşma + comment/intro (Modül 3) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.conversations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended')),
  opened_via TEXT NOT NULL CHECK (opened_via IN ('mutual_follow','comment','match')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (user_a < user_b),   -- normalize → tek conversation
  UNIQUE (user_a, user_b)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body            TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at         TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS public.comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  status      TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  CHECK (sender_id <> receiver_id)
);
CREATE INDEX IF NOT EXISTS idx_comments_receiver ON public.comments(receiver_id, status);
