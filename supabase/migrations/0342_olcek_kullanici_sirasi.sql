-- 0342 — 1000 aktif kullanıcı ölçeği: kesintisiz kullanıcı sırası (2026-09-23)
--
-- SORUN (ölçüldü, canlı):
--   • sync-spotify: kullanıcı başına 6,4–19,2 sn; tek çağrıda TÜM kullanıcılar.
--   • refresh_all_active_users_data (pg_cron job 6): 1-2 kullanıcıda 19,9 sn,
--     hepsi TEK işlemde → 1000 kullanıcıda ~3 saat, tek transaction.
--   • mood-pkg / recap / playlist-refresh: tek çağrıda tüm kullanıcılar, sıra
--     sabit (user_id'ye göre) → süre dolunca kesilen hep AYNI kullanıcılar.
--
-- ÇÖZÜM: "kayan sıra". Her iş için kullanıcı başına bir satır: en son ne zaman
-- tamamlandı, şu an kimde kilitli. Cron sık tetiklenir (5–30 dk); her çağrı
-- vadesi gelmiş kullanıcıları EN ESKİDEN başlayarak alır, bütçesi dolunca
-- durur. Yetişemeyen kullanıcı bir sonraki çağrıda başa geçer — kesilme
-- birikmez, kimse sürekli atlanmaz. Hata alan kullanıcı üstel geri çekilmeyle
-- (5 dk → 6 sa) kilitlenir; bozuk bir kullanıcı sırayı tıkamaz.
--
-- Uygulama: `db-migration-uygula.mjs` ağda takıldı (doğrudan Postgres
-- bağlantısı, 0341'deki gibi); dosyanın AYNI içeriği Supabase MCP ile
-- uygulandı (disk = canlı).
--
-- Bu dosya YALNIZ EKLEMELİDİR (yeni tablo/fonksiyon + mevcut fonksiyonların
-- geriye uyumlu genişletmesi). Cron TAKVİMİ 0343'te — o dosya yeni kod canlıya
-- çıktıktan SONRA uygulanır (eski kod sık tetiklenirse gereksiz iş yapar).

-- ─────────────────────────── 1. Sıra tablosu ───────────────────────────

CREATE TABLE IF NOT EXISTS public.cron_kullanici_sirasi (
  is_adi          text        NOT NULL,
  user_id         uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  son_tamamlanma  timestamptz,
  kilit_bitis     timestamptz,
  son_hata        text,
  ardisik_hata    integer     NOT NULL DEFAULT 0,
  guncellendi     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (is_adi, user_id)
);

CREATE INDEX IF NOT EXISTS cron_kullanici_sirasi_vade_idx
  ON public.cron_kullanici_sirasi (is_adi, son_tamamlanma NULLS FIRST);

ALTER TABLE public.cron_kullanici_sirasi ENABLE ROW LEVEL SECURITY;
-- Politika YOK: yalnız service_role (RLS'i atlar) ve SECURITY DEFINER
-- fonksiyonlar erişir. Kullanıcıya açık bir yüzeyi yok.
REVOKE ALL ON public.cron_kullanici_sirasi FROM anon, authenticated;

-- ─────────────────────────── 2. Uygunluk ───────────────────────────
-- Her işin kullanıcı kümesi, eski cron'ların BUGÜNKÜ davranışının aynısı:
--   spotify_sync     → sync-spotify route: aktif bağlantı + refresh_token +
--                      test değil + allowlist approved/active
--   playlist_refresh → playlist-refresh: aktif bağlantı
--   mood_pkg         → recap_real_user_ids: dinlemesi olan, is_test olmayan
--   recap            → recap_user_ids: dinlemesi olan (test dahil)
--   gunluk_paket     → refresh_all_active_users_data: dinlemesi VEYA aktif
--                      bağlantısı olan (test dahil — sosyal eşleşme demoları)
--
-- ⚠ "dinlemesi olan" artık `SELECT DISTINCT user_id FROM play_events` DEĞİL:
-- o sorgu tüm tabloyu tarar (bugün 135 bin satır, 1000 kullanıcıda ~100 M).
-- auth.users üzerinden EXISTS, (user_id, played_at) indeksiyle kullanıcı
-- başına tek indeks sondası yapar.

CREATE OR REPLACE FUNCTION public.cron_uygun_kullanicilar(p_is text)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT pc.user_id
  FROM public.platform_connections pc
  JOIN auth.users u ON u.id = pc.user_id
  WHERE p_is = 'spotify_sync'
    AND pc.platform = 'spotify'
    AND pc.is_active IS NOT FALSE
    AND pc.refresh_token IS NOT NULL
    AND COALESCE((u.raw_user_meta_data->>'is_test')::boolean, false) = false
    AND lower(COALESCE(u.email, '')) NOT LIKE '%@rosso-test.local'
    AND EXISTS (
      SELECT 1 FROM public.spotify_allowlist_requests a
      WHERE a.user_id = pc.user_id AND a.status IN ('approved', 'active')
    )
  UNION ALL
  SELECT pc.user_id
  FROM public.platform_connections pc
  WHERE p_is = 'playlist_refresh'
    AND pc.platform = 'spotify'
    AND pc.is_active = true
  UNION ALL
  SELECT u.id
  FROM auth.users u
  WHERE p_is = 'mood_pkg'
    AND COALESCE((u.raw_user_meta_data->>'is_test')::boolean, false) = false
    AND EXISTS (SELECT 1 FROM public.play_events pe WHERE pe.user_id = u.id)
  UNION ALL
  SELECT u.id
  FROM auth.users u
  WHERE p_is = 'recap'
    AND EXISTS (SELECT 1 FROM public.play_events pe WHERE pe.user_id = u.id)
  UNION ALL
  SELECT u.id
  FROM auth.users u
  WHERE p_is = 'gunluk_paket'
    AND (
      EXISTS (SELECT 1 FROM public.play_events pe WHERE pe.user_id = u.id)
      OR EXISTS (
        SELECT 1 FROM public.platform_connections pc
        WHERE pc.user_id = u.id AND pc.is_active = true
      )
    );
$$;

-- ─────────────────────────── 3. Sıradan kullanıcı al ───────────────────────────
-- Vadesi gelmiş (son_tamamlanma < now() - aralık) ve kilitsiz kullanıcıları
-- EN ESKİ tamamlanandan başlayarak kilitler ve döner. FOR UPDATE SKIP LOCKED:
-- aynı anda çalışan iki çağrı aynı kullanıcıyı ASLA almaz.
--
-- p_tur_baslangici: "zorla" modunda (aralık 0) bu turda tamamlanmış kullanıcı
-- tekrar alınmasın diye. Normal modda now()-aralık zaten ondan küçüktür.

CREATE OR REPLACE FUNCTION public.cron_sira_al(
  p_is              text,
  p_aralik          interval,
  p_limit           integer     DEFAULT 1,
  p_kilit           interval    DEFAULT interval '10 minutes',
  p_tur_baslangici  timestamptz DEFAULT now()
)
RETURNS SETOF uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uygun uuid[];
BEGIN
  v_uygun := ARRAY(SELECT public.cron_uygun_kullanicilar(p_is));

  INSERT INTO public.cron_kullanici_sirasi (is_adi, user_id)
  SELECT p_is, k FROM unnest(v_uygun) AS k
  ON CONFLICT DO NOTHING;

  RETURN QUERY
  WITH secilen AS (
    SELECT s.user_id
    FROM public.cron_kullanici_sirasi s
    WHERE s.is_adi = p_is
      AND s.user_id = ANY (v_uygun)
      AND (s.son_tamamlanma IS NULL
           OR s.son_tamamlanma < LEAST(now() - p_aralik, p_tur_baslangici))
      AND (s.kilit_bitis IS NULL OR s.kilit_bitis < now())
    ORDER BY s.son_tamamlanma ASC NULLS FIRST, s.user_id
    LIMIT GREATEST(1, LEAST(p_limit, 100))
    FOR UPDATE OF s SKIP LOCKED
  )
  UPDATE public.cron_kullanici_sirasi s
     SET kilit_bitis = now() + p_kilit,
         guncellendi = now()
    FROM secilen
   WHERE s.is_adi = p_is AND s.user_id = secilen.user_id
  RETURNING s.user_id;
END;
$$;

-- ─────────────────────────── 4. Tamamla / bırak ───────────────────────────
-- Başarı: damga + kilit açılır. Hata: damga DEĞİŞMEZ (kullanıcı vadesinde
-- kalır) ama üstel geri çekilmeyle kilitlenir: 5, 10, 20 dk … en çok 6 sa.

CREATE OR REPLACE FUNCTION public.cron_sira_tamamla(
  p_is      text,
  p_user_id uuid,
  p_hata    text DEFAULT NULL
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE public.cron_kullanici_sirasi
     SET son_tamamlanma = CASE WHEN p_hata IS NULL THEN now() ELSE son_tamamlanma END,
         son_hata       = CASE WHEN p_hata IS NULL THEN NULL ELSE left(p_hata, 500) END,
         ardisik_hata   = CASE WHEN p_hata IS NULL THEN 0 ELSE ardisik_hata + 1 END,
         kilit_bitis    = CASE
                            WHEN p_hata IS NULL THEN NULL
                            ELSE now() + LEAST(
                              interval '6 hours',
                              interval '5 minutes' * power(2, LEAST(ardisik_hata, 10))
                            )
                          END,
         guncellendi    = now()
   WHERE is_adi = p_is AND user_id = p_user_id;
$$;

-- Alınıp işlenmeyen (bütçe doldu) kullanıcının kilidini hemen aç — bir
-- sonraki çağrı beklemeden alabilsin.
CREATE OR REPLACE FUNCTION public.cron_sira_birak(p_is text, p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE public.cron_kullanici_sirasi
     SET kilit_bitis = NULL, guncellendi = now()
   WHERE is_adi = p_is AND user_id = p_user_id;
$$;

-- Sağlık görünümü: her iş için kaç kullanıcı, kaçı gecikmede, kaçı hatalı.
-- "Hâlâ yetişiyor mu?" sorusunun tek sorguluk cevabı (admin paneli/denetim).
CREATE OR REPLACE FUNCTION public.cron_sira_durumu(p_is text, p_aralik interval)
RETURNS TABLE (
  toplam           bigint,
  vadesi_gecmis    bigint,
  hatali           bigint,
  en_eski_tamamlanma timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    count(*),
    count(*) FILTER (WHERE son_tamamlanma IS NULL OR son_tamamlanma < now() - p_aralik),
    count(*) FILTER (WHERE ardisik_hata > 0),
    min(son_tamamlanma)
  FROM public.cron_kullanici_sirasi
  WHERE is_adi = p_is;
$$;

REVOKE ALL ON FUNCTION public.cron_uygun_kullanicilar(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cron_sira_al(text, interval, integer, interval, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cron_sira_tamamla(text, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cron_sira_birak(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cron_sira_durumu(text, interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cron_uygun_kullanicilar(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_sira_al(text, interval, integer, interval, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_sira_tamamla(text, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_sira_birak(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_sira_durumu(text, interval) TO service_role;

-- ─────────────────────────── 5. Günlük paket: kayan sürüm ───────────────────────────
-- `refresh_all_active_users_data`'nın TEK kullanıcılık gövdesi aynen korunur;
-- fark: tüm kullanıcılar yerine sıradan bütçe dolana kadar alır. pg_cron bunu
-- sık çağırır (0343). Eski fonksiyon SİLİNMEDİ — elle tam tur gerekirse durur.

CREATE OR REPLACE FUNCTION public.refresh_active_users_batch(p_butce_sn integer DEFAULT 100)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'vault', 'net'
AS $$
DECLARE
  v_bas   timestamptz := clock_timestamp();
  v_uid   uuid;
  v_n     integer := 0;
  v_hata  integer := 0;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  END IF;

  LOOP
    EXIT WHEN clock_timestamp() - v_bas > make_interval(secs => p_butce_sn);

    SELECT k INTO v_uid
    FROM public.cron_sira_al('gunluk_paket', interval '20 hours', 1, interval '30 minutes') AS k
    LIMIT 1;
    EXIT WHEN v_uid IS NULL;

    BEGIN
      PERFORM public.refresh_listening_summary_cache(v_uid);
      PERFORM public.build_user_stats_pkg(v_uid);
      PERFORM public.build_user_pattern_pkg(v_uid);
      PERFORM public.build_user_period_pkg(v_uid);
      PERFORM public.build_user_taste_pkg(v_uid);
      PERFORM public.materialize_user_top_strips(v_uid, 20);
      PERFORM public.build_journey_year_pkg(v_uid);
      PERFORM public.refresh_user_taste(v_uid);
      PERFORM public.cron_sira_tamamla('gunluk_paket', v_uid, NULL);
      v_n := v_n + 1;
    EXCEPTION WHEN OTHERS THEN
      v_hata := v_hata + 1;
      PERFORM public.cron_sira_tamamla('gunluk_paket', v_uid, SQLERRM);
      RAISE WARNING '[refresh_active_users_batch] user % failed: %', v_uid, SQLERRM;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'users_processed', v_n,
    'errors', v_hata,
    'duration_ms', EXTRACT(MILLISECONDS FROM clock_timestamp() - v_bas)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_active_users_batch(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_active_users_batch(integer) TO service_role;

-- ─────────────────────────── 6. recap_real_user_ids: tam tarama yok ───────────────────────────
-- Sonuç kümesi AYNI; yalnız DISTINCT tam tarama yerine indeksli EXISTS.

CREATE OR REPLACE FUNCTION public.recap_real_user_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT u.id
  FROM auth.users u
  WHERE COALESCE((u.raw_user_meta_data->>'is_test')::boolean, false) = false
    AND EXISTS (SELECT 1 FROM public.play_events pe WHERE pe.user_id = u.id);
$$;

-- ─────────────────────────── 7. Spotify bütçesi: app başına ───────────────────────────
-- Spotify kotası client_id başınadır. BYOC'de her kullanıcının app'i ayrı
-- kota taşır; tek bir 'spotify:user' satırı 1000 kullanıcıyı günde 300
-- istekle sınırlardı. Kapsam 'spotify@<client_id>:<tür>' biçimindeyse ve
-- satır yoksa, taban kapsamın ('spotify:<tür>') bütçesiyle OTOMATİK açılır.
-- Paylaşılan app eski 'spotify:*' satırlarını kullanmaya devam eder.

CREATE OR REPLACE FUNCTION public.budget_check_and_consume(p_scope text, p_count integer DEFAULT 1)
RETURNS TABLE(allowed boolean, remaining integer, used integer, budget integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_row      public.api_budgets%rowtype;
  v_new_used integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  select * into v_row from public.api_budgets where scope = p_scope for update;

  if not found and p_scope ~ '^spotify@[0-9A-Za-z]{8,64}:[a-z_]+$' then
    insert into public.api_budgets (scope, used, budget, window_start, window_seconds, updated_at)
    select p_scope, 0, b.budget, now(), b.window_seconds, now()
      from public.api_budgets b
     where b.scope = regexp_replace(p_scope, '^spotify@[0-9A-Za-z]+:', 'spotify:')
    on conflict (scope) do nothing;
    select * into v_row from public.api_budgets where scope = p_scope for update;
  end if;

  if not found then
    return query select false, 0, 0, 0;
    return;
  end if;

  if now() >= v_row.window_start + make_interval(secs => v_row.window_seconds) then
    v_row.used := 0;
    v_row.window_start := now();
  end if;

  if p_count < 0 then
    v_new_used := greatest(v_row.used + p_count, 0);
    update public.api_budgets
       set used = v_new_used, window_start = v_row.window_start, updated_at = now()
     where scope = p_scope;
    return query
      select true,
             greatest(v_row.budget - v_new_used, 0),
             v_new_used,
             v_row.budget;
    return;
  end if;

  if v_row.used + p_count > v_row.budget then
    update public.api_budgets
       set window_start = v_row.window_start, used = v_row.used, updated_at = now()
     where scope = p_scope;
    return query select false, greatest(v_row.budget - v_row.used, 0), v_row.used, v_row.budget;
    return;
  end if;

  v_new_used := v_row.used + p_count;
  update public.api_budgets
     set used = v_new_used, window_start = v_row.window_start, updated_at = now()
   where scope = p_scope;

  return query
    select true,
           greatest(v_row.budget - v_new_used, 0),
           v_new_used,
           v_row.budget;
end;
$function$;

-- ─────────────────────────── 8. ZIP: yükleme durumu + boyut ───────────────────────────
-- 'uploading': iş kaydı açıldı ama dosya henüz Storage'a inmedi. Eskiden kayıt
-- DOĞRUDAN 'queued' açılıyordu; başka bir kullanıcının yüklemesi worker'ı
-- uyandırınca worker, dosyası henüz yüklenmemiş bu işi alıp 404 ile
-- 'failed' yapabiliyordu (çok kullanıcıda gerçek yarış). Artık yalnız
-- /api/export/queue dosyayı DOĞRULAYIP 'queued'a çevirir.

ALTER TABLE public.export_jobs DROP CONSTRAINT IF EXISTS export_jobs_status_check;
ALTER TABLE public.export_jobs ADD CONSTRAINT export_jobs_status_check
  CHECK (status = ANY (ARRAY['uploading'::text, 'queued'::text, 'processing'::text, 'completed'::text, 'failed'::text]));

-- 500 MB → 200 MB. Ölçüm: çok yıllık bir genişletilmiş dinleme geçmişi
-- ~10 MB. 200 MB, bunun 20 katı pay bırakır; saldırganın tek yüklemede
-- depoya ve worker belleğine bindirebileceği yükü 2,5 kat düşürür.
UPDATE storage.buckets SET file_size_limit = 209715200 WHERE id = 'spotify-exports';

-- ─────────────────────────── 9. Worker: kullanıcıya göre aday kuyrukları ───────────────────────────
-- Katalog bakım işleri artık "hangi kullanıcının verisi, onun Spotify app'i"
-- kuralıyla çalışır (worker `spotify_kimlik_havuzu`). Bunun için aday
-- kuyrukları kullanıcı kümesine göre süzülebilmeli. Mantık Kat-1
-- fonksiyonlarının (migration 0221) aynısı; tek fark `p_user_ids` süzgeci.

CREATE OR REPLACE FUNCTION public.paket_gorsel_adaylari_track_kullanicilar(
  p_user_ids uuid[],
  p_limit    integer DEFAULT 100
)
RETURNS TABLE(id uuid, spotify_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH paket_track AS (
    SELECT DISTINCT (e->>'track_id')::uuid AS track_id
    FROM public.user_period_pkg p, LATERAL jsonb_array_elements(p.payload->'top_tracks') e
    WHERE p.user_id = ANY (p_user_ids) AND e->>'track_id' IS NOT NULL
    UNION
    SELECT DISTINCT (c->>'track_id')::uuid
    FROM public.journey_year_pkg j,
         LATERAL jsonb_array_elements(COALESCE(j.payload->'covers', '[]'::jsonb)) c
    WHERE j.user_id = ANY (p_user_ids) AND c->>'track_id' IS NOT NULL
  )
  SELECT t.id, t.spotify_id
  FROM paket_track p
  JOIN public.tracks t ON t.id = p.track_id
  WHERE t.image_url IS NULL
    AND t.spotify_id IS NOT NULL
  ORDER BY t.id
  LIMIT GREATEST(1, LEAST(500, p_limit));
$$;

CREATE OR REPLACE FUNCTION public.paket_gorsel_adaylari_sanatci_kullanicilar(
  p_user_ids uuid[],
  p_limit    integer DEFAULT 100
)
RETURNS TABLE(id uuid, name text, bridge_track_spotify_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH paket_sanatci AS (
    SELECT DISTINCT e->>'artist_name' AS ad
    FROM public.user_period_pkg p, LATERAL jsonb_array_elements(p.payload->'top_artists') e
    WHERE p.user_id = ANY (p_user_ids) AND nullif(e->>'artist_name', '') IS NOT NULL
  )
  SELECT
    a.id,
    a.name,
    (SELECT t.spotify_id
       FROM public.tracks t
      WHERE t.spotify_id IS NOT NULL
        AND a.name = ANY (t.artists)
      ORDER BY t.id
      LIMIT 1) AS bridge_track_spotify_id
  FROM paket_sanatci p
  JOIN public.artists a ON a.name = p.ad
  WHERE a.image_url IS NULL
  ORDER BY a.id
  LIMIT GREATEST(1, LEAST(500, p_limit));
$$;

-- Katalog dolgusu (ISRC/süre/albüm) adayları: bu kullanıcıların DİNLEDİĞİ,
-- henüz dolgulanmamış track'ler. BEKLEYEN track'lerden yola çıkar (kısmi
-- indeks) ve dinlemeyi track indeksinden yoklar.
-- ⚠ İlk yazım dinlemeden yola çıkıyordu: bekleyen HİÇ track yokken bile
-- tek kullanıcıda 2,0 sn sürdü (135 bin dinleme taranıyordu) — 1000
-- kullanıcıda bakım turu yalnız aday aramakla saatler harcardı.
CREATE INDEX IF NOT EXISTS tracks_katalog_dolgu_bekleyen_idx
  ON public.tracks (created_at)
  WHERE catalog_backfill_at IS NULL
    AND spotify_id IS NOT NULL
    AND (isrc IS NULL OR duration_ms IS NULL);

CREATE OR REPLACE FUNCTION public.katalog_dolgu_adaylari_kullanicilar(
  p_user_ids uuid[],
  p_limit    integer DEFAULT 50
)
RETURNS TABLE(spotify_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.spotify_id
  FROM public.tracks t
  WHERE t.catalog_backfill_at IS NULL
    AND t.spotify_id IS NOT NULL
    AND (t.isrc IS NULL OR t.duration_ms IS NULL)
    AND EXISTS (
      SELECT 1 FROM public.play_events pe
      WHERE pe.track_id = t.id AND pe.user_id = ANY (p_user_ids)
    )
  ORDER BY t.created_at
  LIMIT GREATEST(1, LEAST(500, p_limit));
$$;

REVOKE ALL ON FUNCTION public.paket_gorsel_adaylari_track_kullanicilar(uuid[], integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.paket_gorsel_adaylari_sanatci_kullanicilar(uuid[], integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.katalog_dolgu_adaylari_kullanicilar(uuid[], integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paket_gorsel_adaylari_track_kullanicilar(uuid[], integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.paket_gorsel_adaylari_sanatci_kullanicilar(uuid[], integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.katalog_dolgu_adaylari_kullanicilar(uuid[], integer) TO service_role;
