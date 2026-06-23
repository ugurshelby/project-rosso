import Link from 'next/link'
import { ArrowRight, Upload, Link2, BarChart2 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { StatBar } from '@/components/dashboard/StatBar'
import styles from './dashboard.module.css'

export default async function DashboardPage() {
  const user = await requireAuth()

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const name = displayName ?? namePart

  const stats = [
    { raw: 0, display: '0', label: 'Playlist' },
    { raw: 0, display: '0', label: 'Şarkı' },
    { raw: 0, display: '0', label: 'Platform' },
    { raw: 0, display: '0', label: 'Gün' },
  ]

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

      {/* ── Quick actions — asimetrik bento ── */}
      <section>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>Hızlı Başlangıç</span>
        </div>
        <div className={styles.actionsBento}>
          {/* Büyük kart: Spotify export — sol, tam yükseklik */}
          <Link href="/settings/export" className={`${styles.actionCard} ${styles.actionCardLarge}`}>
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
            <Link href="/settings/platforms" className={styles.actionCard}>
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

            <Link href="/recap" className={styles.actionCard} data-disabled="true">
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

      {/* ── Recent activity strip ── */}
      <div className={styles.activityStrip}>
        <span className={styles.sectionLabel}>Son Aktivite</span>
        <p className={styles.activityEmpty}>Henüz aktivite yok.</p>
      </div>
    </div>
  )
}
