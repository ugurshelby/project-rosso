-- 0348 — Demo persona veri üretimi (2026-09-24)
--
-- `demo_dinleme_uret`  : demo persona için SENTETİK ama gerçekçi dinleme geçmişi.
-- `demo_paketleri_uret`: o geçmişten mevcut boru hattıyla tüm paketleri kurar.
--
-- Neden SQL fonksiyonu: tekrar üretilebilir (aynı tohum = aynı persona), yalnız demo
-- kullanıcıda çalışır, dağıtım/ortam farkı yok. Bir kez çalıştırılır; sonra demo
-- verisi kalıcıdır (günlük cron paketleri tazeler).
--
-- PERSONA — "daha çok dinleyen biri": ~30 bin dinleme / 540 gün (~55 gün başına,
-- ~3 saat). Baş: katalogda GERÇEKTEN var olan, kapağı olan popüler sanatçıların
-- şarkıları (Tame Impala en üstte); kuyruk: katalogdan rastgele ~900 tür-etiketli
-- şarkı (uzun kuyruk — "benzersiz şarkı" sayısı gerçekçi olsun). Baş payı ~%55.
-- Kapağı olmayan şarkı baş listede YOKTUR (önizlemede boş kapak görünmesin).
--
-- ⚠ Yalnız `demo_mi()` kullanıcılar için çalışır; gerçek kullanıcıda EXCEPTION.
-- ⚠ Sentetik veri: gerçek bir kişinin dinleme geçmişi DEĞİL, hiçbir yerde öyle sunulmaz.
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).
--
-- ÇALIŞTIRMA (2026-09-24, sırayla):
--   node scripts/demo-persona-olustur.mjs                     -- hesabı oluşturur
--   select public.demo_dinleme_uret(public.demo_kullanici_id());  -- 29.906 dinleme
--   demo_paketleri_uret'in YERİNE adımlar tek tek çalıştırıldı: aynı çağrıda
--   hepsi 2 dk statement_timeout'a yaklaştı (12 mood + journey + …). Tek çağrı
--   gerekirse adımları ayrı ayrı yürüt (compute_user_track_weights →
--   refresh_listening_summary_cache → build_user_stats/pattern/period/taste_pkg →
--   materialize_user_top_strips → build_journey_year_pkg → refresh_user_taste →
--   compute_user_music_metrics → build_mood_pkg ×12 → build_year_pkg). Recap'ler
--   günlük `recap` cron'u tarafından kendiliğinden üretilir.
-- SONUÇ: 29.906 dinleme · 966 benzersiz şarkı · 100.874 dk · 540 gün; 1. şarkı
--   "Let It Happen" (Tame Impala), 1. sanatçı Tame Impala.

