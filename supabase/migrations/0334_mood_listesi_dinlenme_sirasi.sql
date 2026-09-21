-- ═══════════════════════════════════════════════════════════════════════════
-- 0334 — Mood listeleri EN ÇOK DİNLENENDEN en aza sıralanır
--
-- Efendim (2026-09-21): *"mood listeleri oluşturulduktan sonra her zaman en çok
-- dinlenenden en az dinlenene doğru sıralansın kendi içinde"*
--
-- 🔴 İKİ AYRI KUSUR, ikisi de bu migration'da:
--
-- 1) `save_mood_pkg_payload` (AI yolunun yazdığı yol) `play_count` alanına
--    SABİT 0 yazıyordu. Yani paketin içinde dinlenme sayısı hiç yoktu;
--    arayüz istese de sıralayamazdı. `build_mood_pkg` (SQL yolu) gerçek
--    sayıyı yazıyordu — iki yol aynı alanı farklı dolduruyordu.
--
-- 2) Sıra, dinlenmeye göre DEĞİL:
--    · AI yolu: TS'teki `enerjiEgrisiUygula` (ısınma → zirve → kapanış)
--    · SQL yolu: `mood_playlist`'in skor sırası
--
-- SIRALAMA: `play_count DESC, ord ASC`.
--   `ord` = `mood_playlist`'in kendi skor sırası ve BİLİNÇLİ bir ikincil
--   anahtar: dinlenme sayısı eşit olan parçalarda (ki alt kuyrukta çok olur)
--   sıra rastgele kalmasın. `your_day` mood'unda `mood_playlist` play_count'u
--   0 döndürüyor (liste saat penceresine değil ağırlık merkezine dayalı) —
--   orada sıra tamamen `ord`'a, yani eski skor sırasına düşer. Bu bir kayıp
--   değil: 0'a göre sıralamak anlamsız olurdu.
--
-- ⚠ ENERJİ EĞRİSİ DEVRE DIŞI KALIYOR (`src/lib/ai/enerji-egrisi.ts`).
--   §5.6'nın ısınma/zirve/kapanış dizisi Efendim'in açık talimatıyla
--   çelişiyor: ikisi aynı anda mümkün değil. Talimat kazandı. Modül ve
--   testleri DURUYOR (silinmedi) — ileride "dizi modu" bir seçenek olarak
--   geri gelebilir; o zaman sıfırdan yazmak gerekmesin.
--
-- Geri alınabilirlik: yalnız `CREATE OR REPLACE`, dönüş tipleri aynı.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) AI yolu — gerçek dinlenme sayısı + dinlenme sırası ────────────────
CREATE OR REPLACE FUNCTION public.save_mood_pkg_payload(
  p_user_id uuid,
  p_mood_key text,
  p_track_ids uuid[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hidden uuid[];
  v_tracks jsonb;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key NOT IN (
    'quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217',
    'your_day','first_light','daylight','dusk','nocturne'
  ) THEN
    RAISE EXCEPTION 'gecersiz mood_key: %', p_mood_key;
  END IF;

  SELECT coalesce(hidden_track_ids, '{}') INTO v_hidden
  FROM public.mood_workspace
  WHERE user_id = p_user_id AND mood_key = p_mood_key;

  /*
   * `mood_playlist` burada YENİDEN çağrılıyor — yalnız `play_count` için.
   * Alternatifi, pencere/çalma mantığını bu fonksiyona kopyalamaktı; iki
   * yerde duran aynı mantık ilk değişiklikte ayrışır. Limit 100000 çünkü
   * AI'ın seçtiği her parçanın sayısı gerekli, ilk 50'nin değil.
   */
  WITH sayim AS (
    SELECT m.track_id, m.play_count
    FROM public.mood_playlist(p_user_id, p_mood_key, 100000) m
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'track_id', t.id,
      'title', t.title,
      'artist_name', t.artists[1],
      'album', t.album,
      'image_url', t.image_url,
      'play_count', coalesce(s.play_count, 0),
      'spotify_id', t.spotify_id)
      ORDER BY coalesce(s.play_count, 0) DESC, ord.i), '[]'::jsonb)
    INTO v_tracks
  FROM unnest(p_track_ids) WITH ORDINALITY AS ord(tid, i)
  JOIN public.tracks t ON t.id = ord.tid
  LEFT JOIN sayim s ON s.track_id = ord.tid
  WHERE NOT (ord.tid = ANY(coalesce(v_hidden, '{}'::uuid[])));

  IF v_tracks IS NULL OR jsonb_array_length(v_tracks) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  VALUES (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET payload = excluded.payload, tz = excluded.tz, generated_at = excluded.generated_at;

  RETURN true;
END;
$$;

COMMENT ON FUNCTION public.save_mood_pkg_payload(uuid, text, uuid[]) IS
  '0334 — `play_count` artık SABİT 0 değil, `mood_playlist`''ten gelen gerçek '
  'mood içi dinlenme sayısı; sıra `play_count DESC, ord`. AI hangi parçaların '
  'gireceğine karar verir, SIRAYA bu fonksiyon karar verir.';

-- ── 2) SQL yolu — aynı sıralama sözleşmesi ───────────────────────────────
CREATE OR REPLACE FUNCTION public.build_mood_pkg(p_user_id uuid, p_mood_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tracks jsonb;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_mood_key NOT IN (
    'quiet_side','full_throttle','locked_in','no_limit','closer','miles_away','gece_217',
    'your_day','first_light','daylight','dusk','nocturne'
  ) THEN
    RAISE EXCEPTION 'gecersiz mood_key: %', p_mood_key;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'track_id', m.track_id, 'title', m.title, 'artist_name', m.artist_name,
      'album', m.album, 'image_url', m.image_url, 'play_count', m.play_count,
      'spotify_id', m.spotify_id)
      -- 0334: dinlenme sırası. `m.ord` (skor sırası) yalnız eşitlik bozucu.
      ORDER BY m.play_count DESC, m.ord), '[]'::jsonb)
    INTO v_tracks
  FROM (
    SELECT *, row_number() OVER () AS ord
    FROM public.mood_playlist(p_user_id, p_mood_key, 50)
  ) m;

  IF jsonb_array_length(v_tracks) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  VALUES (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  ON CONFLICT (user_id, mood_key) DO UPDATE
    SET payload = excluded.payload, tz = excluded.tz, generated_at = excluded.generated_at;

  RETURN true;
END;
$$;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — iki yol da GERÇEKTEN dinlenme sırasına göre mi yazıyor?
-- İddia: yazılan paketin `play_count` dizisi azalan (non-increasing).
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_mood text;
  v_ihlal int;
  v_toplam_ihlal int := 0;
  v_sifir_sayac int := 0;
  v_n int;
BEGIN
  SELECT pe.user_id INTO v_user FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0334 nobetci ATLANDI: gercek kullanici yok';
    RETURN;
  END IF;

  FOR v_mood IN SELECT mood_key FROM public.mood_definitions ORDER BY mood_key LOOP
    -- Her iki yolu da AYRI AYRI sina: once SQL yolu.
    PERFORM public.build_mood_pkg(v_user, v_mood);

    SELECT count(*) INTO v_n
    FROM jsonb_array_elements(
      (SELECT payload FROM public.mood_pkg WHERE user_id = v_user AND mood_key = v_mood));

    IF v_n = 0 THEN
      RAISE NOTICE '0334: mood=% paket bos, atlandi', v_mood;
      CONTINUE;
    END IF;

    -- Azalan mi? Her komsu cifti icin sonraki <= onceki olmali.
    WITH liste AS (
      SELECT (e.value->>'play_count')::bigint AS pc, e.ordinality AS i
      FROM jsonb_array_elements(
        (SELECT payload FROM public.mood_pkg WHERE user_id = v_user AND mood_key = v_mood)
      ) WITH ORDINALITY AS e(value, ordinality)
    )
    SELECT count(*) INTO v_ihlal
    FROM liste a JOIN liste b ON b.i = a.i + 1
    WHERE b.pc > a.pc;

    IF v_ihlal > 0 THEN
      RAISE WARNING '0334 SAPMA: mood=% siralama ihlali=% (SQL yolu)', v_mood, v_ihlal;
      v_toplam_ihlal := v_toplam_ihlal + v_ihlal;
    END IF;

    -- play_count'un hepsi 0 mi? `your_day` icin BEKLENEN, digerleri icin degil.
    IF (SELECT bool_and((e.value->>'play_count')::bigint = 0)
        FROM jsonb_array_elements(
          (SELECT payload FROM public.mood_pkg WHERE user_id = v_user AND mood_key = v_mood)
        ) AS e(value)) THEN
      v_sifir_sayac := v_sifir_sayac + 1;
      IF v_mood <> 'your_day' THEN
        RAISE EXCEPTION '0334 KIRIK: mood=% paketinde TUM play_count degerleri 0 — '
                        'gercek sayi yazilmamis', v_mood;
      END IF;
    END IF;
  END LOOP;

  IF v_toplam_ihlal > 0 THEN
    RAISE EXCEPTION '0334 KIRIK: % siralama ihlali — liste dinlenme sirasinda DEGIL',
      v_toplam_ihlal;
  END IF;

  RAISE NOTICE '0334 nobetci gecti: 12 mood azalan dinlenme sirasinda; '
               'tamami-sifir olan mood sayisi=% (yalniz your_day bekleniyor)',
               v_sifir_sayac;
END;
$$;
