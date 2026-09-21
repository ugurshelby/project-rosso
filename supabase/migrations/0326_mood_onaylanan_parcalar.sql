-- ═══════════════════════════════════════════════════════════════════════════
-- 0326 — Kullanıcının ONAYLADIĞI parçalar: pozitif geri bildirim sinyali
--
-- 🔴 EKSİK OLAN YARIM: bugüne kadar Rosso yalnız NEGATİF sinyali saklıyordu
-- (`hidden_track_ids`). Kullanıcı 50 parçalık bir listeyi elle temizlediğinde
-- aslında İKİ şey söylüyor: "bunlar gitsin" VE "bunlar kalsın". İkincisi
-- hiçbir yere yazılmıyordu; ertesi gün liste yeniden üretilirken tutulan
-- parçaların özel bir ayrıcalığı olmuyordu.
--
-- ÖLÇÜLDÜ (2026-09-20, 0325 uygulandıktan sonra): havuz 4 kat genişleyince
-- (ör. locked_in 95 → 395) skor sıralaması değişti ve kullanıcının TUTTUĞU
-- 157 parçanın ilk 50'de kalan sayısı 116'dan 83'e düştü. Havuzun genişlemesi
-- doğru bir düzeltmeydi; ama onaylanmış parçanın listeden düşmesi kullanıcı
-- açısından saf kayıptır — temizlediği liste ertesi gün yeniden bozulur.
--
-- ÇÖZÜM: onay açıkça saklanır ve skorda ödüllendirilir (hard pin DEĞİL —
-- ×1,45 çarpan; parça yine de enerji/etiket filtrelerinden geçmek zorunda,
-- ve zamanla dinleme değişirse yerini bırakabilir).
--
-- GERİYE DÖNÜK DOLDURMA: bugünkü durum zaten mükemmel bir etiket kümesi —
-- paket 02:30'da yazıldı, kullanıcı 08:25-08:33'te temizledi. Yani
-- `mood_pkg.payload − hidden_track_ids` = "kullanıcının onayladığı".
-- Bu bir kereye mahsus doldurma o veriyi kurtarır.
--
-- Geri alınabilirlik: kolon eklemesi (veri silinmiyor), fonksiyonlar
-- CREATE OR REPLACE.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.mood_workspace
  ADD COLUMN IF NOT EXISTS approved_track_ids uuid[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.mood_workspace.approved_track_ids IS
  '0326 — Kullanıcının bir temizlik turunda LİSTEDE BIRAKTIĞI parçalar. '
  'hidden_track_ids''in pozitif ikizi. Hard pin değil: mood_playlist skorunda '
  'çarpan olarak kullanılır ve hidden''a giren parça buradan düşer.';

-- ── 1) Geriye dönük doldurma (bir kereye mahsus, idempotent) ──────────────
-- Yalnız kullanıcının GERÇEKTEN temizlik yaptığı (hidden dolu) mood'lar için.
-- Zaten dolu olan satırlara dokunulmaz.
UPDATE public.mood_workspace w
SET approved_track_ids = sub.kalanlar
FROM (
  SELECT p.user_id, p.mood_key,
         ARRAY(
           SELECT DISTINCT (e->>'track_id')::uuid
           FROM jsonb_array_elements(p.payload) e
           WHERE e->>'track_id' IS NOT NULL
             AND NOT ((e->>'track_id')::uuid = ANY(coalesce(w2.hidden_track_ids, '{}'::uuid[])))
         ) AS kalanlar
  FROM public.mood_pkg p
  JOIN public.mood_workspace w2 ON w2.user_id = p.user_id AND w2.mood_key = p.mood_key
  WHERE array_length(w2.hidden_track_ids, 1) > 0
) sub
WHERE w.user_id = sub.user_id
  AND w.mood_key = sub.mood_key
  AND array_length(w.approved_track_ids, 1) IS NULL
  AND array_length(sub.kalanlar, 1) > 0;

