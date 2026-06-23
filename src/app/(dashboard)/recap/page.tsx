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

function getPlatformDotClass(source: string): string {
  const key = source.toLowerCase().replace(/[\s-]/g, '')
  if (key === 'spotify') return styles.platformDotSpotify
  if (key === 'applemusic' || key === 'apple') return styles.platformDotApple
  if (key === 'ytmusic' || key === 'youtube') return styles.platformDotYT
  return ''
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
              <Link href="/settings/export" className={styles.previewBannerLink}>
                Export yükle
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

      {/* ── Listening pattern chart ── */}
      <StaggerItem>
        <section className={styles.section} aria-label="Dinleme dağılımı saatlik">
          <p className={styles.sectionEyebrow}>Dinleme Dağılımı</p>

          <div className={styles.chartWrap}>
            {hasData ? (
              <HourlyBarChart data={hourlyPattern} />
            ) : (
              <div
                className={styles.barGroup}
                role="img"
                aria-label="Saatlik dinleme dağılımı grafiği - veri bekleniyor"
                style={{ alignItems: 'center', justifyContent: 'center' }}
              >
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
          </div>
        </section>
      </StaggerItem>

      {/* ── Platform distribution ── */}
      <StaggerItem>
        <section className={styles.section} aria-label="Platform dağılımı">
          <p className={styles.sectionEyebrow}>Platform Dağılımı</p>

          {hasData && platformBreakdown.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
              <DonutChart data={platformBreakdown} />
              <div className={styles.platformRow} role="list">
                {platformBreakdown.map((item) => (
                  <div key={item.source} className={styles.platformItem} role="listitem">
                    <span
                      className={[styles.platformDot, getPlatformDotClass(item.source)]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    />
                    <span className={styles.platformPercent}>{item.percentage}%</span>
                    <span className={styles.platformName}>{item.source}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.platformRow} role="list">
              <div className={styles.platformItem} role="listitem">
                <span
                  className={[styles.platformDot, styles.platformDotSpotify].join(' ')}
                  aria-hidden="true"
                />
                <span className={styles.platformPercent}>0%</span>
                <span className={styles.platformName}>Spotify</span>
              </div>
              <div className={styles.platformItem} role="listitem">
                <span
                  className={[styles.platformDot, styles.platformDotApple].join(' ')}
                  aria-hidden="true"
                />
                <span className={styles.platformPercent}>0%</span>
                <span className={styles.platformName}>Apple Music</span>
              </div>
              <div className={styles.platformItem} role="listitem">
                <span
                  className={[styles.platformDot, styles.platformDotYT].join(' ')}
                  aria-hidden="true"
                />
                <span className={styles.platformPercent}>0%</span>
                <span className={styles.platformName}>YouTube Music</span>
              </div>
            </div>
          )}
        </section>
      </StaggerItem>

      {/* ── Taste link band ── */}
      <StaggerItem>
        <div className={styles.tasteBand}>
          <div className={styles.tasteBandLeft}>
            <p className={styles.sectionEyebrow} style={{ margin: 0 }}>
              Müzikal Kimlik
            </p>
            <p className={styles.tasteBandBody}>
              Dinleme örüntülerinden kim olduğunu gör
            </p>
            <Link
              href="/taste"
              className={styles.tasteBandLink}
              aria-label="Taste sayfasına git"
            >
              Taste sayfasına git{' '}
              <svg
                width="12"
                height="12"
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
        </div>
      </StaggerItem>

      </StaggerReveal>
      </RecapSlideWrapper>
    </>
  )
}
