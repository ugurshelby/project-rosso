import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { PlatformConnectionsSection } from '@/components/settings/platform-connections-section'
import { SpotifyExport } from './spotify-export'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import { DeleteAccount } from '@/components/settings/delete-account'
import { PalettePicker } from '@/components/settings/palette-picker'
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

export default async function SettingsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const [platforms, prefsResp] = await Promise.all([
    getPlatformStatuses(user.id),
    supabase
      .from('user_preferences')
      .select('include_incognito, collaborative_sync')
      .eq('user_id', user.id)
      .single(),
  ])

  const preferences = prefsResp.data ?? {
    include_incognito: false,
    collaborative_sync: false,
  }

  return (
    <>
      <PageHeader title="Ayarlar" subtitle="Hesap ve platform tercihleri" />
      <div className="space-y-6 max-w-2xl">

        {/* ── Görünüm ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Görünüm
          </h2>
          <Card>
            <p className="text-sm text-(--color-text-secondary) mb-4">
              Renk paleti seç. Seçim kaydedilir ve her oturumda korunur.
            </p>
            <PalettePicker />
          </Card>
        </section>

        {/* ── Platformlar ─────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Platformlar
          </h2>
          <PlatformConnectionsSection platforms={platforms} />
        </section>

        {/* ── Export ──────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Export
          </h2>
          <Card>
            <SpotifyExport />
          </Card>
        </section>

        {/* ── Hesap ───────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Hesap
          </h2>
          <Card>
            <div className="space-y-4">
              <p className="text-sm text-(--color-text-primary)">
                {user.email}
              </p>
              <hr className="border-(--color-border)" />
              <DeleteAccount />
            </div>
          </Card>
        </section>

        {/* ── Gizlilik ────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Gizlilik
          </h2>
          <PrivacyToggles
            includeIncognito={preferences.include_incognito}
            collaborativeSync={preferences.collaborative_sync}
          />
        </section>

        {/* ── Otomasyonlar → ──────────────────────────────────────────────── */}
        <Card interactive>
          <Link href="/settings/automations" className="block no-underline text-inherit">
            <h2 className="text-lg font-semibold text-(--color-text-primary)">
              Otomasyonlar →
            </h2>
            <p className="text-sm text-(--color-text-secondary) mt-1">
              Aylık Top 50 listesi ve senkronizasyon kuralları
            </p>
          </Link>
        </Card>
      </div>
    </>
  )
}
