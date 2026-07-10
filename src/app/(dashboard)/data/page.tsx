import { PageHeader } from '@/components/ui/page-header'
import { SpotifyExport } from '../settings/spotify-export'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PlatformConnectionsGrid } from '@/components/settings/platform-connections-grid'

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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-10)', maxWidth: '100%' }}>
        {/* ── Platform Bağlantıları — 3 yan yana kart ── */}
        <section>
          <h2 style={{
            fontSize: 'var(--text-sm)',
            fontFamily: 'var(--font-geist-mono, monospace)',
            fontWeight: 'var(--font-bold)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--color-text-tertiary)',
            marginBottom: 'var(--space-4)',
          }}>
            Platform Bağlantıları
          </h2>
          <PlatformConnectionsGrid
            platforms={platforms}
            connectedPlatform={params.connected}
            errorCode={params.error}
          />
        </section>

        {/* ── Spotify Export ── */}
        <section>
          <h2 style={{
            fontSize: 'var(--text-sm)',
            fontFamily: 'var(--font-geist-mono, monospace)',
            fontWeight: 'var(--font-bold)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--color-text-tertiary)',
            marginBottom: 'var(--space-4)',
          }}>
            Spotify dinleme geçmişi
          </h2>
          <SpotifyExport />
        </section>
      </div>
    </>
  )
}