-- ── 2) Yazma ucu: gizlerken onayı da kaydet ───────────────────────────────
/**
 * Kullanıcı listeyi temizlediğinde İKİ sinyali birden yazar:
 *   hidden   = gönderilen tam liste (eskisi gibi)
 *   approved = (önceki onaylar ∪ şu anki paket) − yeni hidden
 *
 * Birleşim ALINIYOR çünkü kullanıcı listeyi birden fazla turda temizleyebilir;
 * ilk turda onayladığı bir parça ikinci turda paketten çıkmış olsa bile onayı
 * geçerlidir. Fark ALINIYOR çünkü bir parçayı sonradan çıkarmak, önceki
 * sessiz onayı iptal eder — onay ile gizleme aynı anda doğru olamaz.
 */
CREATE OR REPLACE FUNCTION public.set_mood_hidden_tracks(
  p_mood_key text,
  p_hidden   uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user     uuid := (SELECT auth.uid());
  v_hidden   uuid[] := coalesce(p_hidden, '{}'::uuid[]);
  v_paket    uuid[];
  v_onceki   uuid[];
  v_onay     uuid[];
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT ARRAY(
    SELECT DISTINCT (e->>'track_id')::uuid
    FROM public.mood_pkg p, jsonb_array_elements(p.payload) e
    WHERE p.user_id = v_user AND p.mood_key = p_mood_key AND e->>'track_id' IS NOT NULL
  ) INTO v_paket;

  SELECT coalesce(approved_track_ids, '{}'::uuid[]) INTO v_onceki
  FROM public.mood_workspace
  WHERE user_id = v_user AND mood_key = p_mood_key;

  SELECT ARRAY(
    SELECT DISTINCT x FROM unnest(coalesce(v_onceki, '{}'::uuid[]) || coalesce(v_paket, '{}'::uuid[])) AS x
    WHERE NOT (x = ANY(v_hidden))
  ) INTO v_onay;

  INSERT INTO public.mood_workspace (user_id, mood_key, hidden_track_ids, approved_track_ids, updated_at)
  VALUES (v_user, p_mood_key, v_hidden, coalesce(v_onay, '{}'::uuid[]), now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET hidden_track_ids   = excluded.hidden_track_ids,
        approved_track_ids = excluded.approved_track_ids,
        updated_at         = now();
END;
$$;

COMMENT ON FUNCTION public.set_mood_hidden_tracks(text, uuid[]) IS
  '0326 — Gizleme yazarken ONAYI da türetir: (önceki onay ∪ şu anki paket) − hidden.';

-- ── 3) get_mood_workspace — onay listesini de döndür ──────────────────────
DROP FUNCTION IF EXISTS public.get_mood_workspace(text);

CREATE FUNCTION public.get_mood_workspace(p_mood_key text)
RETURNS TABLE (
  hidden_track_ids     uuid[],
  approved_track_ids   uuid[],
  exported_at          timestamptz,
  exported_playlist_id text,
  weekly_sync_enabled  boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    coalesce(w.hidden_track_ids, '{}'::uuid[]),
    coalesce(w.approved_track_ids, '{}'::uuid[]),
    w.exported_at,
    w.exported_playlist_id,
    coalesce(w.weekly_sync_enabled, false)
  FROM (SELECT (SELECT auth.uid()) AS uid) me
  LEFT JOIN public.mood_workspace w
    ON w.user_id = me.uid AND w.mood_key = p_mood_key;
$$;

GRANT EXECUTE ON FUNCTION public.get_mood_workspace(text) TO authenticated;

COMMENT ON FUNCTION public.get_mood_workspace(text) IS
  '0326 — approved_track_ids de dönüyor. LEFT JOIN korunuyor: kayıt yoksa '
  'çağıran tarafın ayrıca "var mı" kontrolü yapması gerekmesin.';

-- ── 4) Onaylanan parçaları okuma ucu (cron/AI context için) ───────────────
CREATE OR REPLACE FUNCTION public.mood_approved_tracks(p_user_id uuid, p_mood_key text)
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT w.approved_track_ids FROM public.mood_workspace w
     WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key), '{}'::uuid[]);
