'use client'

import { useState, type CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n/provider'
import styles from './bar-chart.module.css'

interface HourlyBarChartProps {
  data: Array<{ hour: number; play_count: number }>
  accentColor?: string
}

const AXIS_TICKS = ['00:00', '06:00', '12:00', '18:00', '23:00'] as const

/**
 * Saatlik Dinleme Sütun Grafiği ("Listening mix").
 *
 * Tüm sütun grafiklerinde ortak Listening Rhythm hover standardını uygular:
 * arka plan kutusu yok; fare sütunun üstüne geldiğinde yalnızca sütun
 * `#fff → accent` gradyanıyla parlar, ışık saçar ve tabandan yükselir.
 */
export function HourlyBarChart({
  data,
  accentColor = 'var(--color-accent)',
}: HourlyBarChartProps) {
  const { t } = useT()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  if (!data || data.length === 0) return null

  const maxCount = Math.max(...data.map((d) => d.play_count), 1)
  const rootStyle = { '--bar-accent': accentColor } as CSSProperties

  return (
    <div className={styles.chartRoot} style={rootStyle}>
      <div className={styles.barsArea} role="list" aria-label={t('dashboard.insights.hourlyListening')}>
        {data.map((entry, idx) => {
          const isPeak = entry.play_count === maxCount && maxCount > 0
          const ratio = maxCount > 0 ? entry.play_count / maxCount : 0
          const heightPct = entry.play_count > 0 ? Math.max(6, ratio * 100) : 4
          const intensityOpacity = entry.play_count > 0 ? 0.34 + ratio * 0.58 : 0.18
          const hourStr = `${String(entry.hour).padStart(2, '0')}:00`
          const isHovered = activeIndex === idx
          const alignEdge = idx <= 2 ? 'start' : idx >= data.length - 3 ? 'end' : 'center'

          return (
            <div
              key={entry.hour}
              role="listitem"
              tabIndex={0}
              className={styles.barCol}
              aria-label={`${hourStr} — ${t('dashboard.charts.plays', { count: entry.play_count })}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex((prev) => (prev === idx ? null : prev))}
              onFocus={() => setActiveIndex(idx)}
              onBlur={() => setActiveIndex((prev) => (prev === idx ? null : prev))}
            >
              {isPeak && (
                <span
                  className={styles.peakStar}
                  aria-label={t('dashboard.charts.peak', { count: entry.play_count })}
                >
                  ★
                </span>
              )}

              <div
                className={cn(styles.bar, isPeak && styles.barPeak)}
                style={
                  {
                    height: `${heightPct}%`,
                    '--bar-opacity': intensityOpacity.toFixed(2),
                  } as CSSProperties
                }
              />

              {isHovered && (
                <div
                  role="tooltip"
                  className={cn(
                    styles.tooltip,
                    alignEdge === 'start' && styles.tooltipStart,
                    alignEdge === 'end' && styles.tooltipEnd,
                  )}
                >
                  <span className={styles.tooltipTitle}>{hourStr}</span>
                  <span className={styles.tooltipSub}>
                    {t('dashboard.charts.plays', { count: entry.play_count })}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className={styles.axis} aria-hidden="true">
        {AXIS_TICKS.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
    </div>
  )
}
