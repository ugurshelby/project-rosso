'use client'

import { useRouter } from 'next/navigation'
import type { Period } from '@/lib/analytics/engine'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface PeriodSelectorProps {
  value: Period
  onChange?: (p: Period) => void
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Hafta',
  month: 'Ay',
  year: 'Yil',
  alltime: 'Tum Zamanlar',
}

const PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const router = useRouter()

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
          {PERIOD_LABELS[p]}
        </button>
      ))}
    </nav>
  )
}
