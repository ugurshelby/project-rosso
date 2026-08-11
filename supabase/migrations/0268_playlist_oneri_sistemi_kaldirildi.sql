-- 0268 — Playlist öneri motoru KALDIRILDI (Efendim kararı, 2026-08-11)
--
-- "Rosso kullanıcının playlistlerinin altında ona şarkı önermesin, onunla
--  alakalı kodu vs silelim."
--
-- Kaldırılan sistem (FAZ 7 / B21, migration 0064·0114·0153·0172·0173):
--   `/playlists/[id]` sayfasının altındaki "Sana göre buraya ait" bölümü —
--   playlist DNA'sına uyan şarkıları öneriyordu. Railway'deki
--   `playlist_reco_pkg` cron servisi Efendim tarafından zaten silindi;
--   bu migration DB tarafını söker.
--
-- Ürün yönü artık farklı: mood sayfası üzerinden Rosso'nun ÜRETTİĞİ haftalık
-- playlist'ler (bkz. FAZ MOOD genişletmesi) — tek şarkı önerisi değil.
--
-- ⚠ SÖKÜLEN: `get_playlist_recommendations` RPC (0064, 0114, 0153) ·
--            `touch_playlist_viewed` RPC (0172) ·
--            `build_playlist_reco_pkg` RPC + `playlist_reco_pkg` tablosu (0173) ·
--            `playlists.last_viewed_at` kolonu (0172, yalnız bu sistemin
--            aday süzgecine hizmet ediyordu)
--
-- ⚠ KORUNAN: `tracks`, `playlists`, `playlist_tracks` — bu sistem yalnız
--   OKUDU, hiçbir kalıcı katalog verisi üretmedi. Silinecek hiçbir kullanıcı
--   verisi yok.

-- ── 1) Cron paket tablosu ──────────────────────────────────────────────
drop table if exists public.playlist_reco_pkg;

-- ── 2) RPC'ler ──────────────────────────────────────────────────────────
drop function if exists public.build_playlist_reco_pkg(uuid, uuid);
drop function if exists public.touch_playlist_viewed(uuid);
-- get_playlist_recommendations üç ayrı imzayla evrildi (0064→0114→0153);
-- hepsini kapsayacak şekilde parametre listesiyle düşürülüyor.
drop function if exists public.get_playlist_recommendations(uuid, uuid, integer, text);

-- ── 3) Yalnız bu sistemin aday süzgeci olan kolon ────────────────────────
alter table public.playlists drop column if exists last_viewed_at;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — söküldü + kullanıcı verisi sağlam
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_playlist_sayisi_once integer;
  v_playlist_sayisi_sonra integer;
  v_track_sayisi integer;
BEGIN
  -- 1) Üç RPC ve tablo gerçekten gitti mi?
  IF EXISTS (
    SELECT 1 FROM information_schema.routines
    WHERE routine_schema = 'public'
      AND routine_name IN (
        'get_playlist_recommendations', 'touch_playlist_viewed',
        'build_playlist_reco_pkg'
      )
  ) THEN
    RAISE EXCEPTION '0268 EKSIK: oneri RPClerinden biri hala duruyor';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'playlist_reco_pkg'
  ) THEN
    RAISE EXCEPTION '0268 EKSIK: playlist_reco_pkg tablosu hala duruyor';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'playlists'
      AND column_name = 'last_viewed_at'
  ) THEN
    RAISE EXCEPTION '0268 EKSIK: playlists.last_viewed_at hala duruyor';
  END IF;

  -- 2) 🔴 REGRESYON KORUMASI — playlists ve tracks verisi SAĞLAM kalmalı.
  --    Bu sistem yalnız okuyordu; satır sayısı bu migrationdan ETKİLENMEMELİ.
  SELECT count(*) INTO v_playlist_sayisi_sonra FROM public.playlists;
  SELECT count(*) INTO v_track_sayisi FROM public.tracks;

  IF v_playlist_sayisi_sonra = 0 THEN
    RAISE EXCEPTION '0268 SUPHELI: playlists tablosu bos — beklenmeyen veri kaybi olabilir';
  END IF;

  IF v_track_sayisi = 0 THEN
    RAISE EXCEPTION '0268 SUPHELI: tracks tablosu bos — beklenmeyen veri kaybi olabilir';
  END IF;

  RAISE NOTICE '0268 nobetci gecti: oneri sistemi sokuldu, playlists=% tracks=% saglam',
    v_playlist_sayisi_sonra, v_track_sayisi;
END;
$$;
