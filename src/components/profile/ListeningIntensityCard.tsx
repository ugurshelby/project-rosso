'use client'

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import type { HourlyBucket } from '@/lib/profile/queries'
import styles from './ListeningIntensityCard.module.css'

interface ListeningIntensityCardProps {
  buckets: HourlyBucket[]
  peakHour: number | null
}

const HOUR_LABELS = ['1S', '4S', '12Ö', '4Ö', '8Ö'] as const

export function ListeningIntensityCard({ buckets, peakHour }: ListeningIntensityCardProps) {
  const reduced = usePrefersReducedMotion()

  const max = buckets.length > 0 ? Math.max(...buckets.map((b) => b.count), 1) : 1

  const displayBuckets = buckets.length > 0
    ? buckets
    : Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 }))

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.label}>Dinleme Yoğunluğu</span>
        <span className={styles.sub}>Bugün</span>
      </div>

      <div className={styles.chart} role="img" aria-label="Saatlik dinleme yoğunluğu çubuğu grafiği">
        {displayBuckets.map((b) => {
          const heightPct = max > 0 ? (b.count / max) * 100 : 0
          const isPeak = b.hour === peakHour
          return (
            <div
              key={b.hour}
              className={styles.barWrap}
              title={`${b.hour}:00 — ${b.count} çalma`}
            >
              <div className={styles.barTrack}>
                <div
                  className={`${styles.bar} ${isPeak ? styles.barPeak : ''} ${reduced ? '' : styles.barAnimate}`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* X-axis labels */}
      <div className={styles.xAxis} aria-hidden>
        {HOUR_LABELS.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  )
}
