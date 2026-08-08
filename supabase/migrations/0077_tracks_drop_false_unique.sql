-- ============================================================
-- 0077_tracks_drop_false_unique.sql
--
-- 🔴 İKİ YANLIŞ VARSAYIM — canlı cron'la kanıtlandı.
--
-- BULGU 1: `tracks_isrc_key UNIQUE (isrc)`
--   Katalog dolgu cron'u ilk başarılı turunda patladı:
--     duplicate key ... "tracks_isrc_key" — Key (isrc)=(USUM71302620) already exists
--
--   Sebep: Spotify'da bir şarkının **single** ve **albüm** sürümü FARKLI
--   `spotify_id` taşır ama **AYNI ISRC**'ye sahiptir. ISRC bir *kaydı* (recording)
--   tanımlar, bir *katalog satırını* değil. UNIQUE varsayımı baştan yanlıştı.
--
--   ISRC %2,5 doluyken çakışma görünmüyordu; dolgu başlayınca hemen patladı.
--
-- BULGU 2: `tracks_yt_video_id_key UNIQUE (yt_video_id)`
--   Bu HENÜZ patlamadı — çünkü sütun 0/11.692 doluydu. Ama eşleşme önbelleği
--   (FAZ YT-2) onu doldurmaya başlayınca **kaçınılmaz olarak** patlayacaktı:
--   iki farklı şarkı pekâlâ aynı YouTube videosuna eşleşebilir (canlı kayıt,
--   remix, "aynı şarkı iki albümde"). Önbellek yazımı hata yutuyor → sessizce
--   ÇALIŞMAZ, kimse fark etmezdi.
--
--   Bunu ölçmeseydim, önbellek "çalışıyor" görünüp hiçbir şey kaydetmeyecekti.
--
-- Karar: ikisi de veri bütünlüğü DEĞİL, yanlış varsayım. Kaldırılıyor.
-- Kimlik hâlâ `spotify_id` UNIQUE ile korunuyor (o gerçekten tekil).
-- Arama performansı için normal (tekil olmayan) indeks bırakılıyor.
-- ============================================================

alter table public.tracks drop constraint if exists tracks_isrc_key;
alter table public.tracks drop constraint if exists tracks_yt_video_id_key;

-- Sorgu performansı korunsun (ISRC ile arama yapılıyor), ama TEKİLLİK dayatma.
create index if not exists tracks_isrc_idx        on public.tracks (isrc)        where isrc is not null;
create index if not exists tracks_yt_video_id_idx on public.tracks (yt_video_id) where yt_video_id is not null;
