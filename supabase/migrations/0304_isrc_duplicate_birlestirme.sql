-- ============================================================
-- 0304_isrc_duplicate_birlestirme.sql
-- BUG (Efendim gözlemi 2026-09-17): Palaye Royale — "Songs For Sadness"
-- 5 şarkılık albüm, albüm detay sayfasında 12 satır olarak görünüyordu, her
-- şarkının dinleme sayısı birden fazla satıra bölünmüştü.
--
-- KÖK NEDEN: Spotify aynı ses kaydını (single sürüm + sonradan albüme eklenen
-- AYNI kayıt) FARKLI `spotify_id`lerle sunuyor — ISRC (ses kaydının evrensel
-- kimliği) ikisinde de AYNI. Rosso'nun üç canlı senkron yolu (recently-played,
-- playlist tazeleme, beğenilenler) VE Deezer ISRC dolgu RPC'si
-- (`apply_catalog_backfill`) yalnızca `spotify_id`'ye göre çalışıyordu —
-- aynı şarkı farklı `spotify_id` ile karşılaşınca YENİ bir `tracks` satırı
-- açılıyor, dinleme geçmişi o kadar parçaya bölünüyordu. Canlı ölçüldü:
-- KATALOG GENELİNDE 2.745 duplicate ISRC grubu, 3.227 fazladan satır.
--
-- ÇÖZÜM (bu migration, DB tarafı):
--   1) `merge_track_into(loser, canonical)` — paylaşılan birleştirme
--      fonksiyonu: play_events + playlist_tracks'i kanonik UUID'ye taşır,
--      fazlalık satırı siler. (Web tarafı önleme — yeni duplicate açılmasın
--      diye — ayrı bir commit'te: resolve-track.ts artık ISRC'ye de bakıyor.)
--   2) `apply_catalog_backfill` artık ISRC yazdıktan SONRA aynı ISRC'yi
--      paylaşan satırları birleştiriyor — Deezer dolgusu bundan sonra yeni
--      duplicate biriktirmeyecek.
--   3) Mevcut 2.745 grubu TEK SEFERLİK birleştirildi (aşağıdaki DO bloğu).
--
-- GÜVENLİK: `tracks.id`'ye FK ile bağlı yalnızca `play_events` ve
-- `playlist_tracks` (canlı şema doğrulandı) — ikisi de bu migration'da
-- taşınıyor. Kanonik seçimi: en çok play_events'i olan satır (kullanıcının
-- dinleme kimliğini koru), eşitlikte en eski `created_at`.
-- ============================================================

CREATE OR REPLACE FUNCTION public.merge_track_into(p_loser_id uuid, p_canonical_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_loser_id = p_canonical_id THEN
    RETURN;
  END IF;

  -- play_events: UNIQUE(user_id, played_at, track_id) var — aynı anda hem
  -- loser hem kanonik için (aynı kullanıcı, aynı saniye) satır varsa
  -- (gerçek bir çakışma, iki kez loglanmış aynı çalma) loser'ı sil, aksi
  -- halde taşı.
  DELETE FROM public.play_events pe_loser
   WHERE pe_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.play_events pe_win
       WHERE pe_win.user_id    = pe_loser.user_id
         AND pe_win.played_at  = pe_loser.played_at
         AND pe_win.track_id   = p_canonical_id
     );

  UPDATE public.play_events
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  -- playlist_tracks: PK (playlist_id, track_id) — aynı playlist'te kanonik
  -- ZATEN varsa çakışan loser satırını sil, yoksa taşı.
  DELETE FROM public.playlist_tracks pt_loser
   WHERE pt_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.playlist_tracks pt_win
       WHERE pt_win.playlist_id = pt_loser.playlist_id
         AND pt_win.track_id = p_canonical_id
     );

  UPDATE public.playlist_tracks
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  -- Kanonik satırda eksik olan metadata'yı loser'dan tamamla (kaybetme).
  UPDATE public.tracks c
     SET image_url    = COALESCE(c.image_url, l.image_url),
         album        = COALESCE(c.album, l.album),
         genres       = COALESCE(c.genres, l.genres),
         release_year = COALESCE(c.release_year, l.release_year)
    FROM public.tracks l
   WHERE c.id = p_canonical_id AND l.id = p_loser_id;

  DELETE FROM public.tracks WHERE id = p_loser_id;
