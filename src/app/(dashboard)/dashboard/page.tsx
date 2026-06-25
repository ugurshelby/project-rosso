import Link from 'next/link'
import { ArrowRight, Upload, Link2, BarChart2, Clock, Music2 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { StatBar } from '@/components/dashboard/StatBar'
import { getDashboardStats, getRecentActivity } from '@/lib/analytics/engine'
import styles from './dashboard.module.css'

function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0'
  if (minutes < 60) return `${minutes}dk`
  const h = Math.floor(minutes / 60)
  if (h < 24) return `${h}s`
  const d = Math.floor(h / 24)
  return `${d}g`
}

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Az önce'
  if (m < 60) return `${m}dk önce`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}s önce`
  const d = Math.floor(h / 24)
  return `${d}g önce`
}

export default async function DashboardPage() {
  const user = await requireAuth()

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const name = displayName ?? namePart

  const [dashStats, recentPlays] = await Promise.all([
    getDashboardStats(user.id),
    getRecentActivity(user.id, 4),
  ])

  const stats = [
    {
      raw: dashStats.uniqueTracks,
      display: dashStats.uniqueTracks.toLocaleString('tr-TR'),
      label: 'Şarkı',
    },
    {
      raw: dashStats.uniqueArtists,
      display: dashStats.uniqueArtists.toLocaleString('tr-TR'),
      label: 'Artist',
    },
    {
      raw: 0,
      display: dashStats.favoriteGenre ?? '—',
      label: 'Favori Tür',
    },
    {
      raw: dashStats.totalMinutes,
      display: formatMinutes(dashStats.totalMinutes),
      label: 'Dinleme',
    },
  ]

  const hasData = dashStats.uniqueTracks > 0

  return (
    <div className={styles.page}>
      {/* ── Welcome header ── */}
      <header className={styles.header}>
        <span className={styles.eyebrow}>Genel Bakış</span>
        <h1 className={styles.welcomeTitle}>
          Merhaba, <em>{name}</em>
        </h1>
      </header>

      {/* ── Stat bar — client count-up ── */}
      <StatBar stats={stats} />

      {/* ── Son Çalınan kart ── */}
      {recentPlays.length > 0 && (() => {
        const last = recentPlays[0]
        return (
          <div className={styles.lastPlayedCard}>
            <div className={styles.lastPlayedIcon} aria-hidden="true">
              <Music2 size={18} strokeWidth={1.5} />
            </div>
            <div className={styles.lastPlayedBody}>
              <span className={styles.lastPlayedEyebrow}>Son Çalınan</span>
              <span className={styles.lastPlayedTrack}>{last.raw_track_name ?? '—'}</span>
              <span className={styles.lastPlayedArtist}>{last.raw_artist_name ?? '—'}</span>
            </div>
            <span className={styles.lastPlayedTime}>
              <Clock size={11} />
              {formatRelativeTime(last.played_at)}
            </span>
          </div>
        )
      })()}

      {/* ── Recent activity strip ── */}
      <div className={styles.activityStrip}>
        <span className={styles.sectionLabel}>Son Aktivite</span>
        {recentPlays.length > 1 ? (
          <div className={styles.recentList}>
            {recentPlays.slice(1).map((play, i) => (
              <div key={i} className={styles.recentItem}>
                <div className={styles.recentInfo}>
                  <span className={styles.recentTrack}>
                    {play.raw_track_name ?? '—'}
                  </span>
                  <span className={styles.recentArtist}>
                    {play.raw_artist_name ?? '—'}
                  </span>
                </div>
                <span className={styles.recentTime}>
                  <Clock size={11} />
                  {formatRelativeTime(play.played_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.activityEmpty}>Henüz aktivite yok.</p>
        )}
      </div>

      {/* ── Quick actions — asimetrik bento (alta taşındı) ── */}
      {!hasData && (
        <section>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Hızlı Başlangıç</span>
          </div>
          <div className={styles.actionsBento}>
            {/* Büyük kart: Spotify export — sol, tam yükseklik */}
            <Link href="/data" className={`${styles.actionCard} ${styles.actionCardLarge}`}>
              <div className={styles.actionIcon}>
                <Upload size={18} strokeWidth={1.5} />
              </div>
              <div className={styles.actionBody}>
                <span className={styles.actionTitle}>Spotify export yükle</span>
                <span className={styles.actionDesc}>
                  Dinleme geçmişini ZIP formatında yükle. İstatistiklerin otomatik işlenir ve analiz edilir.
                </span>
              </div>
              <div className={styles.actionArrow}>
                <ArrowRight size={16} />
              </div>
            </Link>

            {/* Sağ kolon: iki küçük kart */}
            <div className={styles.actionsBentoRight}>
              <Link href="/data" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <Link2 size={16} strokeWidth={1.5} />
                </div>
                <div className={styles.actionBody}>
                  <span className={styles.actionTitle}>Platform bağla</span>
                  <span className={styles.actionDesc}>
                    Spotify, Apple Music veya YouTube Music bağla.
                  </span>
                </div>
                <div className={styles.actionArrow}>
                  <ArrowRight size={14} />
                </div>
              </Link>

              <Link href="/recap" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <BarChart2 size={16} strokeWidth={1.5} />
                </div>
                <div className={styles.actionBody}>
                  <span className={styles.actionTitle}>Recap&apos;ini gör</span>
                  <span className={styles.actionDesc}>
                    Kişisel dinleme özeti ve istatistiklerin.
                  </span>
                </div>
                <div className={styles.actionArrow}>
                  <ArrowRight size={14} />
                </div>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
