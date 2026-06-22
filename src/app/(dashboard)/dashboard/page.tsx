import Link from 'next/link'
import { ArrowRight, Upload, Link2, BarChart2 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import styles from './dashboard.module.css'

export default async function DashboardPage() {
  const user = await requireAuth()

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const name = displayName ?? namePart

  return (
    <div className={styles.page}>
      {/* ── Welcome header ── */}
      <header className={styles.header}>
        <span className={styles.eyebrow}>Genel Bakis</span>
        <h1 className={styles.welcomeTitle}>
          Merhaba, <em>{name}</em>
        </h1>
      </header>

      {/* ── Stat bar ── */}
      <div className={styles.statBar}>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Playlist</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Sarki</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Platform</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Gun</span>
        </div>
      </div>

      {/* ── Quick actions ── */}
      <section>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>Hizli Baslangiç</span>
        </div>
        <div className={styles.actionsGrid}>
          <Link href="/settings/export" className={styles.actionCard}>
            <div className={styles.actionIcon}>
              <Upload size={16} />
            </div>
            <div className={styles.actionBody}>
              <span className={styles.actionTitle}>Spotify export yukle</span>
              <span className={styles.actionDesc}>
                Dinleme gecmisini ZIP formatinda yukle, istatistiklerin otomatik islenir.
              </span>
            </div>
            <div className={styles.actionArrow}>
              <ArrowRight size={14} />
            </div>
          </Link>

          <Link href="/settings/platforms" className={styles.actionCard}>
            <div className={styles.actionIcon}>
              <Link2 size={16} />
            </div>
            <div className={styles.actionBody}>
              <span className={styles.actionTitle}>Platform bagla</span>
              <span className={styles.actionDesc}>
                Spotify, Apple Music veya YouTube Music hesabini bagla, canli senkronizasyonu etkinlestir.
              </span>
            </div>
            <div className={styles.actionArrow}>
              <ArrowRight size={14} />
            </div>
          </Link>

          <Link href="/recap" className={styles.actionCard} data-disabled="true">
            <div className={styles.actionIcon}>
              <BarChart2 size={16} />
            </div>
            <div className={styles.actionBody}>
              <span className={styles.actionTitle}>Recap&apos;ini gor</span>
              <span className={styles.actionDesc}>
                Kisisel dinleme ozeti ve yil sonu istatistiklerin burada gorunecek.
              </span>
            </div>
            <div className={styles.actionArrow}>
              <ArrowRight size={14} />
            </div>
          </Link>
        </div>
      </section>

      {/* ── Recent activity strip ── */}
      <div className={styles.activityStrip}>
        <span className={styles.sectionLabel}>Son Aktivite</span>
        <p className={styles.activityEmpty}>Henuz aktivite yok.</p>
      </div>
    </div>
  )
}
