-- ============================================================
-- 0025_playlist_garbage_cleanup.sql
-- Spotify 2026 playlist şema kayması P0 bug'ının ürettiği çöp verinin
-- temizliği (canlı keşif, 2026-07-03).
--
-- Kök neden: Spotify /playlists/{id}/items yanıtında track objesi artık
-- item["track"] değil item["item"] altında. Parser eski anahtarı okuyordu
-- → her item boş dict → spotify_id NULL, title='', artists='{}' olan çöp
-- track satırları + onlara bağlı playlist_tracks satırları her cron turunda
-- büyüyordu. Parser + insert guard'ı bu commit'te düzeltildi; bu migration
-- birikmiş çöpü siler.
--
-- Kapsam (canlı doğrulandı): 5.731 çöp track, 5.632 playlist_tracks satırı,
-- 102 playlist. Çöp track'ler play_events'te HİÇ referanslı DEĞİL (0) —
-- dinleme geçmişine risk yok. playlist_tracks FK'si CASCADE olduğu için
-- çöp track silinince bağlı playlist_tracks satırları otomatik silinir.
--
-- snapshot_id sıfırlama: düzeltilmiş parser çalışsa bile playlist'lerin
-- snapshot_id'si DB'dekiyle aynı kalacağı için playlist_refresh_runner
-- "değişmemiş" deyip item fetch'i ATLAR → playlist boş kalır. Etkilenen
-- 102 playlist'in snapshot_id'sini NULL yaparak bir sonraki cron turunda
-- force-resync sağlanır.
-- ============================================================

-- 1) Çöp track'leri sil (playlist_tracks CASCADE ile otomatik temizlenir).
DELETE FROM tracks t
WHERE (t.title IS NULL OR t.title = '')
  AND (t.artists IS NULL OR t.artists = '{}')
  AND t.spotify_id IS NULL;

-- 2) Tüm Spotify playlist'lerinin snapshot_id'sini sıfırla → sonraki cron
--    turunda tam yeniden senkron (çöp silindiği için pozisyonlar da bozuk).
UPDATE playlists
SET snapshot_id = NULL
WHERE platform = 'spotify';
