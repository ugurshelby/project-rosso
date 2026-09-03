import { Link2, History } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { SpotifyExport } from '../settings/spotify-export'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PlatformConnectionsGrid } from '@/components/settings/platform-connections-grid'
import styles from './data.module.css'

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

  // 2026-07-28 (plan 07): Rosso saf Spotify.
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
        subtitle="Platform connections and listening data"
      />

      <div className={styles.wrap}>
        {/* ── Platform Bağlantıları — 3 yan yana kart ── */}
        <section>
          <h2 className={styles.sectionLabel}>
            <Link2 size={13} strokeWidth={1.75} aria-hidden />
            Platform connections
          </h2>
          <PlatformConnectionsGrid
            platforms={platforms}
            connectedPlatform={params.connected}
            errorCode={params.error}
          />
        </section>

        {/* ── Spotify Export ── */}
        <section>
          <h2 className={styles.sectionLabel}>
            <History size={13} strokeWidth={1.75} aria-hidden />
            {/* ⚠ "Spotify" ÖZEL İSİM. Başlık `text-transform: uppercase`
                taşıyor ve sayfa `lang="en"` — Türkçe kurallarında `i` → `İ`
                dönüyor, marka "SPOTİFY" olarak bozuluyordu (2026-08-14
                kullanıcı testi, Ş-30). Marka adı elle büyük yazılıp
                `lang="en"` ile locale dönüşümünden korunuyor. */}
            <span lang="en">SPOTIFY</span> listening history
          </h2>
          <SpotifyExport />
        </section>
      </div>
    </>
  )
}
