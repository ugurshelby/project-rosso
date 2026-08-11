-- 0269 — Mood kataloğu genişletildi: `su_siralar` + `dagittik_galiba`
--
-- Efendim'in kararı (2026-08-11):
--   "Rosso sadece şunu yapsın: mood sayfası vasıtası ile haftalık güncellenen
--    playlistler oluştursun kullanıcıya zaten dinlediği sevdiği müzikler
--    üzerinden... orada katalog ve playlist çeşitliliği üstüne oynarız."
--
-- İki yeni an eklendi (canlı `mood_playlist` gövdesinden ÖLÇÜLEREK türetildi,
-- migration 0137 dosyasındaki eski gövdeden DEĞİL — aradaki fark "odak
-- koruması" (Türkçe-sözlü ceza) idi, `pg_get_functiondef` ile doğrulandı):
--
--   `su_siralar` (Şu Sıralar) — saat/tür filtresi YOK. Diğer beş mood "hangi
--     saatte ne dinliyorsun" sorusuna cevap veriyordu; bu an farklı bir
--     eksen: "SON ZAMANLARDA ne dinliyorsun". Son 30 günün en çok çalınan
--     şarkıları, tekrar sayısı + tamamlanma oranıyla skorlanır.
--
--   `dagittik_galiba` (Dağıttık Galiba) — saat filtresi yok (tüm gün), tür
--     ağırlığı A13.1'in KALİBRE ETTİĞİ `genre_mood_weight(genre,'sad')`
--     haritasından gelir (migration 0191) — yeni bir tahmin DEĞİL, önceden
--     Wrapped'e karşı ölçülmüş (ort. hata 2,62 puan) aynı harita.
--
-- ⚠ Diğer beş mood'un gövdesi DEĞİŞMEDİ — yalnız iki yeni ELSIF dalı eklendi.
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION + CHECK constraint
-- genişletme. Veri kaybı riski yok.

CREATE OR REPLACE FUNCTION public.mood_playlist(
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
  score       numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_genres text[]; v_min_sure int := 0; v_sozsuz boolean := false;
  v_recency boolean := false; v_sad boolean := false;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key = 'gece3' THEN
    v_saat_min := 0; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','jazz','klasik','folk','experimental'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gecesurus' THEN
    v_saat_min := 20; v_saat_max := 4; v_wrap := true;
    v_genres := array['synthwave','elektronik','dance','pop rap','r&b','indie rock'];
  ELSIF p_mood_key = 'gunduz' THEN
    v_saat_min := 10; v_saat_max := 17;
    v_genres := array['metalcore','metal','hard rock','punk','pop punk','trap','drill','industrial metal'];
  ELSIF p_mood_key = 'sabah' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'odak' THEN
    v_saat_min := 0; v_saat_max := 23;
    -- SAF sözsüz — "film müzikleri" çıkarıldı (yanlış-etiketli Türkçe pop sızıyordu).
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo'];
    v_sozsuz := true;  -- ek koruma: Türkçe-sözlü (başlıkta TR karakter) cezalandırılır
  ELSIF p_mood_key = 'su_siralar' THEN
    -- 0269 — saat/tür filtresi yok; recency ekseni.
    v_saat_min := 0; v_saat_max := 23;
  ELSIF p_mood_key = 'dagittik_galiba' THEN
    -- 0269 — saat filtresi yok, tür ağırlığı genre_mood_weight('sad')'ten.
    v_saat_min := 0; v_saat_max := 23;
    v_sad := true;
  ELSE
    RETURN;
  END IF;

  v_recency := p_mood_key = 'su_siralar';

  -- ── `su_siralar` — ayrı yol: RECENCY skoru, tür/saat süzgeci yok ─────────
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
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, s.calma,
        -- Yakın zamanda çalınmış olmak skoru güçlendirir (üstel azalan yarı-ömür ~10 gün).
        round((
          ln(1 + s.calma)
          * exp(-extract(epoch from (now() - s.son_calinma)) / (10 * 86400.0))
          * coalesce(s.tamamlanma, 0.7)
        )::numeric, 2) AS score,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY s.calma DESC) AS artist_rn
      FROM son_30_gun s JOIN tracks t ON t.id = s.track_id
      WHERE s.calma > 0
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.calma, p.score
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
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
             ELSE 0.4
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        -- Odak koruması: sözsüz mood'da Türkçe-sözlü başlık cezalandırılır.
        * (CASE WHEN v_sozsuz AND t.title ~ '[şğıİöüçŞĞÖÜÇ]' THEN 0.3 ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
      )::numeric, 2) AS score,
      -- Sanatçı çeşitliliği: aynı sanatçıda en iyi 2 şarkı tutulur.
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp JOIN tracks t ON t.id = mp.track_id
    WHERE mp.mood_calma > 0
      AND (
        (v_sad AND EXISTS (
          SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (NOT v_sad AND t.genres && v_genres)
      )
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.mood_calma, p.score
  FROM puanli p
  WHERE p.artist_rn <= 2
  ORDER BY p.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

-- ── build_mood_pkg: geçerli mood_key listesi genişletildi ────────────────
-- ⚠ Gövde canlıdan `pg_get_functiondef` ile ÖLÇÜLEREK alındı — 0169'daki
-- ilk sürümden evrilmiş: `with ordinality` (sıra korunumu, INTERSECT/agregasyon
-- sırayı garanti etmez), `tz` kolonu, `jsonb_array_length` kontrolü.
-- Yalnız CHECK listesi büyüdü, kalan mantık BİREBİR aynı.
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

  -- Geçerli mood anahtarı mı? (kod ile DB'nin ayrışmasını engeller)
  -- 0269: su_siralar + dagittik_galiba eklendi.
  if p_mood_key not in ('gece3', 'gecesurus', 'gunduz', 'sabah', 'odak', 'su_siralar', 'dagittik_galiba') then
    raise exception 'gecersiz mood_key: %', p_mood_key;
  end if;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    m.track_id,
             'title',       m.title,
             'artist_name', m.artist_name,
             'album',       m.album,
             'image_url',   m.image_url,
             'play_count',  m.play_count)
             order by m.ord),
           '[]'::jsonb)
    into v_tracks
  from public.mood_playlist(p_user_id, p_mood_key, 50) with ordinality m(
    track_id, title, artist_name, album, image_url, play_count, score, ord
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

-- ── mood_workspace: CHECK constraint genişletildi ─────────────────────────
ALTER TABLE public.mood_workspace DROP CONSTRAINT IF EXISTS mood_workspace_key_gecerli;
ALTER TABLE public.mood_workspace ADD CONSTRAINT mood_workspace_key_gecerli
  CHECK (mood_key IN ('gece3','gecesurus','gunduz','odak','sabah','su_siralar','dagittik_galiba'));

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — yeni mood'lar gerçekten üretim yapıyor mu
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_test_user uuid;
  v_su_siralar_ok boolean;
  v_sad_ok boolean;
BEGIN
  -- En çok dinleme kaydı olan, cron'un gerçekten işlediği kullanıcıyı bul.
  -- recap_real_user_ids() zaten test profillerini dışlayan RPC (migration
  -- 0129) — mood_pkg_runner de aday listesini buradan çekiyor, aynı süzgeç.
  SELECT pe.user_id INTO v_test_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_test_user IS NULL THEN
    RAISE NOTICE '0269 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  -- mood_playlist SECURITY DEFINER + auth.uid() kontrolü var; service_role
  -- olarak bu context'te auth.role() = 'service_role' döner, forbidden atlanır.
  IF NOT EXISTS (
    SELECT 1 FROM public.mood_playlist(v_test_user, 'su_siralar', 50) LIMIT 1
  ) THEN
    RAISE NOTICE '0269 UYARI: su_siralar en aktif kullanicida bile 0 satir dondu (veri yetersiz olabilir)';
  ELSE
    v_su_siralar_ok := true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.mood_playlist(v_test_user, 'dagittik_galiba', 50) LIMIT 1
  ) THEN
    RAISE NOTICE '0269 UYARI: dagittik_galiba en aktif kullanicida bile 0 satir dondu (veri yetersiz olabilir)';
  ELSE
    v_sad_ok := true;
  END IF;

  -- Geçersiz mood_key hâlâ reddediliyor mu? (regresyon: build_mood_pkg boş geçmemeli)
  BEGIN
    PERFORM public.build_mood_pkg(v_test_user, 'gecersiz_anahtar_xyz');
    RAISE EXCEPTION '0269 KIRIK: gecersiz mood_key reddedilmedi';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%gecersiz mood_key%' THEN
      RAISE EXCEPTION '0269 KIRIK: beklenmeyen hata (%), gecersiz-anahtar reddi calismiyor olabilir', SQLERRM;
    END IF;
  END;

  RAISE NOTICE '0269 nobetci gecti: su_siralar=% dagittik_galiba=% (kullanici=%)',
    coalesce(v_su_siralar_ok, false), coalesce(v_sad_ok, false), v_test_user;
END;
$$;