$$;

REVOKE EXECUTE ON FUNCTION public.mood_approved_tracks(uuid, text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.mood_approved_tracks(uuid, text) TO service_role;

-- ── 5) mood_playlist — onay çarpanı skora giriyor ─────────────────────────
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
  v_genres text[]; v_min_sure int := 0;
  v_sad boolean := false; v_love boolean := false; v_no_limit boolean := false;
  v_your_day boolean := false;
  v_gizli uuid[];
  v_onay uuid[];
  v_tanim public.mood_definitions%ROWTYPE;
  v_enerji_kisit boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_tanim FROM public.mood_definitions WHERE mood_key = p_mood_key;
  v_enerji_kisit := v_tanim.mood_key IS NOT NULL AND array_length(v_tanim.energy_allow, 1) > 0;

  SELECT coalesce(hidden_track_ids, '{}'::uuid[]), coalesce(approved_track_ids, '{}'::uuid[])
    INTO v_gizli, v_onay
  FROM public.mood_workspace WHERE user_id = p_user_id AND mood_key = p_mood_key;
  v_gizli := coalesce(v_gizli, '{}'::uuid[]);
  v_onay  := coalesce(v_onay, '{}'::uuid[]);

  IF p_mood_key = 'quiet_side' THEN
    v_saat_min := 0; v_saat_max := 23; v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal'];
  ELSIF p_mood_key = 'locked_in' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop'];
  ELSIF p_mood_key = 'no_limit' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap'];
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    v_saat_min := 0; v_saat_max := 23; v_love := true;
  ELSIF p_mood_key = 'miles_away' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['cinematic','atmospheric','post-rock','synthwave','indie rock','alternative rock','downtempo','ambient'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gece_217' THEN
    v_saat_min := 1; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','singer-songwriter','folk'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'first_light' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'daylight' THEN
    v_saat_min := 11; v_saat_max := 17;
    v_genres := array['pop','indie pop','dance','funk','disco','r&b','indie rock'];
  ELSIF p_mood_key = 'dusk' THEN
    v_saat_min := 17; v_saat_max := 21;
    v_genres := array['synthwave','indie rock','r&b','melodic','downtempo','soul'];
  ELSIF p_mood_key = 'nocturne' THEN
    v_saat_min := 21; v_saat_max := 5; v_wrap := true;
    v_genres := array['ambient','synthwave','indie rock','r&b','dream pop','downtempo','electronic','alternative'];
  ELSIF p_mood_key = 'your_day' THEN
    v_your_day := true;
  ELSE
    RETURN;
  END IF;

  IF v_your_day THEN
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
          ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, b.toplam_skor DESC) AS artist_rn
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
      s.toplam_skor DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  RETURN QUERY
  WITH v_ads AS (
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
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN v_love THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'love')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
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
      )::numeric, 2) AS score,
      (t.id = ANY(v_onay)) AS onayli,
      row_number() OVER (PARTITION BY t.artists[1]
        ORDER BY (CASE WHEN t.id = ANY(v_onay) THEN 1 ELSE 0 END) DESC, mp.mood_calma DESC) AS artist_rn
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
      AND (
        (v_sad AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (v_love AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'love') > 0))
        OR (NOT v_sad AND NOT v_love AND t.genres && v_genres)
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
    -- Sanatçı başına tavan onaylanan parçaya İŞLEMEZ: tavanın amacı bizim
    -- kendi skorumuzun tek sanatçıya saplanmasını engellemek; kullanıcının
    -- açıkça bıraktığı parçayı elemek değil.
    WHERE p.artist_rn <= 3 OR p.onayli
  )
  SELECT s.id, s.title, s.sanatci, s.album, s.image_url, s.mood_calma, s.score, s.spotify_id
  FROM siralanmis s
  /*
   * 🔴 ONAY ÖNCELİĞİ — ama listenin %30'u HER ZAMAN taze kalır.
   *
   * ÖLÇÜLDÜ (2026-09-20): salt çarpan (×1,45) yetmedi. `closer`da kullanıcının
   * onayladığı 45 parçanın yalnız 32'si ilk 50'ye giriyordu, çünkü skorun
   * `ln(1+mood_calma)` bileşeni tek başına ~5,7 kat aralık üretiyor; hiçbir
   * makul çarpan onu aşamaz. Onay bu yüzden SIRALAMA KADEMESİ oldu.
   *
   * Tavan (hedefin %70'i) bilinçli: kullanıcının temizlediği liste ertesi gün
   * bozulmasın AMA tamamen de DONMASIN. Daily Picks'in (dusk/nocturne/...)
   * her gün tazelenme sözü, onay verisi biriktikçe geçersizleşmemeli.
   */
  ORDER BY
    (CASE WHEN s.onay_rn IS NOT NULL
            AND s.onay_rn <= ceil(GREATEST(p_limit, 1) * 0.7) THEN 0 ELSE 1 END),
    s.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0326 — 0325''e ek olarak approved_track_ids çarpanı (×1,45), onaylanan '
  'parçaların enerji/tür kapısından ve sanatçı tavanından muafiyeti. '
  'Kullanıcı kararı > bizim etiketimiz.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — onay gerçekten dolduruldu mu ve ilk 50'ye geri döndü mü?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_key text;
  v_keys text[] := ARRAY['quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217'];
  v_onay int; v_ilk50 int; v_toplam_onay int := 0; v_toplam_ilk50 int := 0;
  v_gizli_sizinti int;
