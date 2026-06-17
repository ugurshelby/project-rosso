import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { PlatformConnectionsSection } from '@/components/settings/platform-connections-section'
import { requireAuth } from '@/lib/auth'
import { getConnectionStatus as getAppleStatus } from '@/lib/services/apple-music'
import { createClient } from '@/lib/supabase/server'

async function getPlatformStatuses(userId: string) {
  const supabase = await createClient()

  // Tüm platform bağlantılarını tek sorguda al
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

export default async function SettingsPage() {
  const user = await requireAuth()
  const platforms = await getPlatformStatuses(user.id)

  return (
    <>
      <PageHeader title="Ayarlar" subtitle="Hesap ve platform tercihleri" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {/* Platform bağlantıları */}
        <section>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-3)' }}>
            Platformlar
          </h2>
          <PlatformConnectionsSection platforms={platforms} />
        </section>

        {/* Diğer bölümler — Faz 7/8'de doldurulacak */}
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Export</h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
            Spotify dinleme geçmişi ZIP yükleme — Faz 3'te eklendi, ayarlar burada
          </p>
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Hesap</h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
            Profil, şifre ve hesap silme — Faz 8'de eklenecek
          </p>
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Gizlilik</h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
            Gizli dinlemeler ve veri politikası — Faz 8'de eklenecek
          </p>
        </Card>

        <Card interactive>
          <Link href="/settings/automations" style={{ textDecoration: 'none', color: 'inherit' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Otomasyonlar →</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
              Aylık Top 50 ve senkronizasyon kuralları — Faz 7'de eklenecek
            </p>
          </Link>
        </Card>
      </div>
    </>
  )
}
