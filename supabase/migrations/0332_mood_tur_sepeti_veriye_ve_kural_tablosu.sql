-- ═══════════════════════════════════════════════════════════════════════════
-- 0332 — Tür sepetleri VERİYE taşınır + negatif tür ekseni + mood_kural
--
-- 🔴 ÖLÇÜM (2026-09-20, Efendim'in liste bazlı yorumlarından sonra):
--   Efendim quiet_side için: "rock tabanlı, alternatif olur hiphop bile olur
--   ama heavy metal olmaz, reggae olmaz. Klasik müzik de buraya yakışmaz,
--   enstrümantal müzik de buraya ait değil."
--
--   Canlı quiet_side listesi (50 parça) bu kurala göre ölçüldü:
--     klasik/instrumental/ambient/film müzikleri/post-rock içeren: 27/50 (%54)
--
--   Aynı ölçüm: closer 4/50, no_limit 2/50, locked_in 48/50 (locked_in'de
--   bu DOĞRU — Efendim oraya klasik ve soundtrack İSTİYOR).
--
-- SEBEP — kod okuyarak değil, fonksiyonu dökerek bulundu:
--   quiet_side'ın tek tür sinyali `genre_mood_weight(tur,'sad')`:
--     klasik 1.0 · ambient 1.0 · instrumental 1.0 · film müzikleri 1.0
--     post-rock 1.0 · downtempo 1.0 · lo-fi hip-hop 1.0
--     rock 0.0 (!) · hip-hop 0.0 · alternatif 0.45 · indie rock 0.25
--   Efendim'in tarifi bunun TAM TERSİ. Listeyi bozan AI, enrichment ya da
--   prompt değil; bu sabit tablo. "Hüzünlü = klasik/ambient" varsayımı
--   Efendim'in "hüzünlü = Türkçe rock/alternatif/rap" gerçeğiyle çakışıyor.
--
-- ÜÇ YAPISAL BOŞLUK:
--   1) Tür sepetleri `mood_definitions`'ta DEĞİL, `mood_playlist` içinde
--      IF/ELSIF zinciri. Efendim "şu tür girmesin" dediğinde her seferinde
--      yeni migration gerekiyor — yorum veriye dönüşmüyor.
--   2) NEGATİF tür listesi hiç yok. Yalnız pozitif sepet var.
--   3) "Bu sanatçı bu listeye asla" (Dzivia, CLANN) demenin tek yolu her
--      parçayı tek tek gizlemek. Kalıcı bir kural kaydı yok.
--
-- 🔴 BU MIGRATION DAVRANIŞI DEĞİŞTİRMEZ — yalnız taşır.
--   Sabit sepetler `mood_definitions.pozitif_genres`'e kopyalanır, kod onları
--   oradan okur. quiet_side/closer'ın sepeti BOŞ bırakılır, yani eski
--   sad/love yolu aynen çalışır. Nöbetçi 12 mood'un listesinin BİRE BİR aynı
--   kaldığını kanıtlar. Davranış değişikliği 0333'te, yalnız VERİ olarak.
--
-- `tracks.genres` bilinçli seçildi (`catalog_ai_enrichment.primary_genre`
-- değil): %90 dolu (25.890/28.701) ve zaten Efendim'in konuştuğu sözlükte
-- (`klasik`, `instrumental`, `rock`, `alternatif`, `film müzikleri`).
-- Enrichment aynı alanda %9 kapsamada — beklemenin anlamı yok.
--
-- Geri alınabilirlik: yalnız ADD COLUMN / CREATE TABLE / CREATE OR REPLACE.
-- Veri silinmiyor, sütun düşürülmüyor.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 0) DEĞİŞİKLİK ÖNCESİ FOTOĞRAF ────────────────────────────────────────
-- Nöbetçinin "hiçbir liste değişmedi" iddiasını kanıtlayabilmesi için
-- ESKİ fonksiyon hâlâ canlıyken 12 mood'un çıktısı alınır.
--
-- ⚠ LİMİT 100000, ilk 50 DEĞİL — bilinçli ve iki kez düzeltildi.
--   İlk 50'yi karşılaştırmak yanıltıcı: kesim çizgisinde berabere puanlar var
--   (gece_217'de 50. sıra 1.29, 51. sıra 1.28) ve hangisinin içeride kalacağı
--   plan bağımlı. Limit 400 de yetmedi: locked_in (468), nocturne (687),
--   quiet_side (2022) havuzları 400'ü aşıyor, yani kesim yine devredeydi.
--   Hiçbir havuzun kesilmediği bir limitte karşılaştırma kesim gürültüsünden
--   tamamen arınır ve çok daha güçlü bir şey kanıtlar: refactor havuzun
--   TAMAMINDA tek bir parçayı bile değiştirmedi.
CREATE TEMP TABLE _0332_once ON COMMIT DROP AS
SELECT NULL::text AS mood_key, NULL::uuid AS track_id, NULL::text AS sanatci WHERE false;

DO $$
DECLARE
  v_user uuid;
  v_mood text;
BEGIN
  SELECT pe.user_id INTO v_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0332: gercek kullanici yok, once/sonra karsilastirmasi ATLANACAK';
    RETURN;
  END IF;

  FOR v_mood IN SELECT mood_key FROM public.mood_definitions ORDER BY mood_key LOOP
    INSERT INTO _0332_once (mood_key, track_id, sanatci)
    SELECT v_mood, m.track_id, m.artist_name
    FROM public.mood_playlist(v_user, v_mood, 100000) m;
  END LOOP;

  RAISE NOTICE '0332: fotograf alindi — % satir', (SELECT count(*) FROM _0332_once);
END;
$$;

-- ── 1) mood_definitions: tür eksenleri ───────────────────────────────────
ALTER TABLE public.mood_definitions
  ADD COLUMN IF NOT EXISTS pozitif_genres text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS negatif_genres text[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.mood_definitions.pozitif_genres IS
  'tracks.genres ile eşleşen tür sepeti. DOLUYSA skorda ×2.0 verir ve aday '
  'kapısı olur; BOŞSA eski genre_mood_weight(sad/love) yolu çalışır. '
  '0332''de mood_playlist içindeki sabit dizilerden kopyalandı.';

COMMENT ON COLUMN public.mood_definitions.negatif_genres IS
  'Bu türlerden biri varsa parça havuza HİÇ GİRMEZ (sert filtre). '
  'Kullanıcının ONAYLADIĞI parça muaftır — onay parça bazlı ve daha '
  'özeldir, tür ifadesi geneldir. mood_kural''daki -2 vetosu ise onayı da '
  'ezer: o Efendim''in taze ve açık beyanıdır.';

-- Sabit sepetleri veriye taşı. Değerler mood_playlist gövdesinden BİREBİR
-- kopyalandı (0326/0329 IF/ELSIF zinciri) — davranış korunuyor.
UPDATE public.mood_definitions SET pozitif_genres =
  array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal']
  WHERE mood_key = 'full_throttle';
UPDATE public.mood_definitions SET pozitif_genres =
  array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop']
  WHERE mood_key = 'locked_in';
UPDATE public.mood_definitions SET pozitif_genres =
  array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap']
  WHERE mood_key = 'no_limit';
UPDATE public.mood_definitions SET pozitif_genres =
  array['cinematic','atmospheric','post-rock','synthwave','indie rock','alternative rock','downtempo','ambient']
  WHERE mood_key = 'miles_away';
UPDATE public.mood_definitions SET pozitif_genres =
  array['ambient','post-rock','downtempo','instrumental','singer-songwriter','folk']
  WHERE mood_key = 'gece_217';
UPDATE public.mood_definitions SET pozitif_genres =
  array['indie pop','synthwave','r&b','soul','indie folk','reggae']
  WHERE mood_key = 'first_light';
UPDATE public.mood_definitions SET pozitif_genres =
  array['pop','indie pop','dance','funk','disco','r&b','indie rock']
  WHERE mood_key = 'daylight';
UPDATE public.mood_definitions SET pozitif_genres =
  array['synthwave','indie rock','r&b','melodic','downtempo','soul']
  WHERE mood_key = 'dusk';
UPDATE public.mood_definitions SET pozitif_genres =
  array['ambient','synthwave','indie rock','r&b','dream pop','downtempo','electronic','alternative']
  WHERE mood_key = 'nocturne';
-- quiet_side, closer, your_day: BİLİNÇLİ BOŞ. quiet_side/closer eski
-- genre_mood_weight yolunda kalır (0333'te değişecek), your_day'in türü yok.

-- ── 2) mood_kural — Efendim'in cümlesinin kalıcı hâli ────────────────────
CREATE TABLE IF NOT EXISTS public.mood_kural (
  mood_key   text     NOT NULL,
  hedef_tur  text     NOT NULL CHECK (hedef_tur IN ('artist','genre','track')),
  hedef      text     NOT NULL,
  karar      smallint NOT NULL CHECK (karar BETWEEN -2 AND 2 AND karar <> 0),
  aciklama   text,
  kaynak     text     NOT NULL DEFAULT 'human',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (mood_key, hedef_tur, hedef)
);

COMMENT ON TABLE public.mood_kural IS
  'Efendim''in liste yorumlarının kalıcı karşılığı. Bugüne kadar "şu sanatçı '
  'buraya ait değil" demenin tek yolu parçaları tek tek gizlemekti; o bilgi '
  'bir dahaki pakette kayboluyordu. karar: -2 veto (havuza hiç girmez, onayı '
  'da ezer) · -1 ceza ×0.45 · +1 ödül ×1.30 · +2 güçlü ödül ×1.70. '
  'Bir parçaya birden çok kural uyarsa EN GÜÇLÜSÜ uygulanır (çarpanlar '
  'çarpılmaz) — açıklanabilirlik için bilinçli.';
COMMENT ON COLUMN public.mood_kural.hedef IS
  'artist: sanatçı adı KÜÇÜK HARF (tracks.artists[1] ile lower() eşleşir) · '
  'genre: tracks.genres değeri · track: tracks.id metni.';

CREATE INDEX IF NOT EXISTS mood_kural_mood_idx ON public.mood_kural (mood_key);

ALTER TABLE public.mood_kural ENABLE ROW LEVEL SECURITY;

-- Kurallar kullanıcıya değil SİSTEME ait (tek kullanıcılı kişisel platform):
-- okuma herkese açık değil, yalnız oturum açmış kullanıcı ve servis okur;
-- yazma yalnız servis/postgres üzerinden (bugün: migration + ileride
-- çıkarma-nedeni toplayan uç).
DROP POLICY IF EXISTS mood_kural_okuma ON public.mood_kural;
CREATE POLICY mood_kural_okuma ON public.mood_kural
  FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.mood_kural FROM PUBLIC, anon;
GRANT SELECT ON public.mood_kural TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mood_kural TO service_role;

-- ── 3) mood_playlist — sepeti veriden oku, negatif türü ve kuralı uygula ──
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
  score       numeric,
  spotify_id  text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_min_sure int := 0;
  v_sad boolean := false; v_love boolean := false; v_no_limit boolean := false;
  v_your_day boolean := false;
  v_gizli uuid[];
  v_onay uuid[];
  v_tanim public.mood_definitions%ROWTYPE;
  v_enerji_kisit boolean;
  v_sepet text[];
  v_sepet_var boolean;
  v_negatif text[];
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_tanim FROM public.mood_definitions WHERE mood_key = p_mood_key;
  v_enerji_kisit := v_tanim.mood_key IS NOT NULL AND array_length(v_tanim.energy_allow, 1) > 0;
  v_sepet   := coalesce(v_tanim.pozitif_genres, '{}');
  v_negatif := coalesce(v_tanim.negatif_genres, '{}');
  v_sepet_var := coalesce(array_length(v_sepet, 1), 0) > 0;

  SELECT coalesce(hidden_track_ids, '{}'::uuid[]), coalesce(approved_track_ids, '{}'::uuid[])
    INTO v_gizli, v_onay
  FROM public.mood_workspace WHERE user_id = p_user_id AND mood_key = p_mood_key;
  v_gizli := coalesce(v_gizli, '{}'::uuid[]);
  v_onay  := coalesce(v_onay, '{}'::uuid[]);

  -- 🔴 0332: tür dizileri buradan KALKTI, mood_definitions.pozitif_genres'te.
  -- Burada yalnız saat penceresi ve mood'a özgü davranış bayrakları kaldı.
  IF p_mood_key = 'quiet_side' THEN
    v_saat_min := 0; v_saat_max := 23; v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    v_saat_min := 0; v_saat_max := 23;
  ELSIF p_mood_key = 'locked_in' THEN
    v_saat_min := 0; v_saat_max := 23;
  ELSIF p_mood_key = 'no_limit' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    v_saat_min := 0; v_saat_max := 23; v_love := true;
  ELSIF p_mood_key = 'miles_away' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gece_217' THEN
    v_saat_min := 1; v_saat_max := 4;
    v_min_sure := 240000;
  ELSIF p_mood_key = 'first_light' THEN
    v_saat_min := 5; v_saat_max := 11;
  ELSIF p_mood_key = 'daylight' THEN
    v_saat_min := 11; v_saat_max := 17;
  ELSIF p_mood_key = 'dusk' THEN
    v_saat_min := 17; v_saat_max := 21;
  ELSIF p_mood_key = 'nocturne' THEN
    v_saat_min := 21; v_saat_max := 5; v_wrap := true;
  ELSIF p_mood_key = 'your_day' THEN
    v_your_day := true;
  ELSE
    RETURN;
  END IF;

  IF v_your_day THEN
    -- your_day'de tür sepeti yok (liste kullanıcının kendi ağırlık
    -- merkezidir), bu yüzden mood_kural da uygulanmaz.
    RETURN QUERY
    WITH v_ads AS (
      SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
      FROM public.mood_workspace w
      JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
      WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
    ),
    recent_30gun AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND pe.played_at >= now() - interval '30 days'
      GROUP BY pe.track_id
    ),
    core_taste AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id HAVING count(*) >= 8
    ),
    eskiden_sevilen AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 5 AND max(pe.played_at) < now() - interval '90 days'
    ),
    kontrollu_kesif AS (
      SELECT t.artists[1] AS sanatci
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    havuz AS (
      SELECT r.track_id, 3.0 AS agirlik, r.calma FROM recent_30gun r
      UNION ALL SELECT c.track_id, 2.0, c.calma FROM core_taste c
      UNION ALL SELECT e.track_id, 1.2, e.calma FROM eskiden_sevilen e
      UNION ALL
      SELECT pe.track_id, 0.8, count(*)::bigint
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      JOIN kontrollu_kesif kk ON kk.sanatci = t.artists[1]
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    birlesik AS (
      SELECT h.track_id, sum(h.agirlik * ln(1 + h.calma)) AS toplam_skor
      FROM havuz h GROUP BY h.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id,
        b.toplam_skor
          * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
          * (CASE WHEN t.id = ANY(v_onay) THEN 1.45 ELSE 1.0 END) AS toplam_skor,
        (t.id = ANY(v_onay)) AS onayli,
        row_number() OVER (PARTITION BY t.artists[1]
          ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, b.toplam_skor DESC, t.id) AS artist_rn
      FROM birlesik b
      JOIN tracks t ON t.id = b.track_id
      LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
      WHERE NOT (t.id = ANY(v_gizli))
    )
    , siralanmis AS (
      SELECT p.*,
        CASE WHEN p.onayli
             THEN row_number() OVER (PARTITION BY p.onayli ORDER BY p.toplam_skor DESC)
             END AS onay_rn
      FROM puanli p
      WHERE p.artist_rn <= 3 OR p.onayli
    )
    SELECT s.id, s.title, s.sanatci, s.album, s.image_url, 0::bigint,
           round(s.toplam_skor::numeric, 2), s.spotify_id
    FROM siralanmis s
    ORDER BY
      (CASE WHEN s.onay_rn IS NOT NULL
              AND s.onay_rn <= ceil(GREATEST(p_limit, 1) * 0.7) THEN 0 ELSE 1 END),
      s.toplam_skor DESC, s.id
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  RETURN QUERY
  WITH kural AS (
    SELECT k.hedef_tur, k.hedef, k.karar
    FROM public.mood_kural k WHERE k.mood_key = p_mood_key
  ),
  v_ads AS (
    SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
    FROM public.mood_workspace w
    JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
    WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
      AND array_length(t.artists, 1) > 0
    GROUP BY t.artists[1]
  ),
  mood_plays AS (
    SELECT pe.track_id,
      COUNT(*) FILTER (WHERE
        CASE WHEN v_wrap
          THEN extract(hour from pe.played_at at time zone 'Europe/Istanbul') >= v_saat_min
            OR extract(hour from pe.played_at at time zone 'Europe/Istanbul') <= v_saat_max
          ELSE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN v_saat_min AND v_saat_max
        END
      )::bigint AS mood_calma,
      count(*)::bigint AS toplam_calma,
      avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
    FROM play_events pe JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  zengin AS (
    SELECT mp.track_id,
      coalesce(pe.energy_character, ae.energy_character) AS enerji,
      public.mood_kanonik_etiketler(
        coalesce(pe.moods, ae.moods, '{}') || coalesce(pe.vibe, ae.vibe, '{}')) AS kanonik,
      coalesce(pe.language, ae.language) AS dil,
      coalesce(pe.confidence_score, ae.confidence_score) AS guven,
      (pe.item_id IS NOT NULL OR ae.item_id IS NOT NULL) AS var
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN public.catalog_ai_enrichment pe
      ON pe.item_type = 'track' AND pe.item_id = public.catalog_item_id('track', t.spotify_id)
    LEFT JOIN public.catalog_ai_enrichment ae
      ON ae.item_type = 'artist' AND array_length(t.artists, 1) > 0
     AND ae.item_id = public.catalog_item_id('artist', t.artists[1])
  ),
  puanli AS (
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        * (0.45 + 0.55 * (mp.mood_calma::numeric / greatest(mp.toplam_calma, 1)))
        -- 🔴 0332: sepet DOLUYSA veriden gelen tür sepeti, BOŞSA eski
        -- genre_mood_weight yolu. quiet_side/closer bugün boş yolda.
        * (CASE
             WHEN v_sepet_var THEN (CASE WHEN t.genres && v_sepet THEN 2.0 ELSE 0.8 END)
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN v_love THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'love')) FROM unnest(t.genres) AS g), 0)
             ELSE 0.8
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_no_limit THEN 1.0 + least(mp.mood_calma::numeric / 10.0, 1.0) ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
        * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
        * (CASE
             WHEN z.enerji IS NULL THEN 1.0
             WHEN z.enerji = ANY(v_tanim.energy_ideal) THEN 1.35
             ELSE 1.0
           END)
        * (1.0 + 0.18 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.pozitif_tags)), 1), 0), 3))
        * greatest(0.25, 1.0 - 0.28 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.negatif_tags)), 1), 0), 3))
        * (CASE WHEN coalesce(z.var, false) THEN 1.0 ELSE 0.6 END)
        * (CASE WHEN z.guven IS NOT NULL AND z.guven < 0.5 THEN 0.85 ELSE 1.0 END)
        * (CASE
             WHEN v_tanim.enstrumantal = 'none' THEN 1.0
             WHEN z.dil IS NULL THEN 1.0
             WHEN lower(z.dil) LIKE 'instrumental%' THEN 1.5
             ELSE 0.55
           END)
        -- 🔴 0326: kullanıcının ONAYLADIĞI parça. Pin DEĞİL — çarpan.
        * (CASE WHEN t.id = ANY(v_onay) THEN 1.45 ELSE 1.0 END)
        -- 🔴 0332: Efendim'in yazılı kuralı. Birden çok kural uyarsa
        -- EN GÜÇLÜSÜ (|karar| en büyük) uygulanır; çarpanlar çarpılmaz ki
        -- bir parçanın neden yükseldiği tek cümleyle açıklanabilsin.
        * (CASE (
             SELECT k.karar FROM kural k
             WHERE k.karar <> -2
               AND ((k.hedef_tur = 'artist' AND array_length(t.artists,1) > 0
                     AND lower(t.artists[1]) = k.hedef)
                 OR (k.hedef_tur = 'genre'  AND t.genres && array[k.hedef])
                 OR (k.hedef_tur = 'track'  AND k.hedef = t.id::text))
             ORDER BY abs(k.karar) DESC, k.karar ASC LIMIT 1)
           WHEN -1 THEN 0.45 WHEN 1 THEN 1.30 WHEN 2 THEN 1.70 ELSE 1.0 END)
      )::numeric, 2) AS score,
      (t.id = ANY(v_onay)) AS onayli,
      row_number() OVER (PARTITION BY t.artists[1]
        -- 🔴 0332: `t.id` SON ANAHTAR — ölçülmüş bir hatayı kapatıyor.
        -- Sanatçı tavanı (`artist_rn <= 3`) bugüne kadar YALNIZ mood_calma'ya
        -- göre sıralıyordu. Bir sanatçının 4+ parçası aynı mood_calma'ya
        -- sahipse hangi 3'ünün kalacağı PLAN BAĞIMLIYDI: gece_217'de aynı
        -- fonksiyon, aynı veri, aynı an — iki çağrı arasında 25 parça
        -- takas oluyordu (6LACK↔6LACK, Jacob Lee×2, Sleep Fruits×3...).
        -- Kullanıcı açısından liste "kendi kendine değişiyordu"; bizim
        -- açımızdan hiçbir ölçüm güvenilir değildi, çünkü her karşılaştırma
        -- bu gürültüyü de içeriyordu.
        ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, mp.mood_calma DESC, t.id) AS artist_rn
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN zengin z ON z.track_id = mp.track_id
    LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
    WHERE mp.mood_calma > 0
      AND NOT (t.id = ANY(v_gizli))
      -- Onaylanmış parça enerji filtresinden MUAF: kullanıcının açık kararı
      -- bizim etiketimizden üstündür (etiket yanlış olabilir, onay olamaz).
      AND (NOT v_enerji_kisit OR z.enerji IS NULL OR z.enerji = ANY(v_tanim.energy_allow)
           OR t.id = ANY(v_onay))
      -- 🔴 0332: yasak tür. Onay bunu ezer (onay parça bazlı, tür geneldir).
      AND (coalesce(array_length(v_negatif,1),0) = 0
           OR t.genres IS NULL
           OR NOT (t.genres && v_negatif)
           OR t.id = ANY(v_onay))
      -- 🔴 0332: mood_kural vetosu (-2). Onayı DA ezer — veto Efendim'in
      -- taze ve açık beyanı, onay ise eski paketten geriye dönük türetildi.
      AND NOT EXISTS (
        SELECT 1 FROM kural k
        WHERE k.karar = -2
          AND ((k.hedef_tur = 'artist' AND array_length(t.artists,1) > 0
                AND lower(t.artists[1]) = k.hedef)
            OR (k.hedef_tur = 'genre'  AND t.genres && array[k.hedef])
            OR (k.hedef_tur = 'track'  AND k.hedef = t.id::text)))
      AND (
        (v_sepet_var AND t.genres && v_sepet)
        OR (NOT v_sepet_var AND v_sad
            AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (NOT v_sepet_var AND v_love
            AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'love') > 0))
        OR (z.kanonik && v_tanim.pozitif_tags)
        OR t.id = ANY(v_onay)
      )
  )
  , siralanmis AS (
    SELECT p.*,
      CASE WHEN p.onayli
           THEN row_number() OVER (PARTITION BY p.onayli ORDER BY p.score DESC)
           END AS onay_rn
    FROM puanli p
    -- Sanatçı başına tavan onaylanan parçaya İŞLEMEZ.
    WHERE p.artist_rn <= 3 OR p.onayli
  )
  SELECT s.id, s.title, s.sanatci, s.album, s.image_url, s.mood_calma, s.score, s.spotify_id
  FROM siralanmis s
  ORDER BY
    (CASE WHEN s.onay_rn IS NOT NULL
            AND s.onay_rn <= ceil(GREATEST(p_limit, 1) * 0.7) THEN 0 ELSE 1 END),
    -- `s.id` son anahtar: berabere puanlarda kesim çizgisi artık kura
    -- çekmiyor. Aynı veriyle aynı liste — ölçümün ön şartı.
    s.score DESC, s.id
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0332 — Tür sepeti mood_definitions.pozitif_genres''ten okunur (sabit '
  'IF/ELSIF dizileri kalktı), negatif_genres sert filtre, mood_kural veto ve '
  'çarpan olarak uygulanır. Bu migration DAVRANIŞI DEĞİŞTİRMEZ: sepetler '
  'birebir kopyalandı, mood_kural boş. Davranış 0333''te veriyle değişir.';

-- ── 4) mood_definition_for_key — yeni sütunlar TS tarafına da gitsin ─────
DROP FUNCTION IF EXISTS public.mood_definition_for_key(text);
CREATE FUNCTION public.mood_definition_for_key(p_mood_key text)
RETURNS TABLE (
  mood_key       text,
  kimlik         text,
  olmali         text,
  olmamali       text,
  energy_allow   text[],
  energy_ideal   text[],
  pozitif_tags   text[],
  negatif_tags   text[],
  enstrumantal   text,
  pozitif_genres text[],
  negatif_genres text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.mood_key, d.kimlik, d.olmali, d.olmamali,
         d.energy_allow, d.energy_ideal, d.pozitif_tags, d.negatif_tags,
         d.enstrumantal, d.pozitif_genres, d.negatif_genres
  FROM public.mood_definitions d
  WHERE d.mood_key = p_mood_key;
$$;

GRANT EXECUTE ON FUNCTION public.mood_definition_for_key(text) TO authenticated, service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — refactor GERÇEKTEN davranışı korudu mu?
--
-- İddia: taşıma hiçbir mood'un havuzuna parça sokmadı / havuzdan çıkarmadı.
--
-- ⚠ NÖBETÇİ ÜÇ KEZ DÜŞTÜ; ÜÇÜNCÜSÜ GERÇEK BİR HATA BULDU:
--   1) (track_id, sıra) → gece_217'de 46 sapma. Sebep: berabere puanlarda
--      tek takas sonraki bütün pozisyonları kaydırıyor.
--   2) İlk 50'nin parça kümesi → gece_217'de 6. Sebep: beraberlik tam
--      kesim çizgisinde (50. sıra 1.29, 51. sıra 1.28).
--   3) Tüm havuz (limit 400) → gece_217'de 50, locked_in'de 34, toplam 112
--      parça; ama FARKLI PUAN 0. Sapan parçalar dökülünce sebep göründü:
--      hepsi AYNI SANATÇININ başka bir parçasıyla takas olmuştu
--      (6LACK↔6LACK, Jacob Lee×2, Sleep Fruits Music×3...).
--      Sanatçı tavanı `ORDER BY onayli DESC, mood_calma DESC` ile
--      sıralanıyordu; bir sanatçının 4+ parçası aynı mood_calma'ya sahipse
--      hangi 3'ünün kalacağı PLAN BAĞIMLIYDI. Kontrol deneyi (eski
--      fonksiyon kendisiyle, aynı işlemde) 0 fark verdi — yani sapma
--      refactor'den değil, tavanın kurasından geliyordu.
--   ÇÖZÜM: `t.id` son sıralama anahtarı olarak eklendi (yukarıda). Artık
--   fonksiyon belirli. Bu, bugünkü listeyi BİR KEZ değiştirir; bu yüzden
--   nöbetçi tavan takasından ETKİLENMEYEN iki değişmezi denetler:
--     • havuz boyutu (filtre değiştiyse değişir)
--     • mood × sanatçı başına parça sayısı (takas bunu korur, filtre bozar)
--   Ayrıca fonksiyonun artık kendini tekrarladığı DOĞRUDAN test edilir.
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_mood text;
  v_fark int;
  v_boy_once int;
  v_boy_sonra int;
  v_toplam_fark int := 0;
  v_satir int;
