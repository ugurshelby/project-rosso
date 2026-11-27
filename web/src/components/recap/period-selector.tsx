'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { getDateRange, type Period } from '@/lib/analytics/period'
import { useT } from '@/lib/i18n/provider'
import type { Translator } from '@/lib/i18n/translate'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface PeriodSelectorProps {
  value: Period
  onChange?: (p: Period) => void
  basePath?: string
  /**
   * P0.6 — hangi dönemler seçilebilir (faz kilidi).
   * Verilmezse dördü de açık (Faz 3/4 davranışı, geriye dönük uyumlu).
   */
  periods?: Period[]
  /** Dinamik tarih aralığı etiketi dış başlıkta gösteriliyorsa kontrolün yanında gizlenir (0px kayma). */
  hideSubLabel?: boolean
}

const ALL_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

/**
 * Seçili kayan pencere için insan okunur tarih aralığı etiketi.
 * Kontrolden bağımsız başlık/alt satırda kullanılabilsin diye dışa aktarılır.
 */
export function formatPeriodSubLabel(
  period: Period,
  t: Translator['t'],
  locale: string,
): string | null {
  if (period === 'alltime') return t('recap.periodSelector.alltimeSubLabel')
  const { from, to } = getDateRange(period)
  if (!from) return null
  const dil = locale === 'tr' ? 'tr-TR' : 'en-US'
  const gunAy: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  const ayYil: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }
  const bicim = period === 'year' ? ayYil : gunAy
  const aralik = `${from.toLocaleDateString(dil, bicim)} – ${to.toLocaleDateString(dil, bicim)}`
  const kapsam =
    period === 'week'
      ? t('recap.periodSelector.lastWeek')
      : period === 'month'
        ? t('recap.periodSelector.lastMonth')
        : t('recap.periodSelector.lastYear')
  return `${kapsam} · ${aralik}`
}

export function PeriodSelector({
  value,
  onChange,
  basePath = '/recap',
  periods = ALL_PERIODS,
  hideSubLabel = false,
}: PeriodSelectorProps) {
  const router = useRouter()
  const { t, locale } = useT()

  const PERIOD_LABELS: Record<Period, string> = {
    week: t('recap.periodSelector.week'),
    month: t('recap.periodSelector.month'),
    year: t('recap.periodSelector.year'),
    alltime: t('recap.periodSelector.alltime'),
  }

  const subLabel = hideSubLabel ? null : formatPeriodSubLabel(value, t, locale)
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
    <div className={hideSubLabel ? styles.periodSelectorInline : styles.periodSelectorWrap}>
      <SegmentedControl
        layoutId="recap-period-pill"
        ariaLabel={t('recap.periodSelector.ariaLabel')}
        options={periods.map((p) => ({ value: p, label: PERIOD_LABELS[p] }))}
        value={value}
        onChange={handleClick}
        pending={isPending}
        fullWidthOnMobile
      />
      {subLabel && (
        <span className={styles.periodSubLabel} aria-live="polite">
          {subLabel}
        </span>
      )}
    </div>
  )
}
