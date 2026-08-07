-- 0254 — History RPC'lerine SAYFALAMA (p_offset)
--
-- 🔴 NEDEN (2026-08-07 muhendislik denetimi, bulgu M1):
--    Mobilde sayfalama HIC YOKTU: `useInfiniteQuery` 0 kullanim,
--    `.range()` 0 kullanim, `p_limit: 100` SABIT.
--
--    Efendim'in 8.341 sarkisi var. History acilisinda tek seferde 100 satir
--    cekiliyor; web'de sunucu bileseni bunu absorbe ediyor ama mobilde
--    CIHAZ oduyor — ilk acilis yavasliyor, bellek sisiyor.
--
-- ⚠ GERIYE DONUK UYUMLU: `p_offset` en SONA ve DEFAULT 0 ile eklendi.
--    Mevcut cagrilar (web + mobil, `p_offset` gecmeyenler) aynen calisir —
--    varsayilan devreye girer. Basa eklemek ya da varsayilansiz eklemek her
--    cagriyi kirardi.
--
-- ⚠ ONEMLI — LIMIT/OFFSET ic sorguda (agg CTE'sinde) uygulanir, disarida
--    degil. Disarida uygulasaydik once TUM gruplama yapilip sonra kirpma
--    olurdu; ic sorguda sinirlamak veritabanina "yalnizca bu araligi
--    hesapla" der. Buyuk kutuphanede fark buyuk.
--
-- ⚠ SIRALAMA KARARLILIGI: OFFSET yalniz siralama KARARLI ise dogru calisir.
--    Esit `play_count`/`total_ms` degerlerinde PostgreSQL sirayi garanti
--    etmez → ayni satir iki sayfada birden cikabilir ya da hic cikmayabilir.
--    Bu yuzden her siralamaya SON CARE olarak birincil anahtar eklendi.

-- ⚠ DROP ZORUNLU — `CREATE OR REPLACE` YETMEZ:
--    PostgreSQL'de parametre listesi fonksiyonun KIMLIGININ parcasidir.
--    5 parametreli bir fonksiyonu 6 parametreliyle "replace" edemezsiniz;
--    veritabani bunu YENI BIR ASIRI YUKLEME (overload) olarak yaratir ve
--    eski surum de yasamaya devam eder. Sonuc: PostgREST hangi surumu
--    cagiracagini bilemez (`PGRST203` belirsizlik hatasi).
--
--    ⚠ Bu, ilk denememde NOBETCININ YAKALADIGI hataydi: migration
--    "basarili" gorunup eski imza duruyordu. Nobetci olmasaydi mobil
--    `p_offset` gecmeye baslar, PostgREST belirsizlikten patlardi.
DROP FUNCTION IF EXISTS public.history_top_tracks(uuid, timestamptz, timestamptz, integer, text);
DROP FUNCTION IF EXISTS public.history_top_artists(uuid, timestamptz, timestamptz, integer, text);
DROP FUNCTION IF EXISTS public.history_top_albums(uuid, timestamptz, timestamptz, integer, text);

-- ── history_top_tracks ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.history_top_tracks(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time',
  p_offset  integer     DEFAULT 0
)
RETURNS TABLE(
  track_id uuid, title text, artist_name text, album text,
  image_url text, play_count bigint, total_ms bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      pe.track_id               AS tid,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY pe.track_id
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      pe.track_id  -- kararlilik: esitlikte sabit sira, sayfalar cakismaz
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT
    a.tid, t.title, t.artists[1], t.album, t.image_url, a.pc, a.tms
  FROM agg a
  JOIN tracks t ON t.id = a.tid
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.tid;
END;
$$;

-- ── history_top_artists ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.history_top_artists(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time',
  p_offset  integer     DEFAULT 0
)
RETURNS TABLE(
  artist_name text, image_url text, play_count bigint, total_ms bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      t.artists[1]              AS an,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.artists[1] IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY t.artists[1]
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      t.artists[1]
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT a.an, ar.image_url, a.pc, a.tms
  FROM agg a
  LEFT JOIN artists ar ON ar.name = a.an
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.an;
END;
$$;

-- ── history_top_albums ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.history_top_albums(
  p_user_id uuid,
  p_from    timestamptz DEFAULT NULL,
  p_to      timestamptz DEFAULT NULL,
  p_limit   integer     DEFAULT 50,
  p_sort    text        DEFAULT 'time',
  p_offset  integer     DEFAULT 0
)
RETURNS TABLE(
  album text, artist_name text, image_url text, play_count bigint, total_ms bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  WITH agg AS (
    SELECT
      t.album                   AS al,
      MIN(t.artists[1])         AS an,
      MIN(t.image_url)          AS img,
      COUNT(*)::bigint          AS pc,
      SUM(pe.ms_played)::bigint AS tms
    FROM play_events pe
    JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id        = p_user_id
      AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true
      AND pe.ms_played      >= 5000
      AND t.album IS NOT NULL
      AND (p_to   IS NULL OR pe.played_at <= p_to)
      AND (p_from IS NULL OR pe.played_at >= p_from)
    GROUP BY t.album
    ORDER BY
      CASE WHEN p_sort = 'count'  THEN COUNT(*) END DESC NULLS LAST,
      CASE WHEN p_sort <> 'count' THEN SUM(pe.ms_played) END DESC NULLS LAST,
      t.album
    LIMIT  GREATEST(p_limit, 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT a.al, a.an, a.img, a.pc, a.tms
  FROM agg a
  ORDER BY
    CASE WHEN p_sort = 'count'  THEN a.pc END DESC NULLS LAST,
    CASE WHEN p_sort <> 'count' THEN a.tms END DESC NULLS LAST,
    a.al;
END;
$$;

-- ── Nobetci ────────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_eksik TEXT[] := '{}';
  r RECORD;
BEGIN
  -- 1) Uc fonksiyonda da p_offset VAR MI?
  --    ⚠ `pg_get_function_identity_arguments` kullaniliyor, `prosrc` DEGIL:
  --    imzadaki parametreler govdede gorunmez (0250 dersi).
  FOR r IN
    SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.proname IN ('history_top_tracks','history_top_artists','history_top_albums')
  LOOP
    IF r.args NOT LIKE '%p_offset%' THEN
      v_eksik := v_eksik || r.proname;
    END IF;
  END LOOP;

  IF array_length(v_eksik, 1) > 0 THEN
    RAISE EXCEPTION '0254: p_offset eksik: %', array_to_string(v_eksik, ', ');
  END IF;

  -- 1b) ASIRI YUKLEME kalmadi mi? Her ad TEK surum olmali.
  --     (Eski 5 parametreli surum silinmezse PostgREST PGRST203 verir.)
  FOR r IN
    SELECT p.proname, count(*) AS n
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.proname IN ('history_top_tracks','history_top_artists','history_top_albums')
    GROUP BY p.proname
    HAVING count(*) > 1
  LOOP
    RAISE EXCEPTION '0254: % icin % surum var — asiri yukleme, PostgREST kirilir',
      r.proname, r.n;
  END LOOP;

  -- 2) Geriye donuk uyum: p_offset'siz cagri hala calisiyor mu?
  --    (DROP sonrasi yeniden yaratildi; varsayilan 0 devreye girmeli.)
  PERFORM public.history_top_tracks(
    (SELECT user_id FROM public.social_profiles LIMIT 1),
    NULL, NULL, 5, 'count'
  );

  RAISE NOTICE '0254 OK — 3 RPC sayfalanabilir, eski cagrilar korunuyor';
END $$;
