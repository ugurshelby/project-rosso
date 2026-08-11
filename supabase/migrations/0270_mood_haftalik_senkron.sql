-- 0270 — Mood haftalık senkron seçeneği
--
-- Efendim'in kararı (2026-08-11):
--   "kullanıcı isterse onları playlist olarak spotifya ekler, isterse
--    senkron et seçeneğini de açarak haftalık olarak playlistin
--    güncellenmesini seçebilir, istemezse tek seferlik ekler."
--
-- ⚠ "Otomatik playlist" (auto_playlist_generator.py) sisteminde bilinçli bir
--   kural var: "her ay her platform YENİ liste alır, mevcut listeye ASLA
--   senkronize edilmez" (apple-critical, o özelliğin kendi bağlamında).
--   Mood senkronu BAŞKA bir özellik ve kullanıcı AÇIKÇA istiyor — kural
--   çakışmıyor, farklı akışlar.
--
-- ── Kolon: senkron tercihi ──────────────────────────────────────────────
ALTER TABLE public.mood_workspace
  ADD COLUMN IF NOT EXISTS weekly_sync_enabled boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.mood_workspace.weekly_sync_enabled IS
  'true ise mood_pkg_runner haftada bir bu mood''un Spotify playlist''ini '
  '(exported_playlist_id) günceller. false = tek seferlik ekleme, kullanıcı '
  'kendi yönetir. Yalnız exported_playlist_id DOLUYSA anlamlı (senkron '
  'edilecek bir playlist yoksa toggle etkisiz).';

-- ── RPC: senkron tercihini aç/kapat ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_mood_weekly_sync(
  p_mood_key text,
  p_enabled boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.mood_workspace (user_id, mood_key, weekly_sync_enabled, updated_at)
  VALUES ((SELECT auth.uid()), p_mood_key, p_enabled, now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET weekly_sync_enabled = excluded.weekly_sync_enabled,
        updated_at = now();
END;
$$;

COMMENT ON FUNCTION public.set_mood_weekly_sync(text, boolean) IS
  'Mood playlist''inin haftalık Spotify senkronunu açar/kapatır. '
  'SECURITY INVOKER: RLS auth.uid() = user_id politikası zaten koruyor.';

-- ── get_mood_workspace: weekly_sync_enabled de dönsün ────────────────────
-- ⚠ Fonksiyon imzası DEĞİŞTİ (çıktı sütunu eklendi) — Postgres bunu
--   CREATE OR REPLACE ile kabul etmez (dönüş tipi değişikliği), önce DROP.
DROP FUNCTION IF EXISTS public.get_mood_workspace(text);

CREATE OR REPLACE FUNCTION public.get_mood_workspace(p_mood_key text)
RETURNS TABLE (
  hidden_track_ids uuid[],
  exported_at timestamptz,
  exported_playlist_id text,
  weekly_sync_enabled boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    coalesce(w.hidden_track_ids, '{}'::uuid[]),
    w.exported_at,
    w.exported_playlist_id,
    coalesce(w.weekly_sync_enabled, false)
  FROM (SELECT 1) dummy
  LEFT JOIN public.mood_workspace w
    ON w.user_id = (SELECT auth.uid()) AND w.mood_key = p_mood_key;
$$;

COMMENT ON FUNCTION public.get_mood_workspace(text) IS
  'Mood çalışma alanı — kayıt yoksa boş dizi + NULL + false döner. '
  '0270: weekly_sync_enabled eklendi.';

-- ── Worker aday sorgusu: senkron açık + Spotify''a aktarılmış olanlar ────
-- SECURITY DEFINER — service_role tüm kullanıcıların senkron listesini
-- okuyabilmeli (worker cron, kullanıcı bağlamında çalışmıyor).
CREATE OR REPLACE FUNCTION public.get_mood_weekly_sync_candidates()
RETURNS TABLE (
  user_id uuid,
  mood_key text,
  exported_playlist_id text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT w.user_id, w.mood_key, w.exported_playlist_id
  FROM public.mood_workspace w
  WHERE w.weekly_sync_enabled = true
    AND w.exported_playlist_id IS NOT NULL;
$$;

COMMENT ON FUNCTION public.get_mood_weekly_sync_candidates() IS
  '0270 — worker cron adayları: senkron açık VE daha önce Spotify''a '
  'aktarılmış (exported_playlist_id dolu) mood''lar. SECURITY DEFINER: '
  'service_role tüm kullanıcıları görmeli.';

REVOKE EXECUTE ON FUNCTION public.get_mood_weekly_sync_candidates() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_mood_weekly_sync_candidates() TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_kolon_var boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='mood_workspace'
      AND column_name='weekly_sync_enabled'
  ) INTO v_kolon_var;

  IF NOT v_kolon_var THEN
    RAISE EXCEPTION '0270 EKSIK: weekly_sync_enabled kolonu olusmadi';
  END IF;

  -- get_mood_weekly_sync_candidates() service_role dışına AÇIK OLMAMALI.
  IF EXISTS (
    SELECT 1 FROM information_schema.role_routine_grants
    WHERE routine_schema='public' AND routine_name='get_mood_weekly_sync_candidates'
      AND grantee IN ('anon','authenticated')
  ) THEN
    RAISE EXCEPTION '0270 GUVENLIK: get_mood_weekly_sync_candidates anon/authenticated a acik kalmis';
  END IF;

  -- get_mood_workspace hâlâ doğru sözleşmeyi mi döndürüyor? (regresyon)
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  LIMIT 1;

  IF v_test_user IS NOT NULL THEN
    -- SECURITY INVOKER + auth.uid() olduğu için service_role context'inde
    -- auth.uid() NULL döner, satır bulunmaz ama fonksiyon HATA VERMEMELİ.
    PERFORM * FROM public.get_mood_workspace('gece3');
  END IF;

  RAISE NOTICE '0270 nobetci gecti: weekly_sync_enabled kolonu var, '
    'get_mood_weekly_sync_candidates yalniz service_role''e acik';
END;
$$;
