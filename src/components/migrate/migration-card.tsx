'use client'

import type { MigrationResult } from '@/lib/migration/engine'
import styles from './migrate.module.css'

interface MigrationCardProps {
  result: MigrationResult
  isLoading?: boolean
}

export function MigrationCard({ result, isLoading }: MigrationCardProps) {
  const percent = result.total > 0 ? Math.round((result.matched / result.total) * 100) : 0

  if (isLoading) {
    return (
      <div className={styles.card} aria-live="polite">
        <div className={styles.cardHeader}>
          <span className={styles.cardStatus}>Taşınıyor...</span>
        </div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: '30%', animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
      </div>
    )
  }

  const statusLabel: Record<MigrationResult['status'], string> = {
    completed: 'Tamamlandı',
    partial: 'Kısmen tamamlandı',
    failed: 'Başarısız',
  }

  const statusTone: Record<MigrationResult['status'], string> = {
    completed: styles.statusSuccess,
    partial: styles.statusPartial,
    failed: styles.statusError,
  }

  return (
    <div className={styles.card} aria-live="polite">
      <div className={styles.cardHeader}>
        <span className={`${styles.cardStatus} ${statusTone[result.status]}`}>
          {statusLabel[result.status]}
        </span>
        <span className={styles.cardCount}>
          {result.matched}/{result.total} şarkı taşındı
        </span>
      </div>

      {/* Progress bar — amber → green when complete */}
      <div className={styles.progressBar} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`${styles.progressFill} ${result.status === 'completed' ? styles.progressComplete : ''}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {result.unmatched.length > 0 && (
        <div className={styles.unmatchedSection}>
          <p className={styles.unmatchedTitle}>
            {result.unmatched.length} şarkı bulunamadı
          </p>
          <ul className={styles.unmatchedList}>
            {result.unmatched.slice(0, 10).map((item, i) => (
              <li key={i} className={styles.unmatchedItem}>
                <span className={styles.unmatchedName}>{item.raw_track_name}</span>
                <span className={styles.unmatchedArtist}>{item.raw_artist_name}</span>
              </li>
            ))}
            {result.unmatched.length > 10 && (
              <li className={styles.unmatchedMore}>
                +{result.unmatched.length - 10} daha
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
