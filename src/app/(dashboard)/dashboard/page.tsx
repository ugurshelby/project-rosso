import Link from 'next/link'
import { ArrowRight, Upload, Link2, Disc3 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { CoverArt } from '@/components/media/cover-art'
import { StatBar } from '@/components/dashboard/StatBar'
import { FreshnessBar } from '@/components/dashboard/freshness-bar'
import {
  getDashboardStats,
  getRecentActivity,
  getTopTracks,
  getTopArtists,
  getTotalListeningTime,
  getHourlyPattern,
  getPlatformBreakdown,
  type Period,
} from '@/lib/analytics/engine'
import { PeriodSelector } from '@/components/recap/period-selector'
import { getLatestMonthlyRecap, getLatestYearlyRecap } from '@/lib/recap/read'
import { ListeningsContent } from './listenings-content'
import dynamic from 'next/dynamic'
import styles from './dashboard.module.css'

const HourlyBarChart = dynamic(
  () => import('@/components/charts/bar-chart').then(m => ({ default: m.HourlyBarChart }))
)
const DonutChart = dynamic(
  () => import('@/components/charts/donut-chart').then(m => ({ default: m.DonutChart }))
)

const VALID_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

function parsePeriod(raw: string | undefined): Period {
  if (raw && (VALID_PERIODS as string[]).includes(raw)) return raw as Period
  return 'month'
}

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Az önce'
  if (m < 60) return `${m}dk önce`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} sa önce`
  const d = Math.floor(h / 24)
  return `${d}g önce`
}

function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0'
  if (minutes < 60) return `${minutes}dk`
  const h = Math.floor(minutes / 60)
  if (h < 24) return `${h}s`
  const d = Math.floor(h / 24)
  return `${d}g`
}

/** Günün saatine göre selamlama (Europe/Istanbul — sunucu UTC'de çalışır,
 *  timezone.ts ile aynı referans dilim). Efendim 2026-07-17: statik "Merhaba"
 *  yerine saate göre dinamik karşılama. */
function timeGreeting(): string {
  const hour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      hour12: false,
    }).format(new Date()),
    10
  ) % 24
  if (hour >= 6 && hour <= 11) return 'Günaydın'
  if (hour >= 12 && hour <= 17) return 'İyi günler'
  if (hour >= 18 && hour <= 22) return 'İyi akşamlar'
  return 'İyi geceler'
}

interface DashboardPageProps {
  searchParams: Promise<{ period?: string }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await requireAuth()

  // FAZ 2: kullanıcı geldi → recently-played'i arka planda tazele (fire-and-forget,
  // sayfayı bloklamaz; debounce worker'da). Cron güvenlik ağı olarak kalır.
  void triggerUserRefresh(user.id, 'recently_played')

  const resolvedParams = await searchParams
  const period = parsePeriod(resolvedParams.period)

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const name = displayName ?? namePart

  const supabase = await createClient()

  const [
    dashStats, recentPlays, summary, topTracks, topArtists, hourlyPattern, platformBreakdown,
    lastMonthlyRecap, lastYearlyRecap, platformConnections, playlistCountResp,
  ] =
    await Promise.all([
      getDashboardStats(user.id),
      getRecentActivity(user.id, 5),
      getTotalListeningTime(user.id, period),
      getTopTracks(user.id, period, 5),
      getTopArtists(user.id, period, 5),
      getHourlyPattern(user.id, 'alltime'),
      getPlatformBreakdown(user.id, 'alltime'),
      getLatestMonthlyRecap(user.id),
      getLatestYearlyRecap(user.id),
      supabase
        .from('platform_connections')
        .select('last_recently_played_sync_at')
        .eq('user_id', user.id)
        .eq('is_active', true),
      supabase
        .from('playlists')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id),
    ])

  const playlistCount = playlistCountResp.count ?? 0

  const syncTimestamps = (platformConnections.data ?? [])
    .map((c) => c.last_recently_played_sync_at)
    .filter((t): t is string => Boolean(t))

  const lastSyncAt = syncTimestamps.length
    ? syncTimestamps.reduce((latest, t) => (new Date(t) > new Date(latest) ? t : latest))
    : null

  const lastSyncLabel = lastSyncAt ? formatRelativeTime(lastSyncAt) : null

  // Tür kutusu: tekil "favori tür" yerine toplam tür SAYISI (diğer 3 kutuyla
  // aynı "ne kadar" mantığı) + en çok dinlenen birkaç tür chip olarak altında
  // (2026-07-17, Efendim: "8000 track, 2566 sanatçı görüyorum ama tür sayısını
  // göremiyorum, favori tür tek bir şey").
  const topGenreChips = dashStats.topGenres.slice(0, 4).map((g) => g.genre)
  const remainingGenreCount = dashStats.topGenres.length - topGenreChips.length
  if (remainingGenreCount > 0) topGenreChips.push(`+${remainingGenreCount}`)

  const stats = [
    {
      raw: dashStats.uniqueTracks,
      display: dashStats.uniqueTracks.toLocaleString('tr-TR'),
      label: 'Şarkı',
    },
    {
      raw: dashStats.uniqueArtists,
      display: dashStats.uniqueArtists.toLocaleString('tr-TR'),
      label: 'Sanatçı',
    },
    {
      raw: dashStats.topGenres.length,
      display: dashStats.topGenres.length.toLocaleString('tr-TR'),
      label: 'Tür',
      chips: topGenreChips,
    },
    {
      raw: dashStats.totalMinutes,
      display: formatMinutes(dashStats.totalMinutes),
      label: 'Dinleme',
    },
  ]

  const hasData = dashStats.uniqueTracks > 0
  const hasPeriodData = summary.total_ms > 0 // insight row kontrolü için

  const peakHour = hourlyPattern.length > 0
    ? hourlyPattern.reduce((best, h) => (h.play_count > best.play_count ? h : best), hourlyPattern[0])
    : null
  const peakLabel = peakHour
    ? `${String(peakHour.hour).padStart(2, '0')}:00 – ${String((peakHour.hour + 1) % 24).padStart(2, '0')}:00`
    : '—'

  return (
    <div className={styles.page}>
      {/* ── Welcome header ── */}
      <header className={styles.header}>
        <span className={styles.eyebrow}>Genel Bakış</span>
        <h1 className={styles.welcomeTitle}>
          {timeGreeting()}, <em>{name}</em>
        </h1>
      </header>

      <FreshnessBar lastSyncLabel={lastSyncLabel} />

      {/* ── Alltime stat bar ── */}
      <StatBar stats={stats} />

      {/* ── Hızlı Başlangıç (sadece veri yoksa) ── */}
      {!hasData && (
        <section>
          <span className={styles.sectionLabel}>Hızlı Başlangıç</span>
          <div className={styles.actionsBento} style={{ marginTop: 'var(--space-4)' }}>
            <Link href="/data" className={`${styles.actionCard} ${styles.actionCardLarge}`}>
              <div className={styles.actionIcon}>
                <Upload size={18} strokeWidth={1.5} />
              </div>
              <div className={styles.actionBody}>
                <span className={styles.actionTitle}>Spotify geçmişini yükle</span>
                <span className={styles.actionDesc}>
                  Dinleme geçmişini ZIP olarak yükle. İstatistiklerin otomatik işlenir.
                </span>
              </div>
              <div className={styles.actionArrow}><ArrowRight size={16} /></div>
            </Link>
            <div className={styles.actionsBentoRight}>
              <Link href="/data" className={styles.actionCard}>
                <div className={styles.actionIcon}><Link2 size={16} strokeWidth={1.5} /></div>
                <div className={styles.actionBody}>
                  <span className={styles.actionTitle}>Platform bağla</span>
                  <span className={styles.actionDesc}>Spotify, Apple Music veya YouTube Music bağla.</span>
                </div>
                <div className={styles.actionArrow}><ArrowRight size={14} /></div>
              </Link>
              <Link href="/recap" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                  </svg>
                </div>
                <div className={styles.actionBody}>
                  <span className={styles.actionTitle}>Recaplerini gör</span>
                  <span className={styles.actionDesc}>Aylık ve yıllık dinleme özetlerin.</span>
                </div>
                <div className={styles.actionArrow}><ArrowRight size={14} /></div>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Recently Played — Son 5 şarkı ── */}
      {recentPlays.length > 0 && (
        <section className={styles.recentPlayedSection}>
          <span className={styles.sectionLabel}>Son Dinlenenler</span>
          <div className={styles.recentList} style={{ marginTop: 'var(--space-4)' }}>
            {recentPlays.map((play, i) => (
              <div key={i} className={styles.recentItem}>
                {play.track_id ? (
                  <CoverArt
                    kind="track"
                    id={play.track_id}
                    size={36}
                    alt=""
                    fallback={<Disc3 size={15} strokeWidth={1.5} />}
                  />
                ) : (
                  <div className={styles.recentCoverPlaceholder} aria-hidden="true" />
                )}
                <div className={styles.recentInfo}>
                  {play.track_id ? (
                    <Link href={`/track/${play.track_id}`} className={`${styles.recentTrack} entity-link`}>
                      {play.raw_track_name ?? '—'}
                    </Link>
                  ) : (
                    <span className={styles.recentTrack}>{play.raw_track_name ?? '—'}</span>
                  )}
                  {play.raw_artist_name ? (
                    <Link
                      href={`/artist/${encodeURIComponent(play.raw_artist_name)}`}
                      className={`${styles.recentArtist} entity-link`}
                    >
                      {play.raw_artist_name}
                    </Link>
                  ) : (
                    <span className={styles.recentArtist}>—</span>
                  )}
                </div>
                <span className={styles.recentTime}>
                  {formatRelativeTime(play.played_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Your Recaps — hızlı erişim ── */}
      <section className={styles.recapsSection}>
        <span className={styles.sectionLabel}>Recaplerın</span>
        <div className={styles.recapCardGrid} style={{ marginTop: 'var(--space-4)' }}>
          {lastMonthlyRecap ? (
            <Link href={`/recap/${lastMonthlyRecap.period_label}`} className={styles.recapQuickCard}>
              <span className={styles.recapQuickEyebrow}>Son Aylık</span>
              <span className={styles.recapQuickTitle}>{lastMonthlyRecap.period_label}</span>
              <span className={styles.recapQuickSub}>Recap&apos;ı aç</span>
              <ArrowRight size={14} className={styles.recapQuickArrow} />
            </Link>
          ) : (
            <div className={styles.recapQuickCard} aria-disabled="true">
              <span className={styles.recapQuickEyebrow}>Son Aylık</span>
              <span className={styles.recapQuickTitle}>Hazırlanıyor</span>
              <span className={styles.recapQuickSub}>Ay tamamlanınca görünecek</span>
            </div>
          )}
          {lastYearlyRecap ? (
            <Link href={`/recap/${lastYearlyRecap.period_label}`} className={styles.recapQuickCard}>
              <span className={styles.recapQuickEyebrow}>Son Yıllık</span>
              <span className={styles.recapQuickTitle}>{lastYearlyRecap.period_label}</span>
              <span className={styles.recapQuickSub}>Recap&apos;ı aç</span>
              <ArrowRight size={14} className={styles.recapQuickArrow} />
            </Link>
          ) : (
            <div className={styles.recapQuickCard} aria-disabled="true">
              <span className={styles.recapQuickEyebrow}>Son Yıllık</span>
              <span className={styles.recapQuickTitle}>Hazırlanıyor</span>
              <span className={styles.recapQuickSub}>Dinleme geçmişini yükleyince hazırlanır</span>
            </div>
          )}
        </div>
      </section>

      {/* ── Your Listenings — period-selectable ── */}
      <section className={styles.listeningsSection}>
        <div className={styles.listeningSectionHeader}>
          <span className={styles.sectionLabel}>Dinlemelerim</span>
          <PeriodSelector value={period} basePath="/dashboard" />
        </div>

        <ListeningsContent
          period={period}
          summary={summary}
          topTracks={topTracks}
          topArtists={topArtists}
        />
      </section>

      {/* ── Dinleme Dağılımı + Platform Dağılımı ── */}
      {hasData && (
        <div className={styles.insightRow}>
          <section className={styles.insightCard} aria-label="Dinleme dağılımı saatlik">
            <p className={styles.insightCardEyebrow}>Dinleme Dağılımı</p>
            {hourlyPattern.length > 0 ? (
              <>
                <div className={styles.insightPeakRow}>
                  <span className={styles.insightPeakLabel}>Zirve Saat</span>
                  <span className={styles.insightPeakValue}>{peakLabel}</span>
                  <span className={styles.insightPeakCount}>
                    {peakHour?.play_count.toLocaleString('tr-TR')} dinleme
                  </span>
                </div>
                <div className={styles.insightChartWrap}>
                  <HourlyBarChart data={hourlyPattern} />
                </div>
              </>
            ) : (
              <div className={styles.insightEmpty}>Veri bekleniyor</div>
            )}
          </section>

          <section className={styles.insightCard} aria-label="Platform dağılımı">
            <p className={styles.insightCardEyebrow}>Platform Dağılımı</p>
            {platformBreakdown.length > 0 ? (
              <div className={styles.insightDonutWrap}>
                <DonutChart data={platformBreakdown} />
              </div>
            ) : (
              <div className={styles.insightEmpty}>Veri bekleniyor</div>
            )}
          </section>
        </div>
      )}

      {/* ── CTA kartları — Taste / Playlists (2026-07-17: Profil kartı kaldırıldı,
          navbar'da zaten var; Playlist artık Taste ile aynı imza-kart dilinde,
          ayırt edici detay: hero kelime yerine playlist sayısı) ── */}
      <div className={styles.ctaGrid}>
        <Link href="/taste" className={`${styles.ctaCard} ${styles.ctaCardAccent}`}>
          <div className={styles.ctaCardContent}>
            <span className={styles.ctaEyebrow}>Müzik Zevkin</span>
            <span className={styles.ctaHero}>TASTE</span>
            <span className={styles.ctaBody}>Sana özel hazırlanmış müzik zevki haritası</span>
          </div>
          <span className={styles.ctaCTA}>
            Keşfet
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </Link>

        <Link href="/playlists" className={`${styles.ctaCard} ${styles.ctaCardPlaylist}`}>
          <div className={styles.ctaCardContent}>
            <span className={styles.ctaEyebrow}>Playlistlerim</span>
            <span className={styles.ctaHeroCount}>{playlistCount}</span>
            <span className={styles.ctaBody}>Otomatik playlist&apos;lerin ve geçişlerin</span>
          </div>
          <span className={styles.ctaCTA}>
            Görüntüle
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </Link>
      </div>
    </div>
  )
}
