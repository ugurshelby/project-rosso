import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import {
  getTopTracks,
  getTotalListeningTime,
  getHourlyPattern,
  getPlatformBreakdown,
  type Period,
} from '@/lib/analytics/engine'
import dynamic from 'next/dynamic'
import { PeriodSelector } from '@/components/recap/period-selector'
import { StatBlock } from '@/components/recap/stat-block'
import { TopList } from '@/components/recap/top-list'
import { RecapSlideWrapper } from '@/components/recap/RecapSlideWrapper'
import { StaggerReveal, StaggerItem } from '@/components/recap/StaggerReveal'
import styles from './recap.module.css'

const HourlyBarChart = dynamic(
  () => import('@/components/charts/bar-chart').then(m => ({ default: m.HourlyBarChart }))
)
const DonutChart = dynamic(
  () => import('@/components/charts/donut-chart').then(m => ({ default: m.DonutChart }))
)

interface RecapPageProps {
  searchParams: Promise<{ period?: string }>
}

const VALID_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

function parsePeriod(raw: string | undefined): Period {
  if (raw && (VALID_PERIODS as string[]).includes(raw)) {
    return raw as Period
  }
  return 'month'
}

const PLATFORM_COLORS: Record<string, string> = {
  spotify: '#1DB954',
  spotifyexport: '#1DB954',
  applemusic: '#fc3c44',
  apple: '#fc3c44',
  ytmusic: '#FF0000',
  youtube: '#FF0000',
  youtubemusic: '#FF0000',
}

const PLATFORM_DISPLAY_NAMES: Record<string, string> = {
  spotify: 'Spotify',
  spotifyexport: 'Spotify',
  applemusic: 'Apple Music',
  apple: 'Apple Music',
  ytmusic: 'YouTube Music',
  youtube: 'YouTube Music',
  youtubemusic: 'YouTube Music',
}

function normalizePlatformKey(source: string): string {
  return source.toLowerCase().replace(/[\s\-_]/g, '')
}

function getPlatformColor(source: string): string {
  const key = normalizePlatformKey(source)
  return PLATFORM_COLORS[key] ?? 'var(--color-text-tertiary)'
}

function getPlatformDisplayName(source: string): string {
  const key = normalizePlatformKey(source)
  return PLATFORM_DISPLAY_NAMES[key] ?? source
}

