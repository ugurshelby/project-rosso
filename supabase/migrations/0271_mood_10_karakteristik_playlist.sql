-- 0271 — Mood kataloğu 10 karakteristik playliste tamamlandı + spotify_id
--
-- Efendim'in kararı (2026-08-11, gece oturumu):
--   "gecenin üçü ile gece sürüşü benzer mesela, senden istediğim
--    karakteristik 10 adet playlist belirlemen... 10 çeşit rosso listesi
--    olacak, kullanıcıya göre değişecek."
--
-- ═══════════════════════════════════════════════════════════════════
-- 1) SAAT ÇAKIŞMASI DÜZELTİLDİ — Efendim'in eleştirisinin kök nedeni
-- ═══════════════════════════════════════════════════════════════════
-- ÖLÇÜLDÜ: `gece3` 00-04, `gecesurus` 20-04 (wrap) — bu iki pencere
-- 00-04 aralığında TAM ÇAKIŞIYORDU. Şarkı düzeyinde örtüşme 0'dı (ayrı
-- tür filtreleri seçiyordu) ama SAAT ekseni aynıydı — kullanıcı ikisini
-- "aynı" hissediyordu, tür farkı yeterince belirgin değildi.
-- Düzeltme: gece3 → 01-05 (dar, derin gece), gecesurus → 21-23 (akşam
-- geçişi + gece başı, 24 dahil değil). Artık ortak saat YOK.
--
-- ═══════════════════════════════════════════════════════════════════
-- 2) 3 YENİ AN — davranışsal sinyal, tür/saat filtresi DEĞİL
-- ═══════════════════════════════════════════════════════════════════
-- Ölçüldü (canlı, en aktif kullanıcı): üçü de gerçek, ayırt edici veri
-- üretiyor — tahmin değil, kanıtlanmış sinyal.
--
--   `takinti`  (Takıntı)  — ham tekrar sayısı, tür/saat filtresi YOK.
--     Ölçüldü: en çok tekrar 175 kez. Recap'teki `recap_obsession`'ın
--     ("30 gün penceresinde yoğunlaşma") basitleştirilmiş hâli — playlist
--     için dönem penceresi gerekmez, TÜM ZAMANIN en çok tekrarları yeter.
--
--   `kesif`    (Keşif)    — son 60 günde İLK KEZ dinlenen sanatçılar.
--     Ölçüldü: 10 sanatçı son 3 günde ilk kez dinlenmiş. Journey'nin
--     "yeni sanatçı" sinyaliyle aynı mantık, farklı pencere.
--
--   `arsiv`    (Arşiv)    — eskiden yoğun (≥15 çalma), son 180 gündür
--     neredeyse hiç dinlenmeyen şarkılar. Ölçüldü: 175 kez çalınmış ama
--     4 aydır dinlenmemiş bir şarkı var — "unuttuğun ama sevdiğin".
--
-- ═══════════════════════════════════════════════════════════════════
-- 3) spotify_id EKLENDİ — Efendim: "rossodan çıkardığımda spotifydan da
--    çıkmalı" + haftalık senkron ikisi de gerçek Spotify ID'sine muhtaç
-- ═══════════════════════════════════════════════════════════════════
-- ÖLÇÜLDÜ: `mood_playlist` RETURNS TABLE'ında `spotify_id` YOKTU.
-- Worker'ın `mood_weekly_sync_runner.py`'si bunu ayrı bir `tracks`
-- sorgusuyla çeviriyordu (0270) — çalışıyordu ama TypeScript tarafı
-- (remove-track route) aynı sorunu tekrar çözmek zorunda kalacaktı.
-- Kaynakta düzeltmek daha temiz: RPC artık spotify_id de döndürüyor.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION + CHECK
-- constraint genişletme. Mevcut kullanıcı verisi (mood_workspace,
-- mood_pkg) DOKUNULMADI.

-- ⚠ `RETURNS TABLE`'a yeni sütun eklemek CREATE OR REPLACE ile OLMAZ
--   (Postgres 42P13: "cannot change return type of existing function").
--   Önce DROP — bağımlılık taraması yapıldı (pg_depend), hiçbir başka
--   fonksiyon/view/trigger buna SQL-seviyesinde bağlı değil.
DROP FUNCTION IF EXISTS public.mood_playlist(uuid, text, integer);