CREATE OR REPLACE FUNCTION public.demo_dinleme_uret(
  p_user  uuid,
  p_olay  integer DEFAULT 30000,
  p_gun   integer DEFAULT 540
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sanatci  text[]    := ARRAY['Tame Impala', 'Arctic Monkeys', 'Radiohead', 'The Weeknd', 'Billie Eilish',
                                'Daft Punk', 'Dua Lipa', 'Kendrick Lamar', 'Mabel Matiz', 'Duman'];
  v_agirlik  numeric[] := ARRAY[3.0, 2.2, 1.6, 1.5, 1.2, 1.0, 0.9, 0.8, 0.7, 0.6];
  v_toplam_w numeric;
  v_eklenen  integer;
  v_baslik   integer;
BEGIN
  IF NOT public.demo_mi(p_user) THEN
    RAISE EXCEPTION 'demo_dinleme_uret yalniz demo persona icin calisir';
  END IF;
  IF p_olay < 1000 OR p_olay > 100000 OR p_gun < 30 OR p_gun > 1500 THEN
    RAISE EXCEPTION 'gecersiz parametre (olay 1000-100000, gun 30-1500)';
  END IF;

  PERFORM setseed(0.42);
  DELETE FROM public.play_events WHERE user_id = p_user;

  -- ── Şarkı havuzu: baş (kapaklı popüler sanatçılar) + uzun kuyruk ──────────────
  DROP TABLE IF EXISTS _demo_havuz;
  CREATE TEMP TABLE _demo_havuz ON COMMIT DROP AS
  WITH bas AS (
    SELECT DISTINCT ON (t.id)
           t.id, t.duration_ms, a.ord
    FROM unnest(v_sanatci) WITH ORDINALITY AS a(ad, ord)
    JOIN public.tracks t ON a.ad = ANY (t.artists)
    WHERE t.image_url IS NOT NULL AND t.spotify_id IS NOT NULL
    ORDER BY t.id, a.ord
  ),
  bas_agirlikli AS (
    SELECT id, duration_ms,
           v_agirlik[ord] / power(row_number() OVER (PARTITION BY ord ORDER BY id), 0.55) AS w
    FROM bas
  ),
  kuyruk AS (
    SELECT t.id, t.duration_ms, row_number() OVER (ORDER BY random()) AS k
    FROM public.tracks t
    WHERE t.genres IS NOT NULL AND array_length(t.genres, 1) > 0
      AND t.spotify_id IS NOT NULL
      AND t.id NOT IN (SELECT id FROM bas)
    ORDER BY random()
    LIMIT 900
  )
  SELECT id, duration_ms, w FROM bas_agirlikli
  UNION ALL
  SELECT id, duration_ms, 0.5 / power(k, 0.45) FROM kuyruk;

  SELECT count(*) INTO v_baslik FROM _demo_havuz WHERE w >= 0.06;

  DROP TABLE IF EXISTS _demo_kum;
  CREATE TEMP TABLE _demo_kum ON COMMIT DROP AS
  SELECT id, duration_ms, sum(w) OVER (ORDER BY id) AS cum FROM _demo_havuz;
  CREATE INDEX ON _demo_kum (cum);
  SELECT max(cum) INTO v_toplam_w FROM _demo_kum;

  -- ── Saat dağılımı (akşam ağırlıklı, gece az) ──────────────────────────────────
  DROP TABLE IF EXISTS _demo_saat;
  CREATE TEMP TABLE _demo_saat ON COMMIT DROP AS
  SELECT h, sum(w) OVER (ORDER BY h) AS cum
  FROM unnest(ARRAY[1.0, 0.5, 0.3, 0.2, 0.2, 0.3, 0.8, 2.0, 3.0, 3.0, 3.2, 3.0,
                    3.2, 3.0, 3.2, 3.5, 4.0, 4.5, 4.5, 4.0, 4.0, 3.8, 3.0, 2.0])
       WITH ORDINALITY AS s(w, h);
  -- `h` 1..24 → saat = h-1

  -- ── Olayları üret ─────────────────────────────────────────────────────────────
  INSERT INTO public.play_events
    (played_at, user_id, track_id, platform, source, ms_played, conn_country,
     reason_start, reason_end, shuffle, skipped, offline, incognito_mode)
  SELECT
    o.played_at, p_user, o.track_id, 'spotify', 'spotify_export',
    o.ms::integer, 'TR',
    CASE WHEN o.atlandi THEN 'clickrow' ELSE 'trackdone' END,
    CASE WHEN o.atlandi THEN 'fwdbtn' ELSE 'trackdone' END,
    o.karisik, o.atlandi, false, false
  FROM (
    SELECT
      date_trunc('day', now())
        - make_interval(days => floor(power(r.r_gun, 1.15) * p_gun)::integer)
        + make_interval(hours => (SELECT s.h - 1 FROM _demo_saat s
                                   WHERE s.cum >= r.r_saat * (SELECT max(cum) FROM _demo_saat)
                                   ORDER BY s.cum LIMIT 1)::integer)
        + make_interval(secs => floor(r.r_sn * 3600)) AS played_at,
      (SELECT k.id FROM _demo_kum k WHERE k.cum >= r.r_sarki * v_toplam_w ORDER BY k.cum LIMIT 1) AS track_id,
      r.atlandi, r.karisik,
      COALESCE((SELECT k.duration_ms FROM _demo_kum k WHERE k.cum >= r.r_sarki * v_toplam_w ORDER BY k.cum LIMIT 1), 210000)
        * CASE WHEN r.atlandi THEN 0.05 + r.r_sure * 0.5 ELSE 0.93 + r.r_sure * 0.07 END AS ms
    FROM (
      SELECT g,
             random() AS r_gun, random() AS r_saat, random() AS r_sn,
             random() AS r_sarki, random() AS r_sure,
             random() < 0.12 AS atlandi, random() < 0.35 AS karisik
      FROM generate_series(1, p_olay) AS g
    ) r
  ) o
  WHERE o.track_id IS NOT NULL AND o.played_at < now()
  ON CONFLICT (user_id, played_at, track_id) DO NOTHING;

  GET DIAGNOSTICS v_eklenen = ROW_COUNT;

  RETURN jsonb_build_object(
    'eklenen', v_eklenen,
    'havuz', (SELECT count(*) FROM _demo_havuz),
    'bas_sarki', v_baslik
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.demo_paketleri_uret(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'net'
AS $function$
DECLARE
  v_mood text;
  v_yil  integer;
  v_hata text[] := ARRAY[]::text[];
BEGIN
  IF NOT public.demo_mi(p_user) THEN
    RAISE EXCEPTION 'demo_paketleri_uret yalniz demo persona icin calisir';
  END IF;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);

  -- Günlük paket zinciriyle AYNI sıra (refresh_active_users_batch).
  BEGIN PERFORM public.compute_user_track_weights(p_user);     EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('track_weights: ' || SQLERRM); END;
  BEGIN PERFORM public.refresh_listening_summary_cache(p_user); EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('summary_cache: ' || SQLERRM); END;
  BEGIN PERFORM public.build_user_stats_pkg(p_user);            EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('stats: ' || SQLERRM); END;
  BEGIN PERFORM public.build_user_pattern_pkg(p_user);          EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('pattern: ' || SQLERRM); END;
  BEGIN PERFORM public.build_user_period_pkg(p_user);           EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('period: ' || SQLERRM); END;
  BEGIN PERFORM public.build_user_taste_pkg(p_user);            EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('taste_pkg: ' || SQLERRM); END;
  BEGIN PERFORM public.materialize_user_top_strips(p_user, 20); EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('top_strips: ' || SQLERRM); END;
  BEGIN PERFORM public.build_journey_year_pkg(p_user);          EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('journey: ' || SQLERRM); END;
  BEGIN PERFORM public.refresh_user_taste(p_user);              EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('user_taste: ' || SQLERRM); END;
  BEGIN PERFORM public.compute_user_music_metrics(p_user);      EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('metrics: ' || SQLERRM); END;

  FOREACH v_mood IN ARRAY ARRAY['quiet_side', 'full_throttle', 'locked_in', 'no_limit', 'closer', 'miles_away',
                                'gece_217', 'your_day', 'first_light', 'daylight', 'dusk', 'nocturne'] LOOP
    BEGIN PERFORM public.build_mood_pkg(p_user, v_mood);
    EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('mood ' || v_mood || ': ' || SQLERRM); END;
  END LOOP;

  FOR v_yil IN SELECT unnest(public.completed_years_for_user(p_user)) LOOP
    BEGIN PERFORM public.build_year_pkg(p_user, v_yil);
    EXCEPTION WHEN OTHERS THEN v_hata := v_hata || ('year ' || v_yil || ': ' || SQLERRM); END;
  END LOOP;

  RETURN jsonb_build_object('hatalar', to_jsonb(v_hata));
END;
$function$;

REVOKE ALL ON FUNCTION public.demo_dinleme_uret(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.demo_paketleri_uret(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.demo_dinleme_uret(uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.demo_paketleri_uret(uuid) TO service_role;
