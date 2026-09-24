-- 0347 — Demo persona okuma altyapısı ("hayali önizleme") (2026-09-24)
--
-- Karar (Efendim): kilitli yüzeylerin mühür arkasında, gerçek kataloğa dayanan
-- HAYALİ bir dinleyicinin verisi görünür (docs/plans/yeni-kullanici-deneyimi-quick-start.md §12).
--
-- Mimari: demo persona GERÇEK bir hesaptır; paketlerini (stats/period/pattern/
-- taste/journey/mood/recap) mevcut boru hattı üretir → sayılar tutarlıdır. Sayfalar
-- kilitliyken veriyi ZATEN kullandıkları okuyucularla, yalnız kullanıcı kimliği
-- yerine demo kimliğiyle okur. Bunun için gereken TEK şey: giriş yapmış kullanıcının
-- demo persona'nın satırlarını OKUYABİLMESİ.
--
--   • `demo_personalar`         persona → kullanıcı kaydı (RLS açık, politika YOK:
--                               yalnız aşağıdaki SECURITY DEFINER fonksiyonlar okur)
--   • `demo_mi(uuid)`           bu kullanıcı bir demo persona mı?
--   • `demo_kullanici_id(kod)`  persona kodunun kullanıcı kimliği
--   • paket/etkinlik tablolarına yalnız-SELECT "demo" politikası (yazma YOK)
--   • salt-okunur RPC'lerin `forbidden` koruması demo kullanıcıyı da kabul eder
--
-- ⚠ GÜVENLİK: demo verisi HERKESE açık okunur — bu yüzden içine GERÇEK bir kişinin
--   verisi ASLA konmaz (yalnız sentetik). Yazma/silme yolları AÇILMADI; demo satırını
--   yalnız service_role değiştirir. `is_demo` hesabı sosyal profile sahip olmaz →
--   keşif/eşleşme/aramada görünmez.
-- ⚠ Yalnız OKUMA RPC'leri açıldı (aşağıdaki liste). build_*/compute_*/refresh_*/
--   save_*/persist_* gibi YAZAN fonksiyonlara dokunulmadı.
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

-- ─────────────────────────── 1. Persona kaydı ───────────────────────────

CREATE TABLE IF NOT EXISTS public.demo_personalar (
  kod         text        PRIMARY KEY,
  user_id     uuid        NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  aciklama    text,
  olusturuldu timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT demo_personalar_kod_bicimi CHECK (kod ~ '^[a-z0-9][a-z0-9_-]{1,31}$')
);

ALTER TABLE public.demo_personalar ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.demo_personalar FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.demo_mi(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT p_user IS NOT NULL AND EXISTS (SELECT 1 FROM public.demo_personalar d WHERE d.user_id = p_user);
$$;

CREATE OR REPLACE FUNCTION public.demo_kullanici_id(p_kod text DEFAULT 'varsayilan')
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT d.user_id FROM public.demo_personalar d WHERE d.kod = p_kod;
$$;

REVOKE ALL ON FUNCTION public.demo_mi(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.demo_kullanici_id(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.demo_mi(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.demo_kullanici_id(text) TO authenticated, service_role;

-- ─────────────────────────── 2. Yalnız-SELECT demo politikaları ───────────────────────────

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user_stats_pkg', 'user_period_pkg', 'user_pattern_pkg', 'user_taste_pkg',
    'journey_year_pkg', 'mood_pkg', 'year_pkg', 'recaps',
    'user_top_strips', 'user_taste_profile', 'user_genre_vectors',
    'play_events', 'journey_arc', 'journey_year_milestones', 'user_export_signals',
    'liked_songs_events', 'playlist_track_events', 'car_sessions'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_demo_oku', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.demo_mi(user_id))',
      t || '_demo_oku', t
    );
  END LOOP;
END $$;

-- ─────────────────────────── 3. Salt-okunur RPC'ler demo kullanıcıyı kabul eder ───────────────────────────
-- Koruma metni bu fonksiyonlarda birebir aynı:
--   p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role'
-- Demo kullanıcı için ek koşul: NOT public.demo_mi(p_user_id). Koruma bulunamazsa
-- (metin değişmişse) İŞLEM DURUR — sessizce atlamak yerine yüksek sesle düşer.

DO $$
DECLARE
  r      record;
  v_def  text;
  v_yeni text;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.proname = ANY (ARRAY[
        'history_top_artists', 'history_top_albums', 'history_top_tracks',
        'list_recaps', 'get_recap_by_label',
        'liked_songs_page', 'saved_library_page',
        'playlist_growth_series', 'playlist_track_added_dates',
        'mood_playlist', 'mood_profile',
        'journey_car_top_tracks', 'car_listening_summary',
        'search_my_tracks', 'shuffle_identity'
      ])
  LOOP
    v_def := pg_get_functiondef(r.oid);
    v_yeni := regexp_replace(
      v_def,
      'p_user_id\s+is\s+distinct\s+from\s+auth\.uid\(\)\s+and\s+auth\.role\(\)',
      'p_user_id IS DISTINCT FROM auth.uid() AND NOT public.demo_mi(p_user_id) AND auth.role()',
      'i'
    );
    IF v_yeni = v_def THEN
      RAISE EXCEPTION 'demo koruma metni bulunamadi: %', r.proname;
    END IF;
    EXECUTE v_yeni;
  END LOOP;
END $$;
