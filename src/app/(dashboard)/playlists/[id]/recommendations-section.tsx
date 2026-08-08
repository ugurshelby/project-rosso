import { PlaylistRecommendations } from '@/components/playlists/playlist-recommendations'
import {
  getPlaylistRecommendationPackage,
  getPlaylistRecommendations,
  getRecommendationMode,
  touchPlaylistViewed,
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
 *
 * ── 2026-08-01 (Aşama 3 · paket #7): PAKET GELDİ ──────────────────────────
 * `personal` mod artık `playlist_reco_pkg`'den okuyor (0173): kimlikli ölçümde
 * **6163 ms → 0,081 ms**. Suspense sarmalı KORUNDU — paket yokken "hazırlanıyor"
 * gösterilirken sayfanın üstü yine beklemesin.
 *
 * ⚠ `catalog` (Faz 2) bilinçli olarak RPC yolunda kaldı.
 * ⚠ Paket yoksa CANLI HESABA DÜŞMÜYORUZ (§12.4-A): 6 sn'yi en kötü anda
 * (ilk ziyaret) geri getirirdi. Bunun yerine damga yazılır, ertesi gece paket
 * gelir.
 */
export async function RecommendationsSection({
  userId,
  playlistId,
}: RecommendationsSectionProps) {
  const mode = await getRecommendationMode(userId)

  // Faz 2 (catalog) → RPC. Faz 3+ (personal) → paket.
  if (mode === 'catalog') {
    // 6→5 (2026-07-18, Efendim revizyonu).
    const recommendations = await getPlaylistRecommendations(userId, playlistId, 5, mode)
    return (
      <PlaylistRecommendations playlistId={playlistId} recommendations={recommendations} />
    )
  }

  const pkg = await getPlaylistRecommendationPackage(userId, playlistId, 5)

  // ⚠ Damgayı paket okumasından SONRA yaz: cron'un aday süzgeci bu alana
  // bakıyor (son 30 gün). Kullanıcı playlist'e girdiği an damga tazelenir,
  // ertesi gece paketi üretilir/güncellenir. Fire-and-forget — sayfayı
  // bloklamaz, hata yutulur.
  void touchPlaylistViewed(playlistId)

  // Paket yok → "hazırlanıyor". Boş dizi + hazırlanıyor bayrağı ile gösterilir;
  // canlı hesaba DÜŞMÜYORUZ.
  return (
    <PlaylistRecommendations
      playlistId={playlistId}
      recommendations={pkg ?? []}
      preparing={pkg === null}
    />
  )
}
