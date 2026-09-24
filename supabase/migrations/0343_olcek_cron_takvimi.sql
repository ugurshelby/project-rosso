-- 0343 — 1000 aktif kullanıcı ölçeği: cron TAKVİMİ (2026-09-23)
--
-- UYGULANDI 2026-09-24: deploy 51df82c0 READY olduktan sonra, dosyanın AYNI içeriği
-- Supabase MCP ile uygulandı (db-migration-uygula.mjs ağda takılıyor; disk = canlı).
--
-- ⚠ UYGULAMA SIRASI: bu dosya, 0342'nin kayan sırasını kullanan web kodu
-- (sync-spotify, mood-pkg, recap, playlist-refresh, auto-playlists) CANLIYA
-- ÇIKTIKTAN SONRA uygulanır. Eski kod sık tetiklenirse her çağrıda TÜM
-- kullanıcıları işler: senkron 12 kat, mood turu (davranış freni yeni
-- dinlemeyi "değişiklik" saydığı için) günde 144 kez AI çağırırdı.
--
-- Mantık: her çağrı kısa ve bütçeli; KAPASİTEYİ çağrı sıklığı belirler.
-- Vadesi gelmemiş kullanıcı yoksa çağrı ~100 ms'de boş döner (maliyetsiz).
--
--   iş                  eski               yeni            aralık/kullanıcı
--   sync-spotify        saatte bir         5 dakikada bir  50 dk
--   mood-pkg            günde bir (02:30)  10 dakikada bir 20 sa
--   recap               günde bir (04:00)  30 dakikada bir 20 sa
--   playlist-refresh    12 saatte bir      15 dakikada bir 11 sa
--   auto-playlists      ayın 1'i 05:00     ayın 1–3'ü saatte bir  20 gün
--   account-purge       günde bir (07:00)  saatte bir      —
--   günlük paket (SQL)  günde bir, TEK tx  5 dakikada bir, 100 sn bütçe  20 sa
--   katalog bakımı      haftada bir        günde bir (06:00)
--
-- pg_net zaman aşımı rota `maxDuration`'ının (300 sn) ÜSTÜNDE olmalı — yoksa
-- pg_net bağlantıyı keser ve çağrı "timeout" diye kaydedilir. Eski invoke_*
-- fonksiyonlarının çoğu 60 sn'deydi; hepsi tek genel fonksiyona bağlanıyor.

CREATE OR REPLACE FUNCTION public.invoke_cron_rota(
  p_yol        text,
  p_timeout_ms integer DEFAULT 310000,
  p_govde      jsonb   DEFAULT '{}'::jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'vault', 'net'
AS $$
DECLARE
  v_secret     text;
  v_app_url    text;
  v_request_id bigint;
BEGIN
  -- Yalnız bilinen cron rotaları (keyfi URL'e sırlı istek atılamasın).
  IF p_yol !~ '^/api/cron/[a-z0-9-]+$' THEN
    RAISE EXCEPTION 'invoke_cron_rota: gecersiz yol %', p_yol;
  END IF;

  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING '[invoke_cron_rota] cron_secret not found in vault.decrypted_secrets';
    RETURN NULL;
  END IF;

  SELECT decrypted_secret INTO v_app_url FROM vault.decrypted_secrets WHERE name = 'app_url' LIMIT 1;

  SELECT net.http_post(
    url := rtrim(coalesce(v_app_url, 'https://project-rosso.vercel.app'), '/') || p_yol,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := p_govde || jsonb_build_object(
      'source', 'pg_cron',
      'scheduled_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ),
    timeout_milliseconds := p_timeout_ms
  ) INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_cron_rota(text, integer, jsonb) FROM PUBLIC, anon, authenticated;

-- ─────────────────────────── takvim ───────────────────────────
-- cron.alter_job: iş kimliği ve adı korunur (izleme/geçmiş kopmaz).

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-sync-spotify-cron'),
  schedule := '*/5 * * * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/sync-spotify');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-mood-pkg-cron'),
  schedule := '*/10 * * * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/mood-pkg');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-recap-cron'),
  schedule := '*/30 * * * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/recap');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-playlist-refresh-cron'),
  schedule := '*/15 * * * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/playlist-refresh');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-auto-playlists-cron'),
  schedule := '0 * 1-3 * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/auto-playlists');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-account-purge-cron'),
  schedule := '0 * * * *',
  command  := $c$SELECT public.invoke_cron_rota('/api/cron/account-purge');$c$
);

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-daily-stats-refresh-cron'),
  schedule := '*/5 * * * *',
  command  := $c$SELECT public.refresh_active_users_batch(100);$c$
);

-- Katalog bakımı artık kullanıcı başına kendi app kotasıyla çalışıyor
-- (worker `spotify_kimlik_havuzu`); tek app'in haftalık bütçesine sıkışmak
-- zorunda değil. Günde bir, kısa turlar.
SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-catalog-maintenance-cron'),
  schedule := '0 6 * * *'
);

-- ─────────────────────────── 2026-09-24: canlı doğrulama düzeltmesi ───────────────────────────
-- İlk uygulamada TÜM işler :00/:30'da aynı saniyede başladı; küçük veritabanı
-- tıkandı: günlük paket işi (100 sn bütçe) 2 dk statement_timeout'a düştü,
-- mood RPC'leri ve katalog zenginleştirme de zaman aşımına uğradı. Çözüm:
-- başlangıç dakikaları DAĞITILDI ve günlük paket bütçesi 100 → 30 sn.
--   sync-spotify   :00 :05 …    günlük paket  :02 :07 …
--   mood-pkg       :04 :14 …    recap         :07 :37
--   playlist       :09 :24 :39 :54
SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rosso-sync-spotify-cron'), schedule := '0-59/5 * * * *');
SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rosso-daily-stats-refresh-cron'), schedule := '2-59/5 * * * *', command := $c$SELECT public.refresh_active_users_batch(30);$c$);
SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rosso-mood-pkg-cron'), schedule := '4-59/10 * * * *');
SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rosso-playlist-refresh-cron'), schedule := '9-59/15 * * * *');
SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rosso-recap-cron'), schedule := '7,37 * * * *');