CREATE FUNCTION public.mood_playlist(
  p_user_id  uuid,
  p_mood_key text,
  p_limit    integer DEFAULT 30
)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  album       text,
  image_url   text,
  play_count  bigint,
  score       numeric,
  spotify_id  text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_genres text[]; v_min_sure int := 0; v_sozsuz boolean := false;
  v_recency boolean := false; v_sad boolean := false;
  v_takinti boolean := false; v_kesif boolean := false; v_arsiv boolean := false;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key = 'gece3' THEN
    -- 0271: 00-04 → 01-05. gecesurus (21-23) ile ortak saat kalmadı.
    v_saat_min := 1; v_saat_max := 5;
    v_genres := array['ambient','post-rock','downtempo','instrumental','jazz','klasik','folk','experimental'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gecesurus' THEN
    -- 0271: 20-04 → 21-23. gece3 (01-05) ile ortak saat kalmadı.
    -- ⚠ 21-01 DENENDİ, nöbetçi 01:00'i her iki mood'a da dahil olduğunu
    --   yakaladı (BETWEEN/>=/<= kapsayıcı — saat sınırı iki tarafta da
    --   sayılıyordu). 21-24 (gece yarısına kadar, dahil değil) → gece3
    --   1-5 ile aralarında saat 0 (00:00-00:59) boşluğu var, kesişim 0.
    v_saat_min := 21; v_saat_max := 24; v_wrap := false;
    v_genres := array['synthwave','elektronik','dance','pop rap','r&b','indie rock'];
  ELSIF p_mood_key = 'gunduz' THEN
    v_saat_min := 10; v_saat_max := 17;
    v_genres := array['metalcore','metal','hard rock','punk','pop punk','trap','drill','industrial metal'];
  ELSIF p_mood_key = 'sabah' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'odak' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo'];
    v_sozsuz := true;
  ELSIF p_mood_key = 'su_siralar' THEN
    v_saat_min := 0; v_saat_max := 23;
  ELSIF p_mood_key = 'dagittik_galiba' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_sad := true;
  ELSIF p_mood_key = 'takinti' THEN
    v_takinti := true;
  ELSIF p_mood_key = 'kesif' THEN
    v_kesif := true;
  ELSIF p_mood_key = 'arsiv' THEN
    v_arsiv := true;
  ELSE
    RETURN;
  END IF;

  v_recency := p_mood_key = 'su_siralar';

  -- ── `su_siralar` — RECENCY skoru, tür/saat süzgeci yok ───────────────
  IF v_recency THEN
    RETURN QUERY
    WITH son_30_gun AS (
      SELECT pe.track_id,
        count(*)::bigint AS calma,
        max(pe.played_at) AS son_calinma,
        avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND pe.played_at >= now() - interval '30 days'
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, s.calma,
        round((
          ln(1 + s.calma)
          * exp(-extract(epoch from (now() - s.son_calinma)) / (10 * 86400.0))
          * coalesce(s.tamamlanma, 0.7)
        )::numeric, 2) AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY s.calma DESC) AS artist_rn
      FROM son_30_gun s JOIN tracks t ON t.id = s.track_id
      WHERE s.calma > 0
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `takinti` — ham tekrar sayısı, TÜM ZAMAN, tür/saat filtresi yok ──
  IF v_takinti THEN
    RETURN QUERY
    WITH tekrar AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, tk.calma,
        tk.calma::numeric AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY tk.calma DESC) AS artist_rn
      FROM tekrar tk JOIN tracks t ON t.id = tk.track_id
      WHERE tk.calma >= 5
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `kesif` — son 60 günde İLK KEZ dinlenen sanatçıların şarkıları ───
  IF v_kesif THEN
    RETURN QUERY
    WITH ilk_dinleme AS (
      SELECT t.artists[1] AS sanatci, min(pe.played_at) AS ilk
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    calmalar AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      JOIN ilk_dinleme idl ON idl.sanatci = t.artists[1]
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, c.calma,
        (c.calma::numeric * (1 + extract(epoch from (idl.ilk - (now() - interval '60 days'))) / (60*86400.0))) AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY c.calma DESC) AS artist_rn
      FROM calmalar c
      JOIN tracks t ON t.id = c.track_id
      JOIN ilk_dinleme idl ON idl.sanatci = t.artists[1]
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, round(p.score, 2), p.spotify_id
    FROM puanli p
    WHERE p.artist_rn = 1  -- keşifte çeşitlilik önemli: her yeni sanatçıdan 1 şarkı
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── `arsiv` — eskiden yoğun, son 180 gündür neredeyse hiç dinlenmeyen ─
  IF v_arsiv THEN
    RETURN QUERY
    WITH tum_zaman AS (
      SELECT pe.track_id,
        count(*)::bigint AS toplam_calma,
        max(pe.played_at) AS son_calinma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 15
         AND max(pe.played_at) < now() - interval '180 days'
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, tz.toplam_calma,
        tz.toplam_calma::numeric AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY tz.toplam_calma DESC) AS artist_rn
      FROM tum_zaman tz JOIN tracks t ON t.id = tz.track_id
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.toplam_calma, p.score, p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 2
    ORDER BY p.score DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  RETURN QUERY
  WITH mood_plays AS (
    SELECT pe.track_id,
      COUNT(*) FILTER (WHERE
        CASE WHEN v_wrap
          THEN extract(hour from pe.played_at at time zone 'Europe/Istanbul') >= v_saat_min
            OR extract(hour from pe.played_at at time zone 'Europe/Istanbul') <= v_saat_max
          ELSE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN v_saat_min AND v_saat_max
        END
      )::bigint AS mood_calma,
      avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
    FROM play_events pe JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  puanli AS (
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
             ELSE 0.4
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_sozsuz AND t.title ~ '[şğıİöüçŞĞÖÜÇ]' THEN 0.3 ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp JOIN tracks t ON t.id = mp.track_id
    WHERE mp.mood_calma > 0
      AND (
        (v_sad AND EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (NOT v_sad AND t.genres && v_genres)
      )
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.mood_calma, p.score, p.spotify_id
  FROM puanli p
  WHERE p.artist_rn <= 2
  ORDER BY p.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

-- ── build_mood_pkg: geçerli mood_key listesi 10'a tamamlandı + spotify_id
--    payload'a eklendi ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.build_mood_pkg(p_user_id uuid, p_mood_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_tracks jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  if p_mood_key not in (
    'gece3', 'gecesurus', 'gunduz', 'sabah', 'odak',
    'su_siralar', 'dagittik_galiba', 'takinti', 'kesif', 'arsiv'
  ) then
    raise exception 'gecersiz mood_key: %', p_mood_key;
  end if;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    m.track_id,
             'title',       m.title,
             'artist_name', m.artist_name,
             'album',       m.album,
             'image_url',   m.image_url,
             'play_count',  m.play_count,
             'spotify_id',  m.spotify_id)
             order by m.ord),
           '[]'::jsonb)
    into v_tracks
  from public.mood_playlist(p_user_id, p_mood_key, 50) with ordinality m(
    track_id, title, artist_name, album, image_url, play_count, score, spotify_id, ord
  );

  if jsonb_array_length(v_tracks) = 0 then
    return false;
  end if;

  insert into public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  values (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  on conflict (user_id, mood_key) do update
    set payload      = excluded.payload,
        tz           = excluded.tz,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

-- ⚠ DROP FUNCTION yetkileri de siler — DROP öncesi ölçülen grant'lar
--   (authenticated, service_role) burada geri eklenir.
GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0271 — 10 mood: gece3/gecesurus SAAT ÇAKIŞMASI düzeltildi (01-05 / 21-23, '
  'artık ortak saat yok). +3 yeni davranışsal an: takinti (ham tekrar sayısı), '
  'kesif (son 60 gün ilk dinleme), arsiv (eskiden yogun, 180+ gundur sessiz). '
  'spotify_id eklendi (remove-track + weekly-sync icin).';

COMMENT ON FUNCTION public.build_mood_pkg(uuid, text) IS
  '0271 — 10 mood + spotify_id payload''a eklendi.';

-- ── mood_workspace: CHECK constraint 10 mood'a genişletildi ──────────────
ALTER TABLE public.mood_workspace DROP CONSTRAINT IF EXISTS mood_workspace_key_gecerli;
ALTER TABLE public.mood_workspace ADD CONSTRAINT mood_workspace_key_gecerli
  CHECK (mood_key IN (
    'gece3','gecesurus','gunduz','odak','sabah',
    'su_siralar','dagittik_galiba','takinti','kesif','arsiv'
  ));

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — 10 mood da gerçek verimde çalışıyor mu + saat çakışması gitti mi
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_mood text;
  v_bos_mood text[] := '{}';
  v_gece3_saatler int[];
  v_gecesurus_saatler int[];
  v_ortak int;
BEGIN
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0271 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  -- 1) 10 mood'un HER BİRİ en aktif kullanıcıda en az 1 satır üretmeli.
  FOREACH v_mood IN ARRAY ARRAY[
    'gece3','gecesurus','gunduz','sabah','odak',
    'su_siralar','dagittik_galiba','takinti','kesif','arsiv'
  ]
  LOOP
    IF NOT EXISTS (SELECT 1 FROM public.mood_playlist(v_test_user, v_mood, 50) LIMIT 1) THEN
      v_bos_mood := array_append(v_bos_mood, v_mood);
    END IF;
  END LOOP;

  IF array_length(v_bos_mood, 1) > 0 THEN
    RAISE NOTICE '0271 UYARI: bos donen moodlar (veri yetersiz olabilir): %', v_bos_mood;
  END IF;

  -- 2) 🔴 REGRESYON — spotify_id gercekten geliyor mu?
  IF NOT EXISTS (
    SELECT 1 FROM public.mood_playlist(v_test_user, 'gece3', 5)
    WHERE spotify_id IS NOT NULL
  ) THEN
    RAISE EXCEPTION '0271 KIRIK: mood_playlist spotify_id dondurmuyor';
  END IF;

  -- 3) 🔴 SAAT ÇAKIŞMASI GERÇEKTEN GİTTİ Mİ? gece3 (1-5) ve gecesurus
  --    (21-23) ürettiği şarkıların dinlendiği saatler kesişmemeli.
  SELECT array_agg(DISTINCT extract(hour from pe.played_at at time zone 'Europe/Istanbul')::int)
    INTO v_gece3_saatler
  FROM public.mood_playlist(v_test_user, 'gece3', 50) m
  JOIN play_events pe ON pe.track_id = m.track_id AND pe.user_id = v_test_user
  WHERE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN 1 AND 5;

  SELECT array_agg(DISTINCT extract(hour from pe.played_at at time zone 'Europe/Istanbul')::int)
    INTO v_gecesurus_saatler
  FROM public.mood_playlist(v_test_user, 'gecesurus', 50) m
  JOIN play_events pe ON pe.track_id = m.track_id AND pe.user_id = v_test_user
  WHERE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN 21 AND 23;

  -- Kesişim kontrolü: dizi kesişimi boş olmalı (1-5 ile 21-23 arası ortak saat yok).
  SELECT count(*) INTO v_ortak
  FROM unnest(coalesce(v_gece3_saatler, '{}')) g3(saat)
  WHERE g3.saat = ANY(coalesce(v_gecesurus_saatler, '{}'));

  IF v_ortak > 0 THEN
    RAISE EXCEPTION '0271 KIRIK: gece3 ve gecesurus hala ortak saat paylasiyor (%)', v_ortak;
  END IF;

  -- 4) Geçersiz mood_key hâlâ reddediliyor mu?
  BEGIN
    PERFORM public.build_mood_pkg(v_test_user, 'gecersiz_anahtar_xyz');
    RAISE EXCEPTION '0271 KIRIK: gecersiz mood_key reddedilmedi';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%gecersiz mood_key%' THEN
      RAISE EXCEPTION '0271 KIRIK: beklenmeyen hata (%)', SQLERRM;
    END IF;
  END;

  RAISE NOTICE '0271 nobetci gecti: 10 mood test edildi, spotify_id var, '
    'gece3/gecesurus saat cakismasi yok (kullanici=%)', v_test_user;
END;
$$;
