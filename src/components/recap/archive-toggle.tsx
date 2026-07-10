'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '@/app/(dashboard)/recap/recap.module.css'

export interface ArchiveRecap {
  period_label: string
}

interface ArchiveToggleProps {
  monthly: ArchiveRecap[]
  yearly: ArchiveRecap[]
}

/**
 * Recap arşivi: Aylık/Yıllık geçiş. Önceden iki ölü <button> vardı (onClick yok);
 * artık state'li ve her sekme kendi listesini (veya boş durumunu) gösterir.
 */
export function ArchiveToggle({ monthly, yearly }: ArchiveToggleProps) {
  const [tab, setTab] = useState<'monthly' | 'yearly'>('monthly')
  const items = tab === 'monthly' ? monthly : yearly

  return (
    <section aria-label="Recap arşivi">
      <div className={styles.archiveToggleRow}>
        <p className={styles.sectionEyebrow} style={{ margin: 0 }}>Arşiv</p>
        <div className={styles.archiveToggle} role="tablist" aria-label="Arşiv dönemi">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'monthly'}
            className={`${styles.archiveTab} ${tab === 'monthly' ? styles.archiveTabActive : ''}`}
            onClick={() => setTab('monthly')}
          >
            Aylık
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'yearly'}
            className={`${styles.archiveTab} ${tab === 'yearly' ? styles.archiveTabActive : ''}`}
            onClick={() => setTab('yearly')}
          >
            Yıllık
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className={styles.archiveEmptyState}>
          <p className={styles.archiveEmptyTitle}>
            {tab === 'monthly' ? 'Henüz tamamlanmış aylık recap yok' : 'Henüz tamamlanmış yıllık recap yok'}
          </p>
          <p className={styles.archiveEmptyBody}>
            {tab === 'monthly'
              ? 'İlk aylık recap’in ay tamamlandığında burada görünecek.'
              : 'Yıllık recap’lerin dinleme geçmişini yükledikten sonra hazırlanacak.'}{' '}
            <Link href="/data" className={styles.archiveEmptyLink}>Spotify geçmişini yükle</Link>
          </p>
        </div>
      ) : (
        <div className={styles.archiveBento}>
          {items.map((recap, i) => (
            <Link
              key={i}
              href={`/recap/${recap.period_label}`}
              className={styles.archiveBentoCard}
            >
              <span className={styles.archiveBentoLabel}>{recap.period_label}</span>
              <span className={styles.archiveBentoCTA}>Aç</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
