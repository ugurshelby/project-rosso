import { Link2, History, Radio, ChevronDown } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { SpotifyExport } from '../settings/spotify-export'
import { requireAuth } from '@/lib/auth'
import { paylasilanAppUyesiMi } from '@/lib/auth/davet'
import { createClient } from '@/lib/supabase/server'
import { getByocStatus, paylasilanSpotifyAppHazirMi } from '@/lib/spotify/byoc'
import { getSpotifyAccessStatus, spotifyEpostasiBiliniyorMu } from '@/lib/spotify/allowlist'
import { begeniYazmaIzniVarMi } from '@/lib/spotify/scope-durumu'
import { getAppOrigin } from '@/lib/platform-auth'
import { PlatformConnectionsSection } from '@/components/settings/platform-connections-section'
import { SpotifyByocWizard } from '@/components/data/spotify-byoc-wizard'
import { SpotifyZipGuide } from '@/components/data/spotify-zip-guide'
import { getT } from '@/lib/i18n/server'
import styles from './data.module.css'

async function getPlatformStatuses(userId: string) {
  const supabase = await createClient()

  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform, is_active, last_synced_at, apple_reauth_required, subscription_active')
    .eq('user_id', userId)
    .in('platform', ['spotify'])

  const byPlatform = Object.fromEntries(
    (connections ?? []).map((c) => [c.platform, c]),
  )

  const spotify = byPlatform['spotify']

  const eskiBaglanti =
    Boolean(spotify?.is_active) &&
    !(await begeniYazmaIzniVarMi(userId))

  return [
    {
      platform: 'spotify' as const,
      displayName: 'Spotify',
      connected: Boolean(spotify?.is_active),
      lastSyncedAt: spotify?.last_synced_at ?? null,
      reAuthRequired: eskiBaglanti,
    },
  ]
}

interface DataPageProps {
  searchParams: Promise<{ connected?: string; error?: string }>
}

export default async function DataPage({ searchParams }: DataPageProps) {
  const user = await requireAuth()
  const { t } = await getT()
  const sharedEnvReady = paylasilanSpotifyAppHazirMi()
  const [platforms, byocStatus, spotifyAccess, spotifyEmailBiliniyor, paylasilanAppUyesi, params] =
    await Promise.all([
      getPlatformStatuses(user.id),
      getByocStatus(user.id),
      getSpotifyAccessStatus(user.id),
      spotifyEpostasiBiliniyorMu(user.id),
      sharedEnvReady ? paylasilanAppUyesiMi(user.email) : Promise.resolve(false),
      searchParams,
    ])

  const sharedAppReady = sharedEnvReady && paylasilanAppUyesi
  const isSpotifyConnected = platforms.some((p) => p.platform === 'spotify' && p.connected)

  // Bağlan, doğrulanmış kişisel uygulamayı paylaşılana tercih eder. O uygulama bozuksa üye
  // kaydı düzeltebilsin veya silebilsin diye sihirbaz bağlantı kurulana kadar açık kalır.
  const kisiselAppBaglanamadi = byocStatus.verified && !isSpotifyConnected
  const showByocWizard = (!sharedAppReady || kisiselAppBaglanamadi) && !byocStatus.active
  const showConnectionSection = !showByocWizard || isSpotifyConnected || byocStatus.verified

  const redirectUri = `${getAppOrigin()}/api/spotify/callback`

  return (
    <>
      <PageHeader
        title={t('data.page.title')}
        subtitle={t('data.page.subtitle')}
      />

      <div className={styles.wrap}>
        {showByocWizard && (
          <section>
            <h2 className={styles.sectionLabel}>
              <Radio size={13} strokeWidth={1.75} aria-hidden />
              <span lang="en">SPOTIFY</span> {t('data.sections.liveSync').toUpperCase()}
            </h2>
            <SpotifyByocWizard
              initialStatus={byocStatus}
              isSpotifyConnected={byocStatus.active}
              errorCode={params.error}
              redirectUri={redirectUri}
            />
          </section>
        )}

        {showConnectionSection && (
          <section>
            <h2 className={styles.sectionLabel}>
              <Link2 size={13} strokeWidth={1.75} aria-hidden />
              {t('data.sections.connections')}
            </h2>
            <PlatformConnectionsSection
              platforms={platforms}
              connectedPlatform={params.connected}
              errorCode={params.error}
              spotifyAccess={spotifyAccess}
              spotifyEmailBiliniyor={spotifyEmailBiliniyor}
            />
          </section>
        )}

        <section>
          <h2 className={styles.sectionLabel}>
            <History size={13} strokeWidth={1.75} aria-hidden />
            {/* Marka adı elle büyük yazılıp `lang="en"` ile Türkçe İ dönüşümünden korunur. */}
            <span lang="en">SPOTIFY</span> {t('data.sections.listeningHistory')}
          </h2>
          <SpotifyExport />
          <details className={styles.guideDetails}>
            <summary className={styles.guideSummary}>
              <span>{t('data.zipGuide.toggleSummary')}</span>
              <ChevronDown size={16} strokeWidth={1.75} className={styles.guideChevron} aria-hidden />
            </summary>
            <div className={styles.guideBody}>
              <SpotifyZipGuide />
            </div>
          </details>
        </section>
      </div>
    </>
  )
}
