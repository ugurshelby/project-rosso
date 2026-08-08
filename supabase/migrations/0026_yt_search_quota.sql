-- ============================================================
-- 0026_yt_search_quota.sql
-- YouTube Data API v3 search.list günlük kota sayacı — proje geneli
-- 100 çağrı/gün sınırı (Google, tüm kullanıcılar paylaşır). Worker,
-- her search.list çağrısından önce bu sayacı kontrol eder/artırır.
-- ============================================================

CREATE TABLE IF NOT EXISTS yt_search_quota (
  quota_date  DATE PRIMARY KEY,
  used_count  INTEGER NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE yt_search_quota ENABLE ROW LEVEL SECURITY;
-- Politika yok → yalnızca service_role (RLS bypass) erişir.

-- yt_search_quota_increment: bugünün sayacını 1 artırıp yeni değeri döner.
CREATE OR REPLACE FUNCTION public.yt_search_quota_increment()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO yt_search_quota (quota_date, used_count, updated_at)
  VALUES (CURRENT_DATE, 1, NOW())
  ON CONFLICT (quota_date) DO UPDATE
    SET used_count = yt_search_quota.used_count + 1,
        updated_at = NOW()
  RETURNING used_count INTO v_count;
  RETURN v_count;
END;
$$;

-- yt_search_quota_get: bugünün kullanılan sayacını döner (yoksa 0).
CREATE OR REPLACE FUNCTION public.yt_search_quota_get()
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT used_count FROM yt_search_quota WHERE quota_date = CURRENT_DATE),
    0
  );
$$;

GRANT EXECUTE ON FUNCTION public.yt_search_quota_increment() TO service_role;
GRANT EXECUTE ON FUNCTION public.yt_search_quota_get() TO service_role;
REVOKE EXECUTE ON FUNCTION public.yt_search_quota_increment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.yt_search_quota_get() FROM PUBLIC, anon, authenticated;
