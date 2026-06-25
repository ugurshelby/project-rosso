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
  apple_music: '#fc3c44',
  apple: '#fc3c44',
  yt_music: '#FF0000',
  ytmusic: '#FF0000',
  youtube: '#FF0000',
}

function getPlatformColor(source: string): string {
  const key = source.toLowerCase().replace(/[\s-_]/g, '')
  return PLATFORM_COLORS[key] ?? 'var(--color-text-tertiary)'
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

      {/* ── Listening pattern chart + Platform Dağılımı (yan yana) ── */}
      <StaggerItem>
        <div className={styles.bottomRow}>
          {/* Dinleme Dağılımı */}
          <section className={styles.sectionFlex} aria-label="Dinleme dağılımı saatlik">
            <p className={styles.sectionEyebrow}>Dinleme Dağılımı</p>
            {hasData ? (() => {
              const peakHour = hourlyPattern.reduce(
                (best, h) => (h.play_count > best.play_count ? h : best),
                hourlyPattern[0]
              )
              const peakLabel = peakHour
                ? `${String(peakHour.hour).padStart(2, '0')}:00 – ${String((peakHour.hour + 1) % 24).padStart(2, '0')}:00`
                : '—'
              return (
                <div className={styles.listeningCard}>
                  <div className={styles.listeningCardHeader}>
                    <div className={styles.listeningCardInsight}>
                      <span className={styles.listeningCardPeak}>Zirve saat</span>
                      <span className={styles.listeningCardTime}>{peakLabel}</span>
                      <span className={styles.listeningCardLabel}>
                        {peakHour?.play_count.toLocaleString('tr-TR')} dinleme
                      </span>
                    </div>
                  </div>
                  <HourlyBarChart data={hourlyPattern} />
                </div>
              )
            })() : (
              <div className={styles.listeningCard}>
                <div className={styles.listeningCardHeader}>
                  <div className={styles.listeningCardInsight}>
                    <span className={styles.listeningCardPeak}>Zirve saat</span>
                    <span className={styles.listeningCardTime}>—</span>
                    <span className={styles.listeningCardLabel}>Veri bekleniyor</span>
                  </div>
                </div>
                <div
                  className={styles.barGroup}
                  role="img"
                  aria-label="Saatlik dinleme dağılımı grafiği - veri bekleniyor"
                  style={{ alignItems: 'flex-end', height: 130 }}
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <div key={i} className={styles.bar} style={{ height: `${8 + Math.random() * 15}%` }} />
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Platform Dağılımı — 1:1 kare kart */}
          <section className={styles.platformCard} aria-label="Platform dağılımı">
            <p className={styles.sectionEyebrow}>Platform Dağılımı</p>
            {hasData && platformBreakdown.length > 0 ? (
              <div className={styles.platformCardInner}>
                <DonutChart data={platformBreakdown} />
                <div className={styles.platformLegend} role="list">
                  {platformBreakdown.map((item) => (
                    <div key={item.source} className={styles.platformLegendItem} role="listitem">
                      <span
                        className={styles.platformDot}
                        style={{ background: getPlatformColor(item.source) }}
                        aria-hidden="true"
                      />
                      <span className={styles.platformPercent}>{item.percentage}%</span>
                      <span className={styles.platformName}>{item.source}</span>
                    </div>
                  ))}
                </div>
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

      {/* ── Müzikal Kimlik — hero kart ── */}
      <StaggerItem>
        <div className={styles.musicalIdentityCard}>
          <div className={styles.musicalIdentityContent}>
            <p className={styles.sectionEyebrow} style={{ margin: 0 }}>
              Müzikal Kimlik
            </p>
            <p className={styles.musicalIdentityHero}>
              Dinleme örüntülerinden<br />kim olduğunu gör.
            </p>
            <p className={styles.musicalIdentityBody}>
              Taste, dinleme alışkanlıklarını analiz ederek müzik kişiliğini ortaya çıkarır.
            </p>
          </div>
          <Link
            href="/taste"
            className={styles.musicalIdentityCTA}
            aria-label="Taste sayfasına git"
          >
            Taste&apos;ini keşfet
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
