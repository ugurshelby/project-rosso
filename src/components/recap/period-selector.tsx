'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import { SPRING_SEGMENT } from '@/lib/motion/apple-spring'
import type { Period } from '@/lib/analytics/engine'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface PeriodSelectorProps {
  value: Period
  onChange?: (p: Period) => void
  basePath?: string
  /**
   * P0.6 — hangi dönemler seçilebilir (faz kilidi).
   * Verilmezse dördü de açık (Faz 3/4 davranışı, geriye dönük uyumlu).
   * Faz 2'de `['week','month']` gelir: API penceresi ~20 gün olduğu için
   * "Yıllık"/"Tüm Zamanlar" sekmeleri yanıltıcı olurdu (Efendim onayı 30 Tem).
   */
  periods?: Period[]
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Weekly',
  month: 'Monthly',
  year: 'Yearly',
  alltime: 'All time',
}

const ALL_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

function getPeriodSubLabel(period: Period): string | null {
  const now = new Date()
  if (period === 'month') {
    return now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }
  if (period === 'year') {
    return String(now.getFullYear())
  }
  if (period === 'week') {
    const from = new Date(now)
    from.setDate(from.getDate() - 7)
    const fromStr = from.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
    const toStr = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
    return `${fromStr} – ${toStr}`
  }
  // `alltime` eskiden null dönüyordu: diğer üç sekmede tarih yazarken bu sekme
  // seçilince alan tamamen boşalıyor, şerit "eksik" görünüyordu (2026-08-14
  // kullanıcı testi, Ş-12). Kapsamı söyleyen sabit bir etiket veriliyor.
  if (period === 'alltime') {
    return 'From the beginning to now'
  }
  return null
}

export function PeriodSelector({
  value,
  onChange,
  basePath = '/recap',
  periods = ALL_PERIODS,
}: PeriodSelectorProps) {
  const router = useRouter()
  const reduced = useReducedMotion()
  const subLabel = getPeriodSubLabel(value)
  // KATMAN 3 (2026-07-25): filtre değişince "donmuş hissi" vardı (skeleton yok).
  // router.push'u transition'a sar → isPending sırasında selector dimmed/pulse
  // görsel geri bildirim verir (tıklama anında "işleniyor").
  const [isPending, startTransition] = useTransition()

  function handleClick(p: Period) {
    if (onChange) {
      onChange(p)
    } else {
      startTransition(() => {
        router.push(`${basePath}?period=${p}`, { scroll: false })
      })
    }
  }

  return (
    <div
      className={styles.periodSelectorWrap}
      data-pending={isPending && !reduced ? 'true' : undefined}
    >
      <nav className={styles.periodStrip} aria-label="Zaman dilimi" aria-busy={isPending || undefined}>
        {periods.map((p) => (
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
                layoutId="activePill"
                className={styles.periodIndicator}
                transition={
                  reduced
                    ? { duration: 0 }
                    : SPRING_SEGMENT
                }
                aria-hidden
              />
            )}
            <span className={styles.periodTabLabel}>{PERIOD_LABELS[p]}</span>
          </button>
        ))}
      </nav>
      {subLabel && (
        <span className={styles.periodSubLabel} aria-live="polite">
          {subLabel}
        </span>
      )}
    </div>
  )
}