END;
$$;

-- ── apply_catalog_backfill: ISRC yazdıktan SONRA aynı ISRC grubunu birleştir ──
CREATE OR REPLACE FUNCTION public.apply_catalog_backfill(p_rows jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_count int;
  v_isrc text;
  v_canonical uuid;
  v_loser uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  with src as (
    select
      (r->>'spotify_id')::text    as spotify_id,
      nullif(r->>'isrc', '')      as isrc,
      (r->>'duration_ms')::int    as duration_ms,
      nullif(r->>'album', '')     as album,
      (r->>'release_year')::int   as release_year
    from jsonb_array_elements(p_rows) as r
    where (r->>'spotify_id') is not null
  )
  update public.tracks t
     set isrc         = coalesce(src.isrc, t.isrc),
         duration_ms  = coalesce(src.duration_ms, t.duration_ms),
         album        = coalesce(src.album, t.album),
         release_year = coalesce(src.release_year, t.release_year),
         catalog_backfill_at = now(),
         updated_at   = now()
    from src
   where t.spotify_id = src.spotify_id;

  get diagnostics v_count = row_count;

  -- Az önce yazılan ISRC'lerden hangileri artık BAŞKA bir satırla çakışıyor —
  -- varsa birleştir (en çok play_events'i olan kanonik kalır).
  FOR v_isrc IN
    SELECT DISTINCT nullif(r->>'isrc', '')
    FROM jsonb_array_elements(p_rows) AS r
    WHERE nullif(r->>'isrc', '') IS NOT NULL
  LOOP
    IF (SELECT count(*) FROM public.tracks WHERE isrc = v_isrc) > 1 THEN
      SELECT t.id INTO v_canonical
      FROM public.tracks t
      WHERE t.isrc = v_isrc
      ORDER BY (SELECT count(*) FROM public.play_events pe WHERE pe.track_id = t.id) DESC,
               t.created_at ASC
      LIMIT 1;

      FOR v_loser IN SELECT id FROM public.tracks WHERE isrc = v_isrc AND id <> v_canonical LOOP
        PERFORM public.merge_track_into(v_loser, v_canonical);
      END LOOP;
    END IF;
  END LOOP;

  return v_count;
end;
$function$;

-- ── Tek seferlik geriye dönük temizlik: mevcut 2.745 duplicate ISRC grubu ──
DO $$
DECLARE
  r RECORD;
  v_canonical uuid;
  v_loser uuid;
  v_gruplar integer := 0;
BEGIN
  FOR r IN
    SELECT isrc FROM public.tracks WHERE isrc IS NOT NULL GROUP BY isrc HAVING count(*) > 1
  LOOP
    SELECT t.id INTO v_canonical
    FROM public.tracks t
    WHERE t.isrc = r.isrc
    ORDER BY (SELECT count(*) FROM public.play_events pe WHERE pe.track_id = t.id) DESC,
             t.created_at ASC
    LIMIT 1;

    FOR v_loser IN SELECT id FROM public.tracks WHERE isrc = r.isrc AND id <> v_canonical LOOP
      PERFORM public.merge_track_into(v_loser, v_canonical);
    END LOOP;
    v_gruplar := v_gruplar + 1;
  END LOOP;

  RAISE NOTICE '0304 OK — % ISRC grubu birlestirildi', v_gruplar;
END $$;

-- ── Nöbetçi: birleştirme sonrası hiç duplicate ISRC kalmamalı ──
DO $$
DECLARE v_kalan integer;
BEGIN
  SELECT count(*) INTO v_kalan
  FROM (SELECT isrc FROM public.tracks WHERE isrc IS NOT NULL GROUP BY isrc HAVING count(*) > 1) x;
  IF v_kalan > 0 THEN
    RAISE EXCEPTION '0304: birlestirme sonrasi hala % duplicate ISRC grubu var', v_kalan;
  END IF;
END $$;