export default async function RecapPage({ searchParams }: RecapPageProps) {
  const user = await requireAuth('/recap')
  const resolvedParams = await searchParams
  const period = parsePeriod(resolvedParams.period)

  const [summary, topTracks, hourlyPattern, platformBreakdown] =
    await Promise.all([
      getTotalListeningTime(user.id, period),
      getTopTracks(user.id, period, 5),
      getHourlyPattern(user.id, period),
      getPlatformBreakdown(user.id, period),
    ])

  const hasData = summary.total_ms > 0

  return (
    <>
      {/* ── Period selector (client island) ── */}
      <PeriodSelector value={period} />

      <RecapSlideWrapper period={period}>

      <StaggerReveal>

      {/* ── Preview banner — shown when no data ── */}
      {!hasData && (
        <StaggerItem>
          <div className={styles.previewBanner} role="note" aria-label="Veri yok">
            <p className={styles.previewBannerText}>
              Henüz veri yok &mdash; export yüklediğinde gerçek istatistiklerin burada belirsin.{' '}
              <Link href="/data" className={styles.previewBannerLink}>
                Veri sayfasına git
              </Link>
            </p>
          </div>
        </StaggerItem>
      )}

      {/* ── Hero stat block ── */}
      <StaggerItem>
        <StatBlock
          totalMs={summary.total_ms}
          totalTracks={summary.total_tracks}
          totalArtists={summary.total_artists}
          totalPlaylists={summary.total_playlists}
        />
      </StaggerItem>

      {/* ── Top tracks ── */}
      {hasData ? (
        <StaggerItem><TopList tracks={topTracks} /></StaggerItem>
      ) : (
        <StaggerItem>
          <section className={styles.section} aria-label="En çok dinlenen şarkılar">
            <p className={styles.sectionEyebrow}>En Çok Dinlenen</p>
            <ol className={styles.trackList}>
              {(['01', '02', '03', '04', '05'] as const).map((rank) => (
                <li key={rank} className={styles.trackRow}>
                  <span className={styles.trackRank} aria-label={`Sıralama ${rank}`}>
                    {rank}
                  </span>
                  <div className={styles.trackInfo}>
                    <span className={styles.trackName} aria-label="Şarkı adı bekleniyor">
                      ---
                    </span>
                    <span className={styles.trackArtist} aria-label="Sanatçı bekleniyor">
                      ---
                    </span>
                  </div>
                  <span className={styles.trackDuration}>0:00</span>
                </li>
              ))}
            </ol>
          </section>
        </StaggerItem>
      )}

      {/* ── Zirve Saat + Platform Dağılımı (yan yana eşit kartlar) ── */}
      <StaggerItem>
        <div className={styles.bottomRow}>

          {/* Zirve Saat kartı */}
          <section className={styles.insightCard} aria-label="Dinleme dağılımı saatlik">
            <p className={styles.insightCardEyebrow}>Dinleme Dağılımı</p>
            {hasData ? (() => {
              const peakHour = hourlyPattern.reduce(
                (best, h) => (h.play_count > best.play_count ? h : best),
                hourlyPattern[0]
              )
              const peakLabel = peakHour
                ? `${String(peakHour.hour).padStart(2, '0')}:00 – ${String((peakHour.hour + 1) % 24).padStart(2, '0')}:00`
                : '—'
              return (
                <>
                  <div className={styles.listeningCardInsight}>
                    <span className={styles.listeningCardPeak}>Zirve Saat</span>
                    <span className={styles.listeningCardTime}>{peakLabel}</span>
                    <span className={styles.listeningCardLabel}>
                      {peakHour?.play_count.toLocaleString('tr-TR')} dinleme
                    </span>
                  </div>
                  <div className={styles.listeningChartWrap}>
                    <HourlyBarChart data={hourlyPattern} />
                  </div>
                </>
              )
            })() : (
              <>
                <div className={styles.listeningCardInsight}>
                  <span className={styles.listeningCardPeak}>Zirve Saat</span>
                  <span className={styles.listeningCardTime}>—</span>
                  <span className={styles.listeningCardLabel}>Veri bekleniyor</span>
                </div>
                <div className={styles.listeningChartWrap} />
              </>
            )}
          </section>

          {/* Platform Dağılımı kartı */}
          <section className={styles.insightCard} aria-label="Platform dağılımı">
            <p className={styles.insightCardEyebrow}>Platform Dağılımı</p>
            {hasData && platformBreakdown.length > 0 ? (
              <div className={styles.platformCardBody}>
                <DonutChart data={platformBreakdown} />
              </div>
            ) : (
              <div className={styles.platformCardEmpty}>
                <span
                  style={{
                    fontFamily: 'var(--font-geist-mono, monospace)',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--color-text-tertiary)',
                    letterSpacing: '0.06em',
                  }}
                >
                  Veri bekleniyor
                </span>
              </div>
            )}
          </section>

        </div>
      </StaggerItem>

      {/* ── Taste CTA — hero kart ── */}
      <StaggerItem>
        <div className={styles.musicalIdentityCard}>
          <div className={styles.musicalIdentityContent}>
            <p className={styles.sectionEyebrow} style={{ margin: 0 }}>
              Müzik Zevkin
            </p>
            <p className={styles.musicalIdentityHero}>
              TASTE
            </p>
            <p className={styles.musicalIdentityBody}>
              Sana özel hazırlanmış müzik zevki haritası
            </p>
          </div>
          <Link
            href="/taste"
            className={styles.musicalIdentityCTA}
            aria-label="Taste sayfasına git"
          >
            Keşfet
            <svg
              width="14"
              height="14"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 6h8M7 3l3 3-3 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </StaggerItem>

      </StaggerReveal>
      </RecapSlideWrapper>
    </>
  )
}
