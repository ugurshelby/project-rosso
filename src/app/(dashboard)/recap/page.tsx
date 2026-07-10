import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { StaggerReveal, StaggerItem } from '@/components/recap/StaggerReveal'
import { ArchiveToggle } from '@/components/recap/archive-toggle'
import { getLatestMonthlyRecap, getLatestYearlyRecap, listRecaps } from '@/lib/recap/read'
import styles from './recap.module.css'

// Recap sayfası: tamamlanmış aylık/yıllık recaplar + arşiv bento grid.
// Canlı istatistikler dashboard'a taşındı. Veri: build_recap RPC (migration 0053).

export default async function RecapPage() {
  const user = await requireAuth('/recap')

  const [lastMonthlyRecap, lastYearlyRecap, archivedMonthly, archivedYearly] = await Promise.all([
    getLatestMonthlyRecap(user.id),
    getLatestYearlyRecap(user.id),
    listRecaps(user.id, 'month'),
    listRecaps(user.id, 'year'),
  ])

  return (
    <div className={styles.recapArchivePage}>
      <StaggerReveal>

        {/* ── Sayfa başlığı ── */}
        <StaggerItem>
          <header className={styles.archiveHeader}>
            <span className={styles.archiveEyebrow}>Recaplerın</span>
            <h1 className={styles.archiveTitle}>Dinleme Özeti</h1>
            <p className={styles.archiveSubtitle}>
              Tamamlanan aylık ve yıllık dinleme özetlerin. Her recap o dönemin müzikal bir fotoğrafıdır.
            </p>
          </header>
        </StaggerItem>

        {/* ── İkili hızlı erişim kartı: Son Aylık + Son Yıllık ── */}
        <StaggerItem>
          <section aria-label="En son recaplar">
            <p className={styles.sectionEyebrow}>En Son</p>
            <div className={styles.latestRecapGrid}>
              {lastMonthlyRecap ? (
                <Link
                  href={`/recap/${lastMonthlyRecap.period_label}`}
                  className={`${styles.recapCard} ${styles.recapCardMonthly}`}
                >
                  <span className={styles.recapCardEyebrow}>Son Aylık</span>
                  <span className={styles.recapCardTitle}>{lastMonthlyRecap.period_label}</span>
                  <span className={styles.recapCardCTA}>Aç →</span>
                </Link>
              ) : (
                <div className={`${styles.recapCard} ${styles.recapCardEmpty}`}>
                  <span className={styles.recapCardEyebrow}>Son Aylık</span>
                  <span className={styles.recapCardEmptyText}>
                    Geçen ay tamamlandığında burada görünecek
                  </span>
                </div>
              )}

              {lastYearlyRecap ? (
                <Link
                  href={`/recap/${lastYearlyRecap.period_label}`}
                  className={`${styles.recapCard} ${styles.recapCardYearly}`}
                >
                  <span className={styles.recapCardEyebrow}>Son Yıllık</span>
                  <span className={styles.recapCardTitle}>{lastYearlyRecap.period_label}</span>
                  <span className={styles.recapCardCTA}>Aç →</span>
                </Link>
              ) : (
                <div className={`${styles.recapCard} ${styles.recapCardEmpty}`}>
                  <span className={styles.recapCardEyebrow}>Son Yıllık</span>
                  <span className={styles.recapCardEmptyText}>
                    2025 yıllık recap&apos;in hazırlanıyor
                  </span>
                </div>
              )}
            </div>
          </section>
        </StaggerItem>

        {/* ── Arşiv bento grid (aylık/yıllık toggle — işlevsel) ── */}
        <StaggerItem>
          <ArchiveToggle monthly={archivedMonthly} yearly={archivedYearly} />
        </StaggerItem>

        {/* ── Musical Journey — kilitli section ── */}
        <StaggerItem>
          <section className={styles.journeySection} aria-label="Müzikal yolculuk">
            <div className={styles.journeyCard}>
              <div className={styles.journeyLockIcon} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <div className={styles.journeyContent}>
                <span className={styles.journeyEyebrow}>Müzikal Yolculuk</span>
                <span className={styles.journeyTitle}>Müzikal yolculuk</span>
                <p className={styles.journeyBody}>
                  Tüm yıllık recap&apos;lerini tamamladığında ve 4 soruyu yanıtladığında kilit açılır.
                  Müzikal otobiyografini gör.
                </p>
              </div>
            </div>
          </section>
        </StaggerItem>

      </StaggerReveal>
    </div>
  )
}
