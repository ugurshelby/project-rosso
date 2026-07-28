-- 0146: platform tabanı saf Spotify — YT Music + Apple Music kaldırıldı (plan 07).
--
-- Efendim kararı (2026-07-28): "YT Music + Apple Music'i komple Rosso'dan ayır,
-- tamamen Spotify ile devam." Kod tarafı katman 1-4'te temizlendi (worker cron/
-- servis, Next API, taşıma motoru, UI). Bu migration DB tabanını da saf Spotify
-- yapar: YT/Apple test verisini siler + platform CHECK'ini daraltır.
--
-- ⚠ GERİ ALINAMAZ SİLME — ama SADECE TEST verisi (§1.8, Efendim onayladı,
-- 2026-07-28 canlı ölçüm): silinen tüm YT/Apple satırları rosso-test.local
-- test profillerine ait (kaan_polat, deniz_ozkan, emre_kaya, …). Gerçek
-- kullanıcılar (Uğur/Ferzan/Yankı) YT/Apple KULLANMADI — onların Spotify
-- verisi tamamen korunur.
--
-- Silinen (ölçüldü): 32 yt/apple playlist (+ CASCADE 275 playlist_tracks),
-- 1 yt platform_connection, 2 yt sync_rule, 17 spotify→yt migration_job.

-- 1) sync_rules — yt/apple hedefli kurallar (target_platforms yt_music/apple_music).
--    Hepsi test; yt_music hedefliydi (canlı ölçüm).
delete from sync_rules
where target_platforms && array['yt_music','apple_music'];

-- 2) migration_jobs — spotify→yt/apple taşıma geçmişi (17, hepsi test).
delete from migration_jobs
where target in ('yt_music','apple_music');

-- 3) yt/apple playlist'leri — playlist_tracks FK ON DELETE CASCADE (275 satır otomatik).
delete from playlists
where platform in ('yt_music','apple_music');

-- 4) yt/apple platform_connections (1 yt test bağlantısı).
delete from platform_connections
where platform in ('yt_music','apple_music');

-- 5) platform CHECK'ini daralt — artık yalnız 'spotify' kabul edilir.
--    (Yeni YT/Apple bağlantısı DB düzeyinde de engellenir; kod zaten engelliyor.)
alter table platform_connections
  drop constraint if exists platform_connections_platform_check;
alter table platform_connections
  add constraint platform_connections_platform_check
  check (platform = 'spotify');