BEGIN
  SELECT count(*) INTO v_satir FROM _0332_once;
  IF v_satir = 0 THEN
    RAISE NOTICE '0332 nobetci ATLANDI: fotograf bos (gercek kullanici yok)';
    RETURN;
  END IF;

  SELECT pe.user_id INTO v_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  FOR v_mood IN SELECT mood_key FROM public.mood_definitions ORDER BY mood_key LOOP
    -- (a) Havuz boyutu: tavan takası boyutu korur, filtre değişikliği bozar.
    SELECT count(*) INTO v_boy_once FROM _0332_once o WHERE o.mood_key = v_mood;
    SELECT count(*) INTO v_boy_sonra FROM public.mood_playlist(v_user, v_mood, 100000);

    -- (b) SANATÇI DAĞILIMI — parça kümesi DEĞİL, bilinçli.
    --     Limit kalksa bile sanatçı tavanı (`artist_rn <= 3`) bir LİMİT değil
    --     bir FİLTRE: her sanatçıdan 3 parça geçiriyor. `t.id` tie-break'i
    --     hangi 3'ünün geçtiğini bir kez değiştirir (kura yerine kural),
    --     ama KAÇ parçanın geçtiğini değiştiremez. Ölçüldü: parça kümesi
    --     karşılaştırması 12 mood'da 528 sapma verirken havuz boyutları
    --     12/12 birebir aynıydı (2124→2124, 346→346, ...) — yani sapmanın
    --     tamamı takastan, filtreden değil.
    --     Bir tür/veto filtresi gerçekten bir parça elerse o sanatçının
    --     sayısı düşer ve burada YAKALANIR.
    WITH sonra AS (
      SELECT m.artist_name AS sanatci, count(*) AS n
      FROM public.mood_playlist(v_user, v_mood, 100000) m GROUP BY 1
    ),
    once AS (
      SELECT o.sanatci, count(*) AS n FROM _0332_once o
      WHERE o.mood_key = v_mood GROUP BY 1
    )
    SELECT count(*) INTO v_fark FROM (
      (SELECT sanatci, n FROM once EXCEPT SELECT sanatci, n FROM sonra)
      UNION ALL
      (SELECT sanatci, n FROM sonra EXCEPT SELECT sanatci, n FROM once)
    ) d;

    IF v_fark > 0 OR v_boy_once IS DISTINCT FROM v_boy_sonra THEN
      RAISE WARNING '0332 SAPMA: mood=% sanatci dagilimi farki=% havuz %→%',
        v_mood, v_fark, v_boy_once, v_boy_sonra;
      v_toplam_fark := v_toplam_fark + v_fark
                     + abs(coalesce(v_boy_sonra,0) - coalesce(v_boy_once,0));
    END IF;
  END LOOP;

  IF v_toplam_fark > 0 THEN
    RAISE EXCEPTION '0332 KIRIK: refactor havuzu GERCEKTEN degistirdi (% sapma). '
                    'Bu migration yalniz tasima olmaliydi — PRODUCTION''A ALINAMAZ',
                    v_toplam_fark;
  END IF;

  RAISE NOTICE '0332 nobetci (1/2) gecti: 12 mood, % havuz satiri — havuz boyutu '
               've sanatci dagilimi BIRE BIR ayni. Filtre degismedi.', v_satir;

  -- (c) BELIRLILIK — ve bu testin limiti 50, yani PRODUCTION'IN KENDİSİ.
  --     Kesim çizgisindeki beraberlik en çok burada acıtıyordu.
  --     Aynı çağrı iki FARKLI sorgu şeklinde (geçici tablo / CTE); sıra
  --     dahil aynı olmak ZORUNDA. `t.id` tie-break'i öncesinde bu test
  --     gece_217'de 50 satır fark veriyordu.
  FOR v_mood IN SELECT mood_key FROM public.mood_definitions ORDER BY mood_key LOOP
    CREATE TEMP TABLE _0332_a ON COMMIT DROP AS
      SELECT m.track_id, row_number() OVER () AS sira
      FROM public.mood_playlist(v_user, v_mood, 50) m;

    WITH b AS (
      SELECT m.track_id, row_number() OVER () AS sira
      FROM public.mood_playlist(v_user, v_mood, 50) m
    )
    SELECT count(*) INTO v_fark FROM (
      (SELECT track_id, sira FROM _0332_a EXCEPT ALL SELECT track_id, sira FROM b)
      UNION ALL
      (SELECT track_id, sira FROM b EXCEPT ALL SELECT track_id, sira FROM _0332_a)
    ) d;

    DROP TABLE _0332_a;

    IF v_fark > 0 THEN
      RAISE EXCEPTION '0332 KIRIK: mood=% hala BELIRSIZ — ayni veriyle iki cagri '
                      '% satir farkli. Tie-break yetmemis.', v_mood, v_fark;
    END IF;
  END LOOP;

  RAISE NOTICE '0332 nobetci (2/2) gecti: 12 mood, siralama dahil TEKRARLANABILIR.';
END;
$$;
