import 'server-only'

import { triggerSmartSyncIfNeeded } from '@/lib/services/spotify-sync-recently-played'
import { systemLog } from '@/lib/observability/logger'

/**
 * Anlık tazeleme tetikleyici (FAZ 3 — Sıfır Maliyet Mimarisi).
 *
 * 'recently_played' veya 'both' taleplerinde doğrudan Next.js içi akıllı
 * senkronizasyon (triggerSmartSyncIfNeeded) çalıştırılır.
 *
 * Senkron içerde `await` edilir; böylece `after(() => triggerUserRefresh(...))`
 * iş bitene kadar gerçekten bekler. Hata asla fırlatılmaz, `systemLog` ile
 * kaydedilir.
 */

type RefreshKind = 'recently_played' | 'playlists' | 'both'

export async function triggerUserRefresh(
  userId: string,
  kind: RefreshKind = 'both',
): Promise<void> {
  if (kind === 'recently_played' || kind === 'both') {
    try {
      await triggerSmartSyncIfNeeded(userId)
    } catch (err) {
      await systemLog({
        operation: 'spotify_trigger_refresh',
        userId,
        platform: 'spotify',
        severity: 'warn',
        errorCode: 'trigger_refresh_failed',
        errorMessage: err instanceof Error ? err.message : String(err),
      })
    }
  }
}

