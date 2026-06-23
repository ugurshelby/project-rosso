'use client'

import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import type { Period } from '@/lib/analytics/engine'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface PeriodSelectorProps {
  value: Period
  onChange?: (p: Period) => void
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Haftalık',
  month: 'Aylık',
  year: 'Yıllık',
  alltime: 'Tüm Zamanlar',
}

const PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const router = useRouter()
  const reduced = useReducedMotion()

  function handleClick(p: Period) {
    if (onChange) {
      onChange(p)
    } else {
      router.push(`/recap?period=${p}`)
    }
  }

  return (
    <nav className={styles.periodStrip} aria-label="Zaman dilimi">
      {PERIODS.map((p) => (
        <button
          key={p}
          type="button"
          className={[
            styles.periodTab,
            p === value ? styles.periodTabActive : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={p === value ? 'true' : undefined}
          onClick={() => handleClick(p)}
        >
          {p === value && (
            <motion.span
              layoutId="period-indicator"
              className={styles.periodIndicator}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 380, damping: 34 }
              }
              aria-hidden
            />
          )}
          <span className={styles.periodTabLabel}>{PERIOD_LABELS[p]}</span>
        </button>
      ))}
    </nav>
  )
}
