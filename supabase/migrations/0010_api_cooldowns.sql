-- ============================================================
-- 0010_api_cooldowns.sql
-- DB-tabanlı API kota/cooldown — bellek bayrağı yerine kalıcı durum.
-- Worker 429 yiyince blocked_until damgası vurur, sleep ETMEZ.
-- ============================================================

CREATE TABLE IF NOT EXISTS api_cooldowns (
  provider      TEXT PRIMARY KEY,
  blocked_until TIMESTAMPTZ,
  reason        TEXT,
  hit_count     INTEGER NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE api_cooldowns ENABLE ROW LEVEL SECURITY;
-- Politika yok → yalnızca service_role (RLS bypass) erişir.

-- cooldown_get: provider'ın güncel cooldown durumunu döndür
CREATE OR REPLACE FUNCTION public.cooldown_get(p_provider TEXT)
RETURNS TABLE (blocked_until TIMESTAMPTZ, reason TEXT, hit_count INTEGER)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.blocked_until, c.reason, c.hit_count
  FROM api_cooldowns c
  WHERE c.provider = p_provider;
$$;

-- cooldown_set: 429 sonrası damga vur (hit_count artırılır)
CREATE OR REPLACE FUNCTION public.cooldown_set(
  p_provider      TEXT,
  p_blocked_until TIMESTAMPTZ,
  p_reason        TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO api_cooldowns (provider, blocked_until, reason, hit_count, updated_at)
  VALUES (p_provider, p_blocked_until, p_reason, 1, NOW())
  ON CONFLICT (provider) DO UPDATE
    SET blocked_until = EXCLUDED.blocked_until,
        reason        = EXCLUDED.reason,
        hit_count     = api_cooldowns.hit_count + 1,
        updated_at    = NOW();
END;
$$;

GRANT EXECUTE ON FUNCTION public.cooldown_get(TEXT)  TO service_role;
GRANT EXECUTE ON FUNCTION public.cooldown_set(TEXT, TIMESTAMPTZ, TEXT) TO service_role;
REVOKE EXECUTE ON FUNCTION public.cooldown_get(TEXT)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cooldown_set(TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
