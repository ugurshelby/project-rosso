import { PageHeader } from '@/components/ui/page-header'
import { PlatformConnectionsSection } from '@/components/settings/platform-connections-section'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSpotifyAccessStatus } from '@/lib/spotify/allowlist'

async function getPlatformStatuses(userId: string) {
  const supabase = await createClient()

  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform, is_active, last_synced_at, apple_reauth_required, subscription_active')
    .eq('user_id', userId)
    .eq('is_active', true)

  const byPlatform = Object.fromEntries(
    (connections ?? []).map((c) => [c.platform, c]),
  )

  // 2026-07-28 (plan 07): Rosso saf Spotify — YT Music + Apple Music kaldırıldı.
  const spotify = byPlatform['spotify']

  return [
    {
      platform: 'spotify' as const,
      displayName: 'Spotify',
      connected: Boolean(spotify?.is_active),
      lastSyncedAt: spotify?.last_synced_at ?? null,
    },
  ]
}

interface PlatformsPageProps {
  searchParams: Promise<{ connected?: string; error?: string }>
}

export default async function PlatformsPage({ searchParams }: PlatformsPageProps) {
  const user = await requireAuth()
  const [platforms, params, spotifyAccess] = await Promise.all([
    getPlatformStatuses(user.id),
    searchParams,
    // FAZ 6: Spotify sınırlı beta'da. Kullanıcı bağlantıyı kurmuş ama allowlist'e
    // henüz eklenmemişse verisi akmaz — bunu banner'ın ötesinde, sayfaya her
    // gelişinde görmeli. Yoksa "neden boş?" sorusuyla baş başa kalır.
    getSpotifyAccessStatus(user.id),
  ])

  return (
    <>
      <PageHeader
        title="Platform Bağlantıları"
        subtitle="Spotify, Apple Music ve YouTube Music hesaplarını bağla"
      />
      <PlatformConnectionsSection
        platforms={platforms}
        connectedPlatform={params.connected}
        errorCode={params.error}
        spotifyAccess={spotifyAccess}
      />
    </>
  )
}
