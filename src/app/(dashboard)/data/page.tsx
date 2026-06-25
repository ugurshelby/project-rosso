import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { PlatformConnectionsSection } from '@/components/settings/platform-connections-section'
import { SpotifyExport } from '../settings/spotify-export'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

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

  const spotify = byPlatform['spotify']
  const apple = byPlatform['apple_music']
  const yt = byPlatform['yt_music']

  return [
    {
      platform: 'spotify' as const,
      displayName: 'Spotify',
      connected: Boolean(spotify?.is_active),
      lastSyncedAt: spotify?.last_synced_at ?? null,
    },
    {
      platform: 'apple_music' as const,
      displayName: 'Apple Music',
      connected: Boolean(apple?.is_active),
      subscriptionActive: apple?.subscription_active ?? undefined,
      reAuthRequired: apple?.apple_reauth_required ?? false,
      lastSyncedAt: apple?.last_synced_at ?? null,
    },
    {
      platform: 'yt_music' as const,
      displayName: 'YouTube Music',
      connected: Boolean(yt?.is_active),
      lastSyncedAt: yt?.last_synced_at ?? null,
    },
  ]
}

interface DataPageProps {
  searchParams: Promise<{ connected?: string; error?: string }>
}

export default async function DataPage({ searchParams }: DataPageProps) {
  const user = await requireAuth()
  const [platforms, params] = await Promise.all([
    getPlatformStatuses(user.id),
    searchParams,
  ])

  return (
    <>
      <PageHeader
        title="Veri"
        subtitle="Platform bağlantıları ve dinleme verisi"
      />

      <div className="space-y-8 max-w-2xl">
        {/* ── Platform Bağlantıları ── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Platform Bağlantıları
          </h2>
          <PlatformConnectionsSection
            platforms={platforms}
            connectedPlatform={params.connected}
            errorCode={params.error}
          />
        </section>

        {/* ── Spotify Export ── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Spotify Export
          </h2>
          <Card>
            <SpotifyExport />
          </Card>
        </section>
      </div>
    </>
  )
}