BEGIN
  SELECT w.user_id INTO v_user FROM public.mood_workspace w
  WHERE array_length(w.approved_track_ids, 1) > 0 LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0326 nobetci ATLANDI: onay verisi olan kullanici yok';
    RETURN;
  END IF;

  FOREACH v_key IN ARRAY v_keys LOOP
    SELECT coalesce(array_length(w.approved_track_ids, 1), 0) INTO v_onay
    FROM public.mood_workspace w WHERE w.user_id = v_user AND w.mood_key = v_key;
    v_onay := coalesce(v_onay, 0);

    SELECT count(*) INTO v_ilk50
    FROM public.mood_playlist(v_user, v_key, 50) m
    WHERE m.track_id = ANY(public.mood_approved_tracks(v_user, v_key));

    SELECT count(*) INTO v_gizli_sizinti
    FROM public.mood_playlist(v_user, v_key, 50) m
    WHERE m.track_id = ANY(
      coalesce((SELECT w.hidden_track_ids FROM public.mood_workspace w
                WHERE w.user_id = v_user AND w.mood_key = v_key), '{}'::uuid[]));

    IF v_gizli_sizinti > 0 THEN
      RAISE EXCEPTION '0326 KIRIK: mood=% cikarilan % parca geri geldi', v_key, v_gizli_sizinti;
    END IF;

    v_toplam_onay := v_toplam_onay + v_onay;
    v_toplam_ilk50 := v_toplam_ilk50 + v_ilk50;
    RAISE NOTICE '0326 nobetci: mood=% onay=% ilk50de=%', v_key, v_onay, v_ilk50;
  END LOOP;

  IF v_toplam_onay = 0 THEN
    RAISE EXCEPTION '0326 KIRIK: geriye donuk doldurma hic satir yazmadi';
  END IF;

  IF v_toplam_ilk50 * 100 < v_toplam_onay * 85 THEN
    RAISE EXCEPTION '0326 KIRIK: onaylanan %/% parca ilk 50''de (>=%%85 bekleniyordu)',
      v_toplam_ilk50, v_toplam_onay;
  END IF;

  RAISE NOTICE '0326 nobetci gecti: onaylanan %/% parca ilk 50''de', v_toplam_ilk50, v_toplam_onay;
END;
$$;
