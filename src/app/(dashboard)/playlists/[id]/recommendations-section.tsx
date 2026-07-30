import { PlaylistRecommendations } from '@/components/playlists/playlist-recommendations'
import {
  getPlaylistRecommendations,
  getRecommendationMode,
} from '@/lib/playlists/recommendations'

interface RecommendationsSectionProps {
  userId: string
  playlistId: string
}

/**
 * Öneri bölümünü sayfadan AYIRAN async sunucu bileşeni (2026-07-30 performans
 * turu, Aşama 1 — `docs/reference/performans-anatomisi.md` Bulgu 6.2-A).
 *
 * NEDEN: `get_playlist_recommendations` ölçülen en pahalı sayfa sorgusu —
 * ortalama 4400 ms, en kötü 7933 ms (canlı `pg_stat_statements`, 31 gün).
 * Sayfanın `Promise.all`'ı içindeyken hero + şarkı tablosu da onu bekliyordu:
 * playlist detayı ~4450 ms'de açılıyordu. Bölüm sayfanın EN ALTINDA, kullanıcı
 * ona ulaşana kadar saniyeler geçiyor → beklemesi gereksiz.
 *
 * Bu ayrım sorgunun kendisini hızlandırmaz; yalnız sayfayı bloklamaktan çıkarır
 * (~4450 ms → ~55 ms hissedilen). Motorun asıl çözümü `playlist_reco_pkg`
 * paketi (Aşama 2, günlük cron) — o gelene kadar Suspense doğru ara adım.
 *
 * Desen yeni değil: `InsightsRow` (dashboard) ve `LoyalArtistsSection` (taste)
 * aynı B2.4 gerekçesiyle böyle ayrılmıştı; burası atlanmıştı.
 *
 * `mode` burada okunur — `getRecommendationMode` içindeki `getPhaseState`
 * `cache()`'li, layout zaten çağırdığı için ek sorgu YOK.
 */
export async function RecommendationsSection({
  userId,
  playlistId,
}: RecommendationsSectionProps) {
  const mode = await getRecommendationMode(userId)
  // 6→5 (2026-07-18, Efendim revizyonu).
  const recommendations = await getPlaylistRecommendations(userId, playlistId, 5, mode)

  return (
    <PlaylistRecommendations playlistId={playlistId} recommendations={recommendations} />
  )
}
